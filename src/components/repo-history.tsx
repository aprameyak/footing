"use client";

import { useEffect, useState } from "react";
import {
  HISTORY_STORAGE_KEY,
  parseHistory,
  repoHistory,
} from "@/lib/history";

export function RepoHistory({ repoId }: { repoId: string }) {
  const [points, setPoints] = useState<{ at: string; urgency: number }[]>([]);

  useEffect(() => {
    const hist = parseHistory(
      window.localStorage.getItem(HISTORY_STORAGE_KEY),
    );
    setPoints(repoHistory(hist, repoId).slice(-14));
  }, [repoId]);

  if (points.length === 0) return null;

  return (
    <div className="mt-8 border border-[var(--line)] p-4">
      <p className="text-sm text-[var(--muted)]">Urgency history (local)</p>
      <ul className="mt-2 space-y-1 text-sm mono">
        {points.map((p) => (
          <li key={p.at}>
            {p.at.slice(0, 10)} · {p.urgency}
          </li>
        ))}
      </ul>
    </div>
  );
}
