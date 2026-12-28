export const ISSUE_LABEL_ALLOWLIST = [
  "bug",
  "enhancement",
  "good first issue",
] as const;

export type AllowedLabel = (typeof ISSUE_LABEL_ALLOWLIST)[number];

export function filterLabels(labels: string[]): AllowedLabel[] {
  const allowed = new Set<string>(ISSUE_LABEL_ALLOWLIST);
  return labels.filter((l): l is AllowedLabel => allowed.has(l));
}

export function titleTooSimilar(openTitles: string[], next: string): boolean {
  const norm = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const target = norm(next);
  if (!target) return true;
  return openTitles.some((t) => {
    const n = norm(t);
    return n === target || n.includes(target) || target.includes(n);
  });
}

export async function listOpenIssueTitles(
  accessToken: string,
  owner: string,
  repo: string,
): Promise<string[]> {
  const url = new URL(
    `https://api.github.com/repos/${owner}/${repo}/issues`,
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
  if (!res.ok) return [];
  const data = (await res.json()) as { title?: string; pull_request?: unknown }[];
  return data.filter((i) => !i.pull_request).map((i) => i.title ?? "");
}

export async function createGitHubIssue(input: {
  accessToken: string;
  owner: string;
  repo: string;
  title: string;
  body: string;
  labels: string[];
}): Promise<{ html_url: string; number: number }> {
  const labels = filterLabels(input.labels);
  const res = await fetch(
    `https://api.github.com/repos/${input.owner}/${input.repo}/issues`,
    {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${input.accessToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "oss-x",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: input.title.slice(0, 72),
        body: input.body.trim(),
        labels,
      }),
      cache: "no-store",
    },
  );

  if (!res.ok) {
    throw new Error(`Create issue failed: ${res.status}`);
  }

  const data = (await res.json()) as { html_url: string; number: number };
  return { html_url: data.html_url, number: data.number };
}
