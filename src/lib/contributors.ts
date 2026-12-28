type GhCommit = {
  author?: { login?: string | null } | null;
  commit?: { author?: { name?: string | null } | null };
};

export async function activeContributorCount90d(
  accessToken: string,
  owner: string,
  repo: string,
  now = Date.now(),
): Promise<number> {
  const since = new Date(now - 90 * 86400000).toISOString();
  const authors = new Set<string>();

  for (let page = 1; page <= 2; page += 1) {
    const url = new URL(
      `https://api.github.com/repos/${owner}/${repo}/commits`,
    );
    url.searchParams.set("since", since);
    url.searchParams.set("per_page", "100");
    url.searchParams.set("page", String(page));

    const res = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${accessToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "oss-x",
      },
      cache: "no-store",
    });

    if (!res.ok) break;
    const batch = (await res.json()) as GhCommit[];
    if (batch.length === 0) break;

    for (const c of batch) {
      const login = c.author?.login;
      if (login) authors.add(login.toLowerCase());
      else {
        const name = c.commit?.author?.name;
        if (name) authors.add(`name:${name.toLowerCase()}`);
      }
    }

    if (batch.length < 100) break;
  }

  return authors.size;
}

export function countUniqueAuthors(
  commits: {
    author?: { login?: string | null } | null;
    commit?: { author?: { name?: string | null } | null };
  }[],
): number {
  const authors = new Set<string>();
  for (const c of commits) {
    const login = c.author?.login;
    if (login) authors.add(login.toLowerCase());
    else {
      const name = c.commit?.author?.name;
      if (name) authors.add(`name:${name.toLowerCase()}`);
    }
  }
  return authors.size;
}
