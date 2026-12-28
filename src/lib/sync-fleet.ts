import { activeContributorCount90d } from "./contributors";
import { dependabotToHits, fetchDependabotAlerts } from "./dependabot";
import { fetchRepoFile } from "./github-contents";
import { daysSince, listFleetRepos } from "./github";
import { collectPackagesFromFiles } from "./collect-packages";
import type { LockedPackage } from "./lockfiles";
import { countOutdatedMajors } from "./outdated";
import { osvToHits, queryOsv } from "./osv";
import { medianFirstResponseDays } from "./response-time";
import { compareQueue } from "./scoring";
import { scoreRepo } from "./score-repo";
import { loadThresholdsFromEnv } from "./thresholds";
import type { Severity, TrackedRepo } from "./types";
import { hitsToCounts, mergeVulnHits } from "./vuln-hits";
import { prioritizeRefs } from "./watchlist";

async function signalsForRepo(
  accessToken: string,
  owner: string,
  name: string,
): Promise<{
  vulns: { severity: Severity; count: number }[];
  outdatedMajors: number;
}> {
  const packages: LockedPackage[] = await collectPackagesFromFiles((path) =>
    fetchRepoFile(accessToken, owner, name, path),
  );

  let fromOsv: ReturnType<typeof osvToHits> = [];
  if (packages.length > 0) {
    try {
      fromOsv = osvToHits(await queryOsv(packages));
    } catch {
      fromOsv = [];
    }
  }

  const fromBot = dependabotToHits(
    await fetchDependabotAlerts(accessToken, owner, name),
  );
  let outdatedMajors = 0;
  try {
    outdatedMajors = await countOutdatedMajors(packages);
  } catch {
    outdatedMajors = 0;
  }

  return {
    vulns: hitsToCounts(mergeVulnHits(fromOsv, fromBot)),
    outdatedMajors,
  };
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i;
      i += 1;
      out[idx] = await fn(items[idx]);
    }
  }
  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => worker(),
  );
  await Promise.all(workers);
  return out;
}

export async function syncFleetFromGitHub(
  accessToken: string,
  opts: { preferIds?: string[] } = {},
): Promise<TrackedRepo[]> {
  const refs = prioritizeRefs(
    await listFleetRepos(accessToken),
    opts.preferIds ?? [],
  );
  const deepBudget = new Set(refs.slice(0, 15).map((r) => r.id));
  const thresholds = loadThresholdsFromEnv();

  const tracked = await mapPool(refs, 4, async (ref) => {
    const deep = deepBudget.has(ref.id);
    const signals = deep
      ? await signalsForRepo(accessToken, ref.owner, ref.name)
      : { vulns: [], outdatedMajors: 0 };
    const responseDays = deep
      ? await medianFirstResponseDays(accessToken, ref.owner, ref.name)
      : 0;
    const contributors = deep
      ? await activeContributorCount90d(accessToken, ref.owner, ref.name)
      : 1;
    const scores = scoreRepo(
      {
        daysSincePush: daysSince(ref.pushedAt),
        vulns: signals.vulns,
        outdatedMajors: signals.outdatedMajors,
        medianFirstResponseDays: responseDays,
        openBacklog: ref.openIssues,
        activeContributors90d: contributors,
      },
      thresholds,
    );
    return {
      ...ref,
      scores,
      packages: [],
      snoozedUntil: null,
      medianFirstResponseDays: deep ? responseDays : null,
    } satisfies TrackedRepo;
  });

  return tracked.sort((a, b) =>
    compareQueue(
      {
        critical: a.scores?.critical ?? false,
        urgency: a.scores?.urgency ?? 0,
      },
      {
        critical: b.scores?.critical ?? false,
        urgency: b.scores?.urgency ?? 0,
      },
    ),
  );
}
