$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

# 1. Ensure .env exists and load it into this process (child processes inherit it)
$envFile = Join-Path $Root ".env"
if (-not (Test-Path $envFile) -and (Test-Path (Join-Path $Root ".env.example"))) {
    Copy-Item (Join-Path $Root ".env.example") $envFile
    Write-Host "Created .env from .env.example"
}
Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
        $key, $value = $line -split "=", 2
        Set-Item -Path "env:$($key.Trim())" -Value $value.Trim().Trim('"', "'")
    }
}

foreach ($cmd in "go", "node", "npm.cmd") {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "$cmd is required but was not found on PATH." }
}

# 2. Verify PostgreSQL is reachable (no psql/pg_isready dependency)
$dbUri = [Uri]($env:DATABASE_URL -replace "^postgres(ql)?://", "http://")
$dbPort = if ($dbUri.Port -gt 0) { $dbUri.Port } else { 5432 }
$tcp = New-Object Net.Sockets.TcpClient
try { $tcp.Connect($dbUri.Host, $dbPort) } catch { throw "PostgreSQL is not reachable at $($dbUri.Host):$dbPort." } finally { $tcp.Close() }

# 3. Install frontend dependencies when needed
if (-not (Test-Path (Join-Path $Root "frontend\node_modules"))) {
    Push-Location (Join-Path $Root "frontend")
    try { npm.cmd install; if ($LASTEXITCODE) { throw "npm install failed" } } finally { Pop-Location }
}

# 4. Download Go modules, apply migrations, seed/update menu
Push-Location (Join-Path $Root "backend")
try {
    go mod download; if ($LASTEXITCODE) { throw "go mod download failed" }
    go run ./cmd/migrate; if ($LASTEXITCODE) { throw "migrations failed" }
    go run ./cmd/seed-menu; if ($LASTEXITCODE) { throw "menu seed failed" }

    # 5. Start backend in a separate window
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "go run ./cmd/server"
} finally { Pop-Location }

# 6. Start frontend
Push-Location (Join-Path $Root "frontend")
try { npm.cmd run dev } finally { Pop-Location }
