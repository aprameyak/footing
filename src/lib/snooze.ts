export type SnoozeMap = Record<string, string>;

export function pruneSnoozes(map: SnoozeMap, now = Date.now()): SnoozeMap {
  const next: SnoozeMap = {};
  for (const [id, until] of Object.entries(map)) {
    const t = Date.parse(until);
    if (Number.isFinite(t) && t > now) next[id] = new Date(t).toISOString();
  }
  return next;
}

export function isSnoozed(
  map: SnoozeMap,
  repoId: string,
  now = Date.now(),
): boolean {
  const until = map[repoId];
  if (!until) return false;
  const t = Date.parse(until);
  return Number.isFinite(t) && t > now;
}

export function snoozeForDays(
  map: SnoozeMap,
  repoId: string,
  days: number,
  now = Date.now(),
): SnoozeMap {
  const safeDays = Number.isFinite(days) && days > 0 ? days : 7;
  const until = new Date(now + safeDays * 86400000).toISOString();
  return pruneSnoozes({ ...map, [repoId]: until }, now);
}

export function clearSnooze(map: SnoozeMap, repoId: string): SnoozeMap {
  const next = { ...map };
  delete next[repoId];
  return next;
}

export const SNOOZE_STORAGE_KEY = "oss-x-snooze";
