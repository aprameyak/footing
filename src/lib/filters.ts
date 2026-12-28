import type { TrackedRepo } from "./types";

export type SortKey = "urgency" | "debt" | "load" | "freshness";

export function uniqueLanguages(repos: { language: string | null }[]): string[] {
  const set = new Set<string>();
  for (const r of repos) {
    if (r.language) set.add(r.language);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function filterByLanguage(
  repos: TrackedRepo[],
  language: string | null,
): TrackedRepo[] {
  if (!language) return repos;
  return repos.filter((r) => r.language === language);
}

export function sortRepos(
  repos: TrackedRepo[],
  key: SortKey,
): TrackedRepo[] {
  return [...repos].sort((a, b) => {
    const ac = a.scores?.critical ? 1 : 0;
    const bc = b.scores?.critical ? 1 : 0;
    if (ac !== bc) return bc - ac;
    const av = a.scores?.[key] ?? 0;
    const bv = b.scores?.[key] ?? 0;
    if (key === "freshness") return av - bv;
    return bv - av;
  });
}
