import type { LockedPackage } from "./lockfiles";
import type { Severity } from "./types";
import type { VulnHit } from "./vuln-hits";

type OsvSeverity = { type?: string; score?: string };
type OsvVuln = {
  id?: string;
  severity?: OsvSeverity[];
  database_specific?: { severity?: string };
};

type OsvQueryResult = { vulns?: OsvVuln[] };

function cvssScore(sev: OsvSeverity[] | undefined): number | null {
  if (!sev) return null;
  for (const item of sev) {
    if (!item.score) continue;
    const m = item.score.match(/([0-9]+(?:\.[0-9]+)?)\s*$/);
    if (m) return Number(m[1]);
    const vector = item.score.match(/\/([0-9]+(?:\.[0-9]+)?)$/);
    if (vector) return Number(vector[1]);
  }
  return null;
}

export function severityFromOsv(vuln: OsvVuln): Severity {
  const labeled = vuln.database_specific?.severity?.toUpperCase();
  if (labeled === "CRITICAL") return "critical";
  if (labeled === "HIGH") return "high";
  if (labeled === "MODERATE" || labeled === "MEDIUM") return "moderate";
  if (labeled === "LOW") return "low";

  const score = cvssScore(vuln.severity);
  if (score == null) return "moderate";
  if (score >= 9) return "critical";
  if (score >= 7) return "high";
  if (score >= 4) return "moderate";
  return "low";
}

export function osvToHits(vulns: OsvVuln[]): VulnHit[] {
  const out: VulnHit[] = [];
  for (const v of vulns) {
    if (!v.id) continue;
    out.push({ id: v.id, severity: severityFromOsv(v) });
  }
  return out;
}

export function aggregateSeverities(
  vulns: OsvVuln[],
): { severity: Severity; count: number }[] {
  const counts: Record<Severity, number> = {
    critical: 0,
    high: 0,
    moderate: 0,
    low: 0,
  };
  for (const v of vulns) {
    counts[severityFromOsv(v)] += 1;
  }
  return (Object.keys(counts) as Severity[])
    .filter((k) => counts[k] > 0)
    .map((severity) => ({ severity, count: counts[severity] }));
}

export async function queryOsv(
  packages: LockedPackage[],
): Promise<OsvVuln[]> {
  if (packages.length === 0) return [];

  const capped = packages.slice(0, 80);
  const res = await fetch("https://api.osv.dev/v1/querybatch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      queries: capped.map((pkg) => ({
        package: { name: pkg.name, ecosystem: pkg.ecosystem },
        version: pkg.version,
      })),
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`OSV query failed: ${res.status}`);
  }

  const data = (await res.json()) as { results?: OsvQueryResult[] };
  const vulns: OsvVuln[] = [];
  for (const result of data.results ?? []) {
    for (const v of result.vulns ?? []) vulns.push(v);
  }
  return vulns;
}
