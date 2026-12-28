import type { TrackedRepo } from "./types";

export function uniqueOwners(repos: { owner: string }[]): string[] {
  return [...new Set(repos.map((r) => r.owner))].sort((a, b) =>
    a.localeCompare(b),
  );
}

export function filterByOwner(
  repos: TrackedRepo[],
  owner: string | null,
): TrackedRepo[] {
  if (!owner) return repos;
  const needle = owner.toLowerCase();
  return repos.filter((r) => r.owner.toLowerCase() === needle);
}
