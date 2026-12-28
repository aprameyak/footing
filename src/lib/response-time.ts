export function medianNumber(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

type GhIssue = {
  number: number;
  pull_request?: unknown;
  comments: number;
  created_at: string;
};

type GhComment = {
  created_at: string;
};

export async function medianFirstResponseDays(
  accessToken: string,
  owner: string,
  repo: string,
): Promise<number> {
  const url = new URL(
    `https://api.github.com/repos/${owner}/${repo}/issues`,
  );
  url.searchParams.set("state", "closed");
  url.searchParams.set("sort", "updated");
  url.searchParams.set("direction", "desc");
  url.searchParams.set("per_page", "15");

  const res = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "oss-x",
    },
    cache: "no-store",
  });
  if (!res.ok) return 0;

  const issues = ((await res.json()) as GhIssue[])
    .filter((i) => !i.pull_request && i.comments > 0)
    .slice(0, 8);

  const days: number[] = [];
  for (const issue of issues) {
    const cRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/issues/${issue.number}/comments?per_page=1`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${accessToken}`,
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "oss-x",
        },
        cache: "no-store",
      },
    );
    if (!cRes.ok) continue;
    const comments = (await cRes.json()) as GhComment[];
    const first = comments[0];
    if (!first) continue;
    const created = Date.parse(issue.created_at);
    const replied = Date.parse(first.created_at);
    if (!Number.isFinite(created) || !Number.isFinite(replied)) continue;
    const d = Math.max(0, (replied - created) / 86400000);
    days.push(d);
  }

  return Math.round(medianNumber(days) * 10) / 10;
}
