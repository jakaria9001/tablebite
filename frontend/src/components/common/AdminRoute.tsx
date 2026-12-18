import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getAdminMe } from "../../api/auth";
import type { AdminLoginRequestState } from "../layout/Header";

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"loading" | "allowed" | "denied">("loading");
  const location = useLocation();

  useEffect(() => {
    let cancelled = false;
    void getAdminMe().then(() => {
      if (!cancelled) setStatus("allowed");
    }).catch(() => {
      if (!cancelled) setStatus("denied");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "loading") {
    return <div className="flex min-h-screen items-center justify-center bg-[var(--cream)] font-semibold text-[var(--maroon-900)]">Checking admin access…</div>;
  }

  if (status === "denied") {
    return <AdminLoginRedirect from={location.pathname + location.search} />;
  }

  return <>{children}</>;
}

// Sends the visitor to the home page with the sign-in popup open, returning them to `from` after login.
export function AdminLoginRedirect({ from = "/admin" }: { from?: string }) {
  const state: AdminLoginRequestState = { adminLogin: { from } };
  return <Navigate to="/" replace state={state} />;
}
