"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const STARTERS = [
  "withastro/astro",
  "remix-run/remix",
  "t3-oss/create-t3-app",
  "vercel/next.js",
];

export function StarterRepos() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  async function copySlug(repo: string) {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(repo);
      setCopied(repo);
      window.setTimeout(() => setCopied((current) => (current === repo ? null : current)), 1500);
    } catch {
      setCopyError("Could not copy that repository name.");
    }
  }

  async function analyze(repo: string) {
    setBusy(repo);
    setError(null);
    try {
      const res = await fetch("/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: repo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      if (data.focusOpportunityId) {
        router.push(`/investigate/${data.focusOpportunityId}`);
      } else {
        router.push(`/feed?repo=${encodeURIComponent(data.fullName)}`);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="panel p-4 text-[13px] text-[var(--text-muted)]">
      <p className="mb-3">No opportunities yet. Paste a repo above or analyze:</p>
      {STARTERS.length === 0 ? (
        <p>No starter repositories are available right now. Paste a repo above to analyze one instead.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {STARTERS.map((repo) => (
            <li key={repo} className="flex items-center gap-1">
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => void analyze(repo)}
                className="mono text-[12px] px-2 py-1 border border-[var(--border)] disabled:opacity-40 hover:border-[var(--accent-dim)]"
              >
                {busy === repo ? "…" : repo}
              </button>
              <button
                type="button"
                onClick={() => void copySlug(repo)}
                className="text-[11px] px-2 py-1 border border-[var(--border)]"
                aria-label={`Copy ${repo}`}
              >
                {copied === repo ? "Copied!" : "Copy"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p className="mt-2 text-[12px] text-[var(--negative)]">{error}</p>
      )}
      {copyError && (
        <p className="mt-2 text-[12px] text-[var(--negative)]">{copyError}</p>
      )}
    </div>
  );
}
