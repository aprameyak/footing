"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CraftIssueButton } from "@/components/craft-issue";
import {
  HISTORY_STORAGE_KEY,
  buildSnapshot,
  parseHistory,
  recordSnapshot,
  urgencyDelta,
  type ScoreHistory,
} from "@/lib/history";
import {
  filterByLanguage,
  sortRepos,
  uniqueLanguages,
  type SortKey,
} from "@/lib/filters";
import { filterByOwner, uniqueOwners } from "@/lib/owners";
import { loadFlag } from "@/lib/scoring";
import {
  SNOOZE_STORAGE_KEY,
  clearSnooze,
  isSnoozed,
  pruneSnoozes,
  snoozeForDays,
  type SnoozeMap,
} from "@/lib/snooze";
import {
  DEFAULT_LOAD_THRESHOLDS,
  THRESHOLDS_STORAGE_KEY,
  normalizeLoadThresholds,
  parseLoadThresholds,
  type LoadThresholds,
} from "@/lib/thresholds";
import type { TrackedRepo } from "@/lib/types";
import {
  WATCHLIST_COOKIE,
  WATCHLIST_STORAGE_KEY,
  filterWatched,
  parseWatchlist,
  toggleWatch,
  watchCookieValue,
} from "@/lib/watchlist";

function readSnoozes(): SnoozeMap {
  try {
    const raw = window.localStorage.getItem(SNOOZE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SnoozeMap;
    return pruneSnoozes(parsed);
  } catch {
    return {};
  }
}

function writeSnoozes(map: SnoozeMap) {
  window.localStorage.setItem(SNOOZE_STORAGE_KEY, JSON.stringify(map));
}

function readWatch(): string[] {
  return parseWatchlist(window.localStorage.getItem(WATCHLIST_STORAGE_KEY));
}

function writeWatch(ids: string[]) {
  window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(ids));
  document.cookie = `${WATCHLIST_COOKIE}=${watchCookieValue(ids)}; path=/; max-age=31536000; samesite=lax`;
}

function readThresholds(): LoadThresholds {
  return parseLoadThresholds(
    window.localStorage.getItem(THRESHOLDS_STORAGE_KEY),
  );
}

function writeThresholds(next: LoadThresholds) {
  window.localStorage.setItem(THRESHOLDS_STORAGE_KEY, JSON.stringify(next));
}

function readHistory(): ScoreHistory {
  return parseHistory(window.localStorage.getItem(HISTORY_STORAGE_KEY));
}

function writeHistory(next: ScoreHistory) {
  window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
}

export function TriageQueue({
  repos,
  mode,
  craftEnabled = false,
}: {
  repos: TrackedRepo[];
  mode: "sample" | "live";
  craftEnabled?: boolean;
}) {
  const [snoozes, setSnoozes] = useState<SnoozeMap>({});
  const [showSnoozed, setShowSnoozed] = useState(false);
  const [watchIds, setWatchIds] = useState<string[]>([]);
  const [watchingOnly, setWatchingOnly] = useState(false);
  const [thresholds, setThresholds] = useState<LoadThresholds>(
    DEFAULT_LOAD_THRESHOLDS,
  );
  const [history, setHistory] = useState<ScoreHistory>([]);
  const [ownerFilter, setOwnerFilter] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("urgency");

  useEffect(() => {
    setSnoozes(readSnoozes());
    const watches = readWatch();
    setWatchIds(watches);
    writeWatch(watches);
    setThresholds(readThresholds());
    if (mode !== "live") {
      setHistory(readHistory());
      return;
    }
    const next = recordSnapshot(readHistory(), buildSnapshot(repos));
    writeHistory(next);
    setHistory(next);
  }, [mode, repos]);

  const owners = useMemo(() => uniqueOwners(repos), [repos]);
  const languages = useMemo(() => uniqueLanguages(repos), [repos]);

  const visible = useMemo(() => {
    const owned = filterByOwner(repos, ownerFilter || null);
    const langed = filterByLanguage(owned, languageFilter || null);
    const base = filterWatched(langed, watchIds, watchingOnly);
    const awake = showSnoozed
      ? base
      : base.filter((repo) => !isSnoozed(snoozes, repo.id));
    return sortRepos(awake, sortKey);
  }, [
    repos,
    snoozes,
    showSnoozed,
    watchIds,
    watchingOnly,
    ownerFilter,
    languageFilter,
    sortKey,
  ]);

  function onSnooze(repoId: string) {
    const next = snoozeForDays(snoozes, repoId, 7);
    setSnoozes(next);
    writeSnoozes(next);
  }

  function onWake(repoId: string) {
    const next = clearSnooze(snoozes, repoId);
    setSnoozes(next);
    writeSnoozes(next);
  }

  function onWatch(repoId: string) {
    const next = toggleWatch(watchIds, repoId);
    setWatchIds(next);
    writeWatch(next);
  }

  function onThreshold(
    key: keyof LoadThresholds,
    value: string,
  ) {
    const parsed = Number(value);
    const next = normalizeLoadThresholds({
      ...thresholds,
      [key]: Number.isFinite(parsed) ? parsed : thresholds[key],
    });
    setThresholds(next);
    writeThresholds(next);
  }

  return (
    <div className="flex flex-col gap-3">
      {mode === "sample" ? (
        <p className="text-sm text-[var(--warn)]">Sample data</p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">
          {visible.length} shown
          {watchIds.length > 0 ? ` · ${watchIds.length} watched` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--muted)]">
          {owners.length > 1 ? (
            <label className="flex items-center gap-2">
              Owner
              <select
                className="rounded-md border border-[var(--line)] bg-transparent px-2 py-1 text-[var(--fg)]"
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
              >
                <option value="">All</option>
                {owners.map((owner) => (
                  <option key={owner} value={owner}>
                    {owner}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {languages.length > 1 ? (
            <label className="flex items-center gap-2">
              Lang
              <select
                className="rounded-md border border-[var(--line)] bg-transparent px-2 py-1 text-[var(--fg)]"
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
              >
                <option value="">All</option>
                {languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="flex items-center gap-2">
            Sort
            <select
              className="rounded-md border border-[var(--line)] bg-transparent px-2 py-1 text-[var(--fg)]"
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
            >
              <option value="urgency">urgency</option>
              <option value="debt">debt</option>
              <option value="load">load</option>
              <option value="freshness">freshness</option>
            </select>
          </label>
          <button
            type="button"
            className="underline-offset-2 hover:underline"
            onClick={() => setWatchingOnly((v) => !v)}
          >
            {watchingOnly ? "Show all" : "Watched only"}
          </button>
          <button
            type="button"
            className="underline-offset-2 hover:underline"
            onClick={() => setShowSnoozed((v) => !v)}
          >
            {showSnoozed ? "Hide snoozed" : "Show snoozed"}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-4 text-sm text-[var(--muted)]">
        <label className="flex flex-col gap-1">
          Load if response &gt; days
          <input
            type="number"
            min={0}
            className="w-24 rounded-md border border-[var(--line)] bg-transparent px-2 py-1 text-[var(--fg)]"
            value={thresholds.responseDays}
            onChange={(e) => onThreshold("responseDays", e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          Load if backlog &gt;
          <input
            type="number"
            min={0}
            className="w-24 rounded-md border border-[var(--line)] bg-transparent px-2 py-1 text-[var(--fg)]"
            value={thresholds.backlog}
            onChange={(e) => onThreshold("backlog", e.target.value)}
          />
        </label>
      </div>
      <ul className="divide-y divide-[var(--line)] border border-[var(--line)]">
        {visible.map((repo) => {
          const scores = repo.scores;
          const snoozed = isSnoozed(snoozes, repo.id);
          const watched = watchIds.includes(repo.id);
          const responseDays = repo.medianFirstResponseDays;
          const highLoad =
            responseDays != null
              ? loadFlag(
                  {
                    medianFirstResponseDays: responseDays,
                    openBacklog: repo.openIssues,
                  },
                  thresholds,
                ) === "high"
              : scores?.loadFlag === "high";
          const delta = urgencyDelta(history, repo.id);
          return (
            <li
              key={repo.id}
              className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/app/repos/${repo.owner}/${repo.name}`}
                    className="font-medium hover:underline"
                  >
                    {repo.owner}/{repo.name}
                  </Link>
                  {scores?.critical ? (
                    <span className="text-xs font-medium uppercase tracking-wide text-[var(--danger)]">
                      critical
                    </span>
                  ) : null}
                  {highLoad ? (
                    <span className="text-xs font-medium uppercase tracking-wide text-[var(--warn)]">
                      load
                    </span>
                  ) : null}
                  {watched ? (
                    <span className="text-xs font-medium uppercase tracking-wide text-[var(--accent)]">
                      watch
                    </span>
                  ) : null}
                  {snoozed ? (
                    <span className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                      snoozed
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-[var(--muted)]">
                  {scores?.why ?? "—"}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm">
                <span className="mono text-[var(--muted)]">
                  {scores ? scores.urgency : "—"}
                  {delta != null && delta !== 0 ? (
                    <span className="ml-1 text-xs">
                      {delta > 0 ? "+" : ""}
                      {delta}
                    </span>
                  ) : null}
                </span>
                <a
                  href={repo.htmlUrl}
                  className="rounded-md border border-[var(--line)] px-3 py-1.5"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open
                </a>
                <button
                  type="button"
                  className="rounded-md border border-[var(--line)] px-3 py-1.5"
                  onClick={() => onWatch(repo.id)}
                >
                  {watched ? "Unwatch" : "Watch"}
                </button>
                {snoozed ? (
                  <button
                    type="button"
                    className="rounded-md border border-[var(--line)] px-3 py-1.5"
                    onClick={() => onWake(repo.id)}
                  >
                    Wake
                  </button>
                ) : (
                  <button
                    type="button"
                    className="rounded-md border border-[var(--line)] px-3 py-1.5"
                    onClick={() => onSnooze(repo.id)}
                  >
                    Snooze 7d
                  </button>
                )}
                <CraftIssueButton
                  owner={repo.owner}
                  name={repo.name}
                  why={scores?.why ?? "maintenance"}
                  urgency={scores?.urgency ?? 0}
                  critical={Boolean(scores?.critical)}
                  enabled={craftEnabled && mode === "live"}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
