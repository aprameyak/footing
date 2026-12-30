"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { parseGitHubInput } from "@/lib/utils/github-parse";

export function PasteInput({ initial = "" }: { initial?: string }) {
  const [input, setInput] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const invalid = input !== "" && !parseGitHubInput(input);

  function clear() {
    setInput("");
    setError(null);
    inputRef.current?.focus();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || !input.trim() || invalid) return;
    setLoading(true);
    setError(null);
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 30000);
      const res = await fetch("/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      if (data.focusOpportunityId) {
        router.push(`/investigate/${data.focusOpportunityId}`);
      } else {
        router.push(`/feed?repo=${encodeURIComponent(data.fullName)}`);
        router.refresh();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Repository analysis timed out. Try again.");
      } else {
        setError(err instanceof Error ? err.message : "Failed to analyze");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mb-6">
      <label htmlFor="repo-input" className="block text-[12px] text-[var(--text-faint)] mb-1.5">
        Paste a GitHub repo or issue
      </label>
      <div className="flex gap-2">
        <input
          id="repo-input"
          ref={inputRef}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") clear();
          }}
          aria-invalid={invalid}
          aria-describedby="repo-hint"
          placeholder="owner/repo or github.com/owner/repo/issues/123"
          className="min-w-0 flex-1 bg-[var(--bg)] border border-[var(--border)] px-3 py-2 text-[13px] mono text-[var(--text)] outline-none focus:border-[var(--accent-dim)]"
        />
        {input && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear"
            className="px-2 text-[13px] text-[var(--text-faint)] hover:text-[var(--text)]"
          >
            ✕
          </button>
        )}
        <button
          type="submit"
          disabled={loading || !input.trim() || invalid}
          className="px-3 py-2 text-[13px] bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--text)] disabled:opacity-40 hover:border-[var(--accent-dim)]"
        >
          {loading ? "Analyzing…" : "Analyze"}
        </button>
      </div>
      <p id="repo-hint" role="status" className="mt-2 text-[12px] text-[var(--text-muted)] empty:mt-0">
        {invalid ? "Use owner/repo or a GitHub URL." : ""}
      </p>
      {loading && (
        <div className="mt-3 space-y-2" aria-live="polite" aria-busy="true">
          <div className="h-3 w-2/3 bg-[var(--bg-elevated)] animate-pulse" />
          <div className="h-3 w-1/2 bg-[var(--bg-elevated)] animate-pulse" />
          <p className="text-[12px] text-[var(--text-faint)]">Analyzing repository…</p>
        </div>
      )}
      {error && (
        <p className="mt-2 text-[12px] text-[var(--negative)]">{error}</p>
      )}
    </form>
  );
}
