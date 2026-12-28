import type { LoadThresholds } from "./thresholds";
import { DEFAULT_LOAD_THRESHOLDS } from "./thresholds";
import type { Severity } from "./types";

const SEV_WEIGHT: Record<Severity, number> = {
  critical: 35,
  high: 8,
  moderate: 3,
  low: 1,
};

function finiteNonNeg(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

export function freshnessScore(daysSincePush: number): number {
  const days = finiteNonNeg(daysSincePush);
  if (days <= 14) return 100;
  if (days >= 180) return 0;
  return Math.round(100 * (1 - (days - 14) / (180 - 14)));
}

export function debtScore(input: {
  vulns: { severity: Severity; count: number }[];
  outdatedMajors: number;
}): number {
  const weighted = input.vulns.reduce((sum, v) => {
    const count = finiteNonNeg(v.count);
    return sum + SEV_WEIGHT[v.severity] * count;
  }, 0);
  const raw = weighted + finiteNonNeg(input.outdatedMajors) * 3;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function loadScore(input: {
  medianFirstResponseDays: number;
  openBacklog: number;
  activeContributors90d: number;
}): number {
  const responseDays = finiteNonNeg(input.medianFirstResponseDays);
  const backlog = finiteNonNeg(input.openBacklog);
  const contribs = input.activeContributors90d;
  const people =
    !Number.isFinite(contribs) || contribs <= 0 ? 0.25 : contribs;
  const backlogPressure = backlog / people;
  const responsePart = Math.min(100, responseDays * 6);
  const backlogPart = Math.min(100, backlogPressure * 8);
  return Math.round(0.55 * responsePart + 0.45 * backlogPart);
}

export function urgencyScore(
  debt: number,
  load: number,
  freshness: number,
): number {
  const d = Math.max(0, Math.min(100, finiteNonNeg(debt)));
  const l = Math.max(0, Math.min(100, finiteNonNeg(load)));
  const f = Math.max(0, Math.min(100, finiteNonNeg(freshness)));
  return Math.round(0.45 * d + 0.35 * l + 0.2 * (100 - f));
}

export function loadFlag(
  input: {
    medianFirstResponseDays: number;
    openBacklog: number;
  },
  thresholds: LoadThresholds = DEFAULT_LOAD_THRESHOLDS,
): "high" | "low" {
  if (
    finiteNonNeg(input.medianFirstResponseDays) > thresholds.responseDays ||
    finiteNonNeg(input.openBacklog) > thresholds.backlog
  ) {
    return "high";
  }
  return "low";
}

export function hasCritical(
  vulns: { severity: Severity; count: number }[],
): boolean {
  return vulns.some(
    (v) => v.severity === "critical" && finiteNonNeg(v.count) > 0,
  );
}

export function queueRank(input: {
  critical: boolean;
  urgency: number;
}): number {
  const urgency = Math.max(0, Math.min(100, finiteNonNeg(input.urgency)));
  return input.critical ? 1000 + urgency : urgency;
}

export function compareQueue(
  a: { critical: boolean; urgency: number },
  b: { critical: boolean; urgency: number },
): number {
  return queueRank(b) - queueRank(a);
}
