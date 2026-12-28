import { maintainerSession } from "@/lib/auth/maintainer";
import { authConfigured } from "@/lib/github";
import {
  createGitHubIssue,
  listOpenIssueTitles,
  titleTooSimilar,
} from "@/lib/issue-craft";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!authConfigured()) {
    return Response.json({ error: "not configured" }, { status: 503 });
  }

  const session = await maintainerSession();
  if (!session?.accessToken) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    owner?: string;
    name?: string;
    title?: string;
    body?: string;
    labels?: string[];
    confirmed?: boolean;
  };

  if (!body.confirmed) {
    return Response.json({ error: "confirm required" }, { status: 400 });
  }
  if (!body.owner || !body.name || !body.title || !body.body) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const openTitles = await listOpenIssueTitles(
    session.accessToken,
    body.owner,
    body.name,
  );
  if (titleTooSimilar(openTitles, body.title)) {
    return Response.json({ error: "similar open issue exists" }, { status: 409 });
  }

  try {
    const issue = await createGitHubIssue({
      accessToken: session.accessToken,
      owner: body.owner,
      repo: body.name,
      title: body.title,
      body: body.body,
      labels: body.labels ?? ["enhancement"],
    });
    return Response.json({ issue });
  } catch {
    return Response.json({ error: "create failed" }, { status: 502 });
  }
}
