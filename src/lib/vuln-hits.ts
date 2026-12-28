import type { Severity } from "./types";

export type VulnHit = {
  id: string;
  severity: Severity;
};

const rank: Record<Severity, number> = {
  critical: 4,
  high: 3,
  moderate: 2,
  low: 1,
};

export function normalizeAdvisoryId(id: string): string {
  return id.trim().toUpperCase();
}

export function mergeVulnHits(...lists: VulnHit[][]): VulnHit[] {
  const byId = new Map<string, VulnHit>();
  for (const list of lists) {
    for (const hit of list) {
      const id = normalizeAdvisoryId(hit.id);
      if (!id) continue;
      const prev = byId.get(id);
      if (!prev || rank[hit.severity] > rank[prev.severity]) {
        byId.set(id, { id, severity: hit.severity });
      }
    }
  }
  return [...byId.values()];
}

export function hitsToCounts(
  hits: VulnHit[],
): { severity: Severity; count: number }[] {
  const counts: Record<Severity, number> = {
    critical: 0,
    high: 0,
    moderate: 0,
    low: 0,
  };
  for (const hit of hits) {
    counts[hit.severity] += 1;
  }
  return (Object.keys(counts) as Severity[])
    .filter((k) => counts[k] > 0)
    .map((severity) => ({ severity, count: counts[severity] }));
}
