"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PasswordField from "@/components/PasswordField";
import { api, isApiError, Me } from "@/lib/api";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const expired = params.get("reason") === "expired";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // sudah login? langsung ke aplikasi
  useEffect(() => {
    api<Me>("/api/auth/me", { background: true })
      .then((m) => router.replace(m.passwordChangeReason ? "/change-password" : "/home"))
      .catch(() => undefined);
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const m = await api<Me>("/api/auth/login", { method: "POST", body: { username, password } });
      router.replace(m.passwordChangeReason ? "/change-password" : "/home");
    } catch (err) {
      setError(isApiError(err) ? err.message : "Something went wrong. Please try again.");
      setPassword("");
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <div className="auth-header">
          <img
            src="/logo-kch.png"
            alt="Kalbe Consumer Health"
            className="auth-logo"
          />
          <h1 className="auth-title">
            Gap Assessment Online
          </h1>
          <p className="auth-subtitle">
            Log in to your compliance account
          </p>
        </div>

        {expired && !error && (
          <div className="alert alert-info" role="status">Your session expired. Please log in again.</div>
        )}
        {error && <div className="alert alert-error" role="alert" id="login-error">{error}</div>}

        <div className="field">
          <label htmlFor="username" className="auth-label">Username</label>
          <input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "login-error" : undefined}
          />
        </div>

        <PasswordField
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          invalid={!!error}
          describedBy={error ? "login-error" : undefined}
        />

        <button
          className="btn btn-primary btn-block auth-submit"
          type="submit"
          disabled={busy || !username || !password}
        >
          <span>{busy ? "Logging in…" : "Log in"}</span>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
            <polyline points="10 17 15 12 10 7" />
            <line x1="15" y1="12" x2="3" y2="12" />
          </svg>
        </button>

        <div className="auth-meta">
          <div>
            Gap Assessment Online • <span className="auth-brand">Kalbe Consumer Health</span>
          </div>
          <div className="auth-meta-sub">
            Developed by Shendy Tria
          </div>
          <div className="auth-meta-sub">
            Version 1.0.0
          </div>
        </div>
      </form>

      <footer className="auth-footer">
        © 2026 GAP ASSESSMENT ONLINE. ALL RIGHTS RESERVED.
      </footer>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
