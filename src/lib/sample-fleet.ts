import { compareQueue } from "./scoring";
import { scoreRepo } from "./score-repo";
import type { TrackedRepo } from "./types";

const raw = [
  {
    id: "sample-api",
    owner: "example",
    name: "api",
    htmlUrl: "https://github.com/example/api",
    language: "TypeScript",
    stars: 12,
    pushedAt: new Date(Date.now() - 4 * 864e5).toISOString(),
    openIssues: 8,
    openPrs: 4,
    daysSincePush: 4,
    vulns: [{ severity: "critical" as const, count: 1 }],
    outdatedMajors: 0,
    medianFirstResponseDays: 3,
    openBacklog: 12,
    activeContributors90d: 2,
  },
  {
    id: "sample-cli",
    owner: "example",
    name: "cli",
    htmlUrl: "https://github.com/example/cli",
    language: "Go",
    stars: 40,
    pushedAt: new Date(Date.now() - 20 * 864e5).toISOString(),
    openIssues: 40,
    openPrs: 15,
    daysSincePush: 20,
    vulns: [{ severity: "high" as const, count: 1 }],
    outdatedMajors: 0,
    medianFirstResponseDays: 11,
    openBacklog: 55,
    activeContributors90d: 1,
  },
  {
    id: "sample-docs",
    owner: "example",
    name: "docs",
    htmlUrl: "https://github.com/example/docs",
    language: "Markdown",
    stars: 3,
    pushedAt: new Date(Date.now() - 140 * 864e5).toISOString(),
    openIssues: 2,
    openPrs: 1,
    daysSincePush: 140,
    vulns: [] as { severity: "critical" | "high" | "moderate" | "low"; count: number }[],
    outdatedMajors: 2,
    medianFirstResponseDays: 2,
    openBacklog: 3,
    activeContributors90d: 1,
  },
  {
    id: "sample-web",
    owner: "example",
    name: "web",
    htmlUrl: "https://github.com/example/web",
    language: "TypeScript",
    stars: 22,
    pushedAt: new Date(Date.now() - 2 * 864e5).toISOString(),
    openIssues: 3,
    openPrs: 1,
    daysSincePush: 2,
    vulns: [] as { severity: "critical" | "high" | "moderate" | "low"; count: number }[],
    outdatedMajors: 0,
    medianFirstResponseDays: 1,
    openBacklog: 4,
    activeContributors90d: 3,
  },
];

export function sampleFleet(): TrackedRepo[] {
  return raw
    .map((r) => {
      const scores = scoreRepo({
        daysSincePush: r.daysSincePush,
        vulns: r.vulns,
        outdatedMajors: r.outdatedMajors,
        medianFirstResponseDays: r.medianFirstResponseDays,
        openBacklog: r.openBacklog,
        activeContributors90d: r.activeContributors90d,
      });
      return {
        id: r.id,
        owner: r.owner,
        name: r.name,
        htmlUrl: r.htmlUrl,
        language: r.language,
        stars: r.stars,
        pushedAt: r.pushedAt,
        openIssues: r.openIssues,
        openPrs: r.openPrs,
        scores,
        packages: [],
        snoozedUntil: null,
        medianFirstResponseDays: r.medianFirstResponseDays,
      } satisfies TrackedRepo;
    })
    .sort((a, b) =>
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
