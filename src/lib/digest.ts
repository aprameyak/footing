import type { TrackedRepo } from "./types";

export type DigestLine = {
  fullName: string;
  why: string;
  urgency: number;
  critical: boolean;
};

export function pickDigestRepos(
  repos: TrackedRepo[],
  limit = 10,
): DigestLine[] {
  return repos
    .filter((r) => r.scores)
    .slice(0, Math.max(0, limit))
    .map((r) => ({
      fullName: `${r.owner}/${r.name}`,
      why: r.scores?.why ?? "—",
      urgency: r.scores?.urgency ?? 0,
      critical: Boolean(r.scores?.critical),
    }));
}

export function formatDigestText(lines: DigestLine[]): string {
  if (lines.length === 0) {
    return "OSSX digest\n\nNo repos in queue.";
  }
  const body = lines
    .map((line, i) => {
      const tag = line.critical ? "critical" : `urgency ${line.urgency}`;
      return `${i + 1}. ${line.fullName} — ${tag} — ${line.why}`;
    })
    .join("\n");
  return `OSSX digest\n\n${body}\n`;
}
