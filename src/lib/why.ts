import type { LoadThresholds } from "./thresholds";
import { DEFAULT_LOAD_THRESHOLDS } from "./thresholds";
import type { Severity } from "./types";

export function whyLine(
  input: {
    criticalCount: number;
    topSeverity: Severity | null;
    medianFirstResponseDays: number;
    openBacklog: number;
    daysSincePush: number;
    outdatedMajors: number;
  },
  thresholds: LoadThresholds = DEFAULT_LOAD_THRESHOLDS,
): string {
  if (input.criticalCount > 0) {
    return input.criticalCount === 1
      ? "1 critical advisory"
      : `${input.criticalCount} critical advisories`;
  }
  if (input.topSeverity === "high") {
    return "high severity deps";
  }
  if (input.medianFirstResponseDays > thresholds.responseDays) {
    return `first response ~${Math.round(input.medianFirstResponseDays)}d`;
  }
  if (input.openBacklog > thresholds.backlog) {
    return `${input.openBacklog} open issues/prs`;
  }
  if (input.daysSincePush > 90) {
    return `no push in ${input.daysSincePush}d`;
  }
  if (input.outdatedMajors > 0) {
    return `${input.outdatedMajors} major bump${input.outdatedMajors === 1 ? "" : "s"} behind`;
  }
  return "quiet";
}
