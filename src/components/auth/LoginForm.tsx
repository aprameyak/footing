"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export function LoginForm({
  guestEnabled,
  githubEnabled,
  devLoginEnabled,
}: {
  guestEnabled: boolean;
  githubEnabled: boolean;
  devLoginEnabled: boolean;
}) {
  const [login, setLogin] = useState("devuser");
  const [loading, setLoading] = useState(false);

  return (
    <div className="mx-auto max-w-lg px-6 py-[12vh]">
      <div className="mb-12 flex items-center gap-3 text-xl font-semibold tracking-tight">
        <svg aria-hidden="true" viewBox="0 0 32 32" className="h-9 w-9 text-[var(--accent)]" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M7 8v16m0-4c0-9 18-2 18-12" />
          <circle cx="7" cy="5" r="3" />
          <circle cx="25" cy="5" r="3" />
          <circle cx="7" cy="27" r="3" />
        </svg>
        OSSX
      </div>
      <h1 className="text-4xl font-semibold tracking-tight leading-tight sm:text-5xl">
        Find your next open source contribution.
      </h1>
      <p className="mt-5 text-lg text-[var(--text-muted)] leading-relaxed">
        Bring a GitHub issue or browse by skill. Get setup steps from the repository and track your work through review.
      </p>

      <div className="mt-8 space-y-3">
        {githubEnabled && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => signIn("github", { callbackUrl: "/dashboard" })}
              className="w-full px-3 py-2.5 text-[13px] border border-[var(--border)] bg-[var(--bg-elevated)]"
            >
              Continue with GitHub
            </button>
            <p className="text-[11px] text-[var(--text-faint)]">
              OAuth scope: read:user, user:email
            </p>
          </div>
        )}

        {guestEnabled && (
          <div>
            <button type="button" disabled={loading}
              onClick={async () => {
                setLoading(true);
                try {
                  await signIn("guest", { redirectTo: "/dashboard" });
                } finally {
                  setLoading(false);
                }
              }}
              className="w-full rounded-lg bg-[var(--accent)] text-[var(--bg)] py-3 font-semibold">
              {loading ? "Opening workspace…" : "Continue as guest"}
            </button>
            <p className="mt-3 text-sm text-[var(--text-muted)]">Guest work is tied to this browser session. Signing out ends access.</p>
          </div>
        )}
        {devLoginEnabled && (
          <div className="panel p-4">
            <div className="text-[12px] text-[var(--text-faint)] mb-2">
              Local / demo sign-in
            </div>
            <div className="flex gap-2">
              <input
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                className="flex-1 bg-[var(--bg)] border border-[var(--border)] px-2 py-1.5 text-[12px] mono outline-none"
                placeholder="username"
              />
              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  await signIn("dev-login", {
                    login,
                    callbackUrl: "/dashboard",
                  });
                  setLoading(false);
                }}
                className="px-3 py-1.5 text-[12px] border border-[var(--border)]"
              >
                {loading ? "…" : "Enter"}
              </button>
            </div>
            <p className="mt-2 text-[11px] text-[var(--text-faint)]">
              Analysis uses the public GitHub API. Set GITHUB_TOKEN for higher
              rate limits.
            </p>
          </div>
        )}

        {!guestEnabled && !githubEnabled && !devLoginEnabled && (
          <p className="text-[13px] text-[var(--negative)] leading-relaxed">
            No sign-in methods configured. Set GITHUB_CLIENT_ID and
            GITHUB_CLIENT_SECRET, or enable ENABLE_DEV_LOGIN in development.
          </p>
        )}
      </div>
    </div>
  );
}
