import {
  debtScore,
  freshnessScore,
  hasCritical,
  loadFlag,
  loadScore,
  urgencyScore,
} from "./scoring";
import type { LoadThresholds } from "./thresholds";
import { DEFAULT_LOAD_THRESHOLDS } from "./thresholds";
import type { RepoScores, Severity } from "./types";
import { whyLine } from "./why";

export function scoreRepo(
  input: {
    daysSincePush: number;
    vulns: { severity: Severity; count: number }[];
    outdatedMajors: number;
    medianFirstResponseDays: number;
    openBacklog: number;
    activeContributors90d: number;
  },
  thresholds: LoadThresholds = DEFAULT_LOAD_THRESHOLDS,
): RepoScores {
  const debt = debtScore({
    vulns: input.vulns,
    outdatedMajors: input.outdatedMajors,
  });
  const load = loadScore({
    medianFirstResponseDays: input.medianFirstResponseDays,
    openBacklog: input.openBacklog,
    activeContributors90d: input.activeContributors90d,
  });
  const freshness = freshnessScore(input.daysSincePush);
  const urgency = urgencyScore(debt, load, freshness);
  const critical = hasCritical(input.vulns);
  const criticalCount = input.vulns
    .filter((v) => v.severity === "critical")
    .reduce((sum, v) => sum + Math.max(0, v.count), 0);
  const order: Severity[] = ["critical", "high", "moderate", "low"];
  const topSeverity =
    order.find((sev) =>
      input.vulns.some((v) => v.severity === sev && v.count > 0),
    ) ?? null;

  return {
    debt,
    load,
    freshness,
    urgency,
    loadFlag: loadFlag(
      {
        medianFirstResponseDays: input.medianFirstResponseDays,
        openBacklog: input.openBacklog,
      },
      thresholds,
    ),
    critical,
    why: whyLine(
      {
        criticalCount,
        topSeverity,
        medianFirstResponseDays: input.medianFirstResponseDays,
        openBacklog: input.openBacklog,
        daysSincePush: input.daysSincePush,
        outdatedMajors: input.outdatedMajors,
      },
      thresholds,
    ),
  };
}
