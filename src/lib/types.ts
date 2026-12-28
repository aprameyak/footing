export type Severity = "critical" | "high" | "moderate" | "low";

export type RepoRef = {
  id: string;
  owner: string;
  name: string;
  htmlUrl: string;
  language: string | null;
  stars: number;
  pushedAt: string;
  openIssues: number;
  openPrs: number;
};

export type PackageHit = {
  name: string;
  current: string;
  latest: string | null;
  severity: Severity | null;
  advisoryId: string | null;
};

export type RepoScores = {
  debt: number;
  load: number;
  freshness: number;
  urgency: number;
  loadFlag: "high" | "low";
  critical: boolean;
  why: string;
};

export type TrackedRepo = RepoRef & {
  scores: RepoScores | null;
  packages: PackageHit[];
  snoozedUntil: string | null;
  medianFirstResponseDays: number | null;
};
