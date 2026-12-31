type Pull = {
  html_url: string;
  title: string;
  labels: { name: string }[];
  pull_request: { merged_at: string | null };
};

type Review = {
  user: { login: string } | null;
  author_association: string;
  state: string;
  body: string | null;
  html_url: string;
};

export function milestones(
  pulls: Pull[],
  approved: Set<string>,
  review?: string,
) {
  const unique = new Map<string, Pull>();
  for (const pull of pulls) {
    if (
      !pull.pull_request.merged_at ||
      pull.labels.some((l) => /^(spam|invalid|duplicate)$/i.test(l.name))
    )
      continue;
    unique.set(pull.html_url, pull);
  }
  const merged = [...unique.values()];
  const tagged = (pattern: RegExp) =>
    merged.find((p) => p.labels.some((l) => pattern.test(l.name)));
  const tasks = merged.filter((p) => approved.has(p.html_url)).slice(0, 3);
  return [
    {
      name: "First Merge",
      goal: "Merge a public pull request.",
      links: [merged[0]?.html_url],
    },
    {
      name: "Bug Bounty",
      goal: "Merge a PR labeled bug or bugfix. Badge only, no payout.",
      links: [tagged(/^(bug|bugfix|bug fix)$/i)?.html_url],
    },
    {
      name: "Docs Guide",
      goal: "Merge a PR labeled docs or documentation.",
      links: [tagged(/^(docs|documentation)$/i)?.html_url],
    },
    {
      name: "Task Master",
      goal: "Merge three distinct PRs approved by repository maintainers.",
      links: tasks.map((p) => p.html_url),
      required: 3,
    },
    {
      name: "Reviewer",
      goal: "Write at least 40 characters when approving or requesting changes on another author’s merged PR.",
      links: [review],
    },
  ].map((item) => ({
    ...item,
    required: item.required ?? 1,
    links: item.links.filter((link): link is string => Boolean(link)),
  }));
}

async function github<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch("https://api.github.com/" + path, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error("GitHub unavailable");
  return response.json();
}

export async function loadMilestones(login: string, signal: AbortSignal) {
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(login))
    throw new Error("Invalid username");
  const search = async (filter: string, limit: number) => {
    const params = new URLSearchParams({
      q:
        "is:pr is:merged is:public -label:spam -label:duplicate -label:invalid " +
        filter,
      sort: "updated",
      per_page: String(limit),
    });
    const result = await github<{ items: Pull[] }>(
      "search/issues?" + params,
      signal,
    );
    return result.items;
  };
  const reviews = (pull: Pull) => {
    const match =
      /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)$/.exec(
        pull.html_url,
      );
    if (!match) throw new Error("Invalid pull request");
    return github<Review[]>(
      "repos/" + match[1] + "/pulls/" + match[2] + "/reviews?per_page=100",
      signal,
    );
  };
  const pulls = await search("author:" + login, 10);
  const reviewed = await search(
    "reviewed-by:" + login + " -author:" + login,
    3,
  );
  const approved = new Set<string>();
  for (const pull of pulls) {
    const votes = new Map<string, string>();
    for (const review of await reviews(pull)) {
      const author = review.user?.login;
      if (
        !author ||
        author.toLowerCase() === login.toLowerCase() ||
        !["OWNER", "MEMBER", "COLLABORATOR"].includes(review.author_association)
      )
        continue;
      if (review.state !== "COMMENTED") votes.set(author, review.state);
    }
    if ([...votes.values()].includes("APPROVED")) approved.add(pull.html_url);
    if (approved.size === 3) break;
  }
  let evidence;
  for (const pull of reviewed) {
    evidence = (await reviews(pull)).find(
      (r) =>
        r.user?.login.toLowerCase() === login.toLowerCase() &&
        ["APPROVED", "CHANGES_REQUESTED"].includes(r.state) &&
        (r.body?.trim().length ?? 0) >= 40,
    )?.html_url;
    if (evidence) break;
  }
  return milestones(pulls, approved, evidence);
}
