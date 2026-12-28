export async function fetchRepoFile(
  accessToken: string,
  owner: string,
  repo: string,
  path: string,
): Promise<string | null> {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "oss-x",
    },
    cache: "no-store",
  });

  if (res.status === 404) return null;
  if (!res.ok) return null;

  const data = (await res.json()) as {
    encoding?: string;
    content?: string;
    type?: string;
  };
  if (data.type !== "file" || !data.content) return null;
  if (data.encoding === "base64") {
    return Buffer.from(data.content.replace(/\n/g, ""), "base64").toString(
      "utf8",
    );
  }
  return data.content;
}
