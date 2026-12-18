import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { loginAdmin } from "../../api/auth";

type AdminLoginModalProps = {
  onClose: () => void;
  onSuccess: () => void;
};

export function AdminLoginModal({ onClose, onSuccess }: AdminLoginModalProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const canSubmit = email.trim().length > 0 && password.length > 0;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [loading, onClose]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await loginAdmin(email, password);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setLoading(false);
    }
  }

  // Portal to <body>: the sticky header's backdrop-filter would otherwise trap this fixed overlay.
  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[var(--maroon-950)]/70 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <section className="w-full max-w-md rounded-[2rem] border border-[var(--line)] bg-[var(--cream)] p-6 text-[var(--ink)] shadow-[var(--shadow-lifted)] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-[var(--gold-600)]">Admin access</p>
            <h2 id="admin-login-title" className="mt-2 font-serif text-2xl font-black text-[var(--maroon-900)]">Sign in to manage your restaurant</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close sign in"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-white text-xl disabled:opacity-60"
          >
            ×
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="admin-login-email" className="text-sm font-semibold text-slate-700">Email</label>
            <input
              id="admin-login-email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-full border border-slate-200 bg-white px-4 py-3 text-sm outline-none ring-[var(--gold-500)] focus:ring-2"
              placeholder="admin@example.com"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="admin-login-password" className="text-sm font-semibold text-slate-700">Password</label>
            <input
              id="admin-login-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-full border border-slate-200 bg-white px-4 py-3 text-sm outline-none ring-[var(--gold-500)] focus:ring-2"
              placeholder="••••••••"
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>

          {error ? <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} disabled={loading} className="min-h-12 rounded-full border border-[var(--line)] bg-white px-5 py-3 text-sm font-bold disabled:opacity-60">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit || loading}
              className="min-h-12 rounded-full bg-[var(--maroon-800)] px-6 py-3 text-sm font-bold text-white transition hover:bg-[var(--maroon-700)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body,
  );
}
