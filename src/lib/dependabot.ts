import type { Severity } from "./types";
import type { VulnHit } from "./vuln-hits";

type Alert = {
  state?: string;
  security_advisory?: {
    ghsa_id?: string;
    severity?: string;
  };
};

function mapSeverity(raw: string | undefined): Severity {
  const s = (raw ?? "").toLowerCase();
  if (s === "critical") return "critical";
  if (s === "high") return "high";
  if (s === "medium" || s === "moderate") return "moderate";
  return "low";
}

export function dependabotToHits(alerts: Alert[]): VulnHit[] {
  const out: VulnHit[] = [];
  let fallback = 0;
  for (const a of alerts) {
    if (a.state && a.state !== "open") continue;
    const ghsa = a.security_advisory?.ghsa_id?.trim();
    const id = ghsa || `dependabot:${fallback}`;
    fallback += 1;
    out.push({
      id,
      severity: mapSeverity(a.security_advisory?.severity),
    });
  }
  return out;
}

export function dependabotToVulnCounts(
  alerts: Alert[],
): { severity: Severity; count: number }[] {
  const counts: Record<Severity, number> = {
    critical: 0,
    high: 0,
    moderate: 0,
    low: 0,
  };
  for (const a of alerts) {
    if (a.state && a.state !== "open") continue;
    counts[mapSeverity(a.security_advisory?.severity)] += 1;
  }
  return (Object.keys(counts) as Severity[])
    .filter((k) => counts[k] > 0)
    .map((severity) => ({ severity, count: counts[severity] }));
}

export async function fetchDependabotAlerts(
  accessToken: string,
  owner: string,
  repo: string,
): Promise<Alert[]> {
  const url = new URL(
    `https://api.github.com/repos/${owner}/${repo}/dependabot/alerts`,
  );
  url.searchParams.set("state", "open");
  url.searchParams.set("per_page", "50");

  const res = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "oss-x",
    },
    cache: "no-store",
  });

  if (res.status === 403 || res.status === 404) return [];
  if (!res.ok) return [];
  return (await res.json()) as Alert[];
}

