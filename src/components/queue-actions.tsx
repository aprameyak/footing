"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDigestText, pickDigestRepos } from "@/lib/digest";
import type { TrackedRepo } from "@/lib/types";

export function QueueActions({
  repos,
  emailEnabled,
  resyncEnabled,
}: {
  repos: TrackedRepo[];
  emailEnabled: boolean;
  resyncEnabled: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"email" | "resync" | "copy" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function email() {
    setBusy("email");
    setMsg(null);
    try {
      const res = await fetch("/api/digest", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setMsg(data.error ?? "send failed");
        return;
      }
      setMsg("sent");
    } finally {
      setBusy(null);
    }
  }

  async function resync() {
    setBusy("resync");
    setMsg(null);
    try {
      const res = await fetch("/api/resync", { method: "POST" });
      const data = (await res.json()) as {
        ok?: boolean;
        count?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setMsg(data.error ?? "resync failed");
        return;
      }
      setMsg(`synced ${data.count ?? 0}`);
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function copy() {
    setBusy("copy");
    setMsg(null);
    try {
      const text = formatDigestText(pickDigestRepos(repos, 10));
      await navigator.clipboard.writeText(text);
      setMsg("copied");
    } catch {
      setMsg("copy failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <button
        type="button"
        className="rounded-md border border-[var(--line)] px-3 py-1.5"
        disabled={busy !== null}
        onClick={() => void copy()}
      >
        {busy === "copy" ? "Copying…" : "Copy digest"}
      </button>
      {resyncEnabled ? (
        <button
          type="button"
          className="rounded-md border border-[var(--line)] px-3 py-1.5"
          disabled={busy !== null}
          onClick={() => void resync()}
        >
          {busy === "resync" ? "Syncing…" : "Resync"}
        </button>
      ) : null}
      {emailEnabled ? (
        <button
          type="button"
          className="rounded-md border border-[var(--line)] px-3 py-1.5"
          disabled={busy !== null}
          onClick={() => void email()}
        >
          {busy === "email" ? "Sending…" : "Email digest"}
        </button>
      ) : null}
      {msg ? <span className="text-[var(--muted)]">{msg}</span> : null}
    </div>
  );
}
