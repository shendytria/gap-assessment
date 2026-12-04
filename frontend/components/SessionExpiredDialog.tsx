"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

// Session expiration modal asking user to log in again.
export default function SessionExpiredDialog({ minutes }: { minutes: number }) {
  const router = useRouter();
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    btn.current?.focus();
  }, []);

  return (
    <div
      className="session-expired-shell"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="se-title"
      aria-describedby="se-desc"
    >
      <div className="session-expired-card">
        <img
          src="/logo-kch.png"
          alt="Kalbe Consumer Health"
          className="auth-logo"
        />

        <div className="session-expired-badge">
          <span className="session-expired-badge-dot" />
          <span>Session Timeout</span>
        </div>

        <h2 id="se-title" className="auth-title">
          Session Expired
        </h2>

        <p id="se-desc" className="session-expired-desc">
          You were signed out after <strong>{minutes} minutes</strong> of inactivity to protect your account. Please log in again to continue.
        </p>

        <button
          ref={btn}
          className="btn btn-primary btn-block auth-submit"
          onClick={() => router.replace("/login?reason=expired")}
        >
          <span>Log in again</span>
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
        </div>
      </div>

      <footer className="auth-footer">
        © 2026 GAP ASSESSMENT ONLINE. ALL RIGHTS RESERVED.
      </footer>
    </div>
  );
}
