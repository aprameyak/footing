import { collectPackagesFromFiles } from "./collect-packages";
import { daysSince } from "./github";
import { osvToHits, queryOsv } from "./osv";
import { scoreRepo } from "./score-repo";
import type { RepoScores } from "./types";
import { hitsToCounts } from "./vuln-hits";

const OWNER_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
const NAME_RE = /^[A-Za-z0-9_.-]{1,100}$/;

export function isSafeRepoPath(owner: string, name: string): boolean {
  return (
    owner.length <= 39 &&
    OWNER_RE.test(owner) &&
    NAME_RE.test(name) &&
    name !== "." &&
    name !== ".."
  );
}

async function fetchRaw(
  owner: string,
  name: string,
  path: string,
): Promise<string | null> {
  const res = await fetch(
    `https://raw.githubusercontent.com/${owner}/${name}/HEAD/${path}`,
    {
      headers: { "User-Agent": "oss-x" },
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  return res.text();
}

export async function scorePublicRepo(
  owner: string,
  name: string,
): Promise<RepoScores | null> {
  if (!isSafeRepoPath(owner, name)) return null;

  const metaRes = await fetch(`https://api.github.com/repos/${owner}/${name}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "oss-x",
    },
    cache: "no-store",
  });
  if (metaRes.status === 404) return null;
  if (!metaRes.ok) return null;

  const meta = (await metaRes.json()) as {
    private?: boolean;
    pushed_at?: string | null;
    open_issues_count?: number;
  };
  if (meta.private) return null;

  const packages = await collectPackagesFromFiles((path) =>
    fetchRaw(owner, name, path),
  );

  let vulns: { severity: "critical" | "high" | "moderate" | "low"; count: number }[] =
    [];
  if (packages.length > 0) {
    try {
      vulns = hitsToCounts(osvToHits(await queryOsv(packages)));
    } catch {
      vulns = [];
    }
  }

  return scoreRepo({
    daysSincePush: daysSince(meta.pushed_at ?? new Date(0).toISOString()),
    vulns,
    outdatedMajors: 0,
    medianFirstResponseDays: 0,
    openBacklog: meta.open_issues_count ?? 0,
    activeContributors90d: 1,
  });
}
