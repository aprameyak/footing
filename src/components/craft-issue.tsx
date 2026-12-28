"use client";

import { useState } from "react";

export function CraftIssueButton({
  owner,
  name,
  why,
  urgency,
  critical,
  enabled,
}: {
  owner: string;
  name: string;
  why: string;
  urgency: number;
  critical: boolean;
  enabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);

  if (!enabled) return null;

  async function loadDraft() {
    setBusy(true);
    setError(null);
    setCreatedUrl(null);
    try {
      const res = await fetch("/api/issues/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner, name, why, urgency, critical }),
      });
      const data = (await res.json()) as {
        draft?: { title: string; body: string };
        error?: string;
      };
      if (!res.ok || !data.draft) {
        setError(data.error ?? "draft failed");
        return;
      }
      setTitle(data.draft.title);
      setBody(data.draft.body);
      setOpen(true);
    } finally {
      setBusy(false);
    }
  }

  async function confirmCreate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/issues/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner,
          name,
          title,
          body,
          labels: critical ? ["bug"] : ["enhancement"],
          confirmed: true,
        }),
      });
      const data = (await res.json()) as {
        issue?: { html_url: string };
        error?: string;
      };
      if (!res.ok || !data.issue) {
        setError(data.error ?? "create failed");
        return;
      }
      setCreatedUrl(data.issue.html_url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-stretch gap-2">
      <button
        type="button"
        className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm"
        disabled={busy}
        onClick={() => void loadDraft()}
      >
        Draft
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg border border-[var(--line)] bg-[var(--surface)] p-4 shadow">
            <h2 className="mb-3 text-lg font-semibold">
              {owner}/{name}
            </h2>
            <label className="mb-2 block text-sm">
              Title
              <input
                className="mt-1 w-full border border-[var(--line)] bg-transparent px-2 py-1"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="mb-3 block text-sm">
              Body
              <textarea
                className="mt-1 h-40 w-full border border-[var(--line)] bg-transparent px-2 py-1"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </label>
            {error ? (
              <p className="mb-2 text-sm text-[var(--danger)]">{error}</p>
            ) : null}
            {createdUrl ? (
              <p className="mb-2 text-sm">
                Created:{" "}
                <a className="underline" href={createdUrl} target="_blank" rel="noreferrer">
                  {createdUrl}
                </a>
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm"
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white"
                disabled={busy || Boolean(createdUrl)}
                onClick={() => void confirmCreate()}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
