import { createHash } from "node:crypto";
import { syncFleetFromGitHub } from "./sync-fleet";
import type { TrackedRepo } from "./types";

export const FLEET_CACHE_TTL_MS = 5 * 60 * 1000;

type Entry = {
  at: number;
  repos: TrackedRepo[];
};

const store = new Map<string, Entry>();

function keyFor(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function getFleet(
  accessToken: string,
  now = Date.now(),
  opts: { force?: boolean; preferIds?: string[] } = {},
): Promise<TrackedRepo[]> {
  const key = keyFor(accessToken);
  const hit = store.get(key);
  if (!opts.force && hit && now - hit.at < FLEET_CACHE_TTL_MS) {
    return hit.repos;
  }
  const repos = await syncFleetFromGitHub(accessToken, {
    preferIds: opts.preferIds,
  });
  store.set(key, { at: now, repos });
  return repos;
}

export function invalidateFleet(accessToken: string): void {
  store.delete(keyFor(accessToken));
}

export function clearFleetCache(): void {
  store.clear();
}
