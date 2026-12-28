export const HISTORY_STORAGE_KEY = "oss-x:score-history";
export const HISTORY_MAX = 30;

export type HistoryPoint = {
  id: string;
  urgency: number;
  critical: boolean;
  debt: number;
  load: number;
  freshness: number;
};

export type HistorySnapshot = {
  at: string;
  repos: HistoryPoint[];
};

export type ScoreHistory = HistorySnapshot[];

export function parseHistory(raw: string | null): ScoreHistory {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ScoreHistory;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (s) =>
          s &&
          typeof s.at === "string" &&
          Array.isArray(s.repos) &&
          s.repos.every(
            (r) => r && typeof r.id === "string" && typeof r.urgency === "number",
          ),
      )
      .slice(-HISTORY_MAX);
  } catch {
    return [];
  }
}

export function buildSnapshot(
  repos: {
    id: string;
    scores: {
      urgency: number;
      critical: boolean;
      debt: number;
      load: number;
      freshness: number;
    } | null;
  }[],
  at = new Date().toISOString(),
): HistorySnapshot {
  return {
    at,
    repos: repos
      .filter((r) => r.scores)
      .map((r) => ({
        id: r.id,
        urgency: r.scores!.urgency,
        critical: r.scores!.critical,
        debt: r.scores!.debt,
        load: r.scores!.load,
        freshness: r.scores!.freshness,
      })),
  };
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

export function recordSnapshot(
  history: ScoreHistory,
  snapshot: HistorySnapshot,
): ScoreHistory {
  const withoutSameDay = history.filter(
    (s) => dayKey(s.at) !== dayKey(snapshot.at),
  );
  return [...withoutSameDay, snapshot].slice(-HISTORY_MAX);
}

export function urgencyDelta(
  history: ScoreHistory,
  repoId: string,
): number | null {
  if (history.length < 2) return null;
  const latest = history[history.length - 1];
  const prev = history[history.length - 2];
  const a = latest?.repos.find((r) => r.id === repoId);
  const b = prev?.repos.find((r) => r.id === repoId);
  if (!a || !b) return null;
  return a.urgency - b.urgency;
}

export function repoHistory(
  history: ScoreHistory,
  repoId: string,
): { at: string; urgency: number }[] {
  return history
    .map((s) => {
      const hit = s.repos.find((r) => r.id === repoId);
      if (!hit) return null;
      return { at: s.at, urgency: hit.urgency };
    })
    .filter((x): x is { at: string; urgency: number } => Boolean(x));
}
