import { maintainerSession } from "@/lib/auth/maintainer";
import { geminiConfigured, generateIssueDraft } from "@/lib/gemini";
import { authConfigured } from "@/lib/github";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!authConfigured() || !geminiConfigured()) {
    return Response.json({ error: "not configured" }, { status: 503 });
  }

  const session = await maintainerSession();
  if (!session?.accessToken) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    owner?: string;
    name?: string;
    why?: string;
    urgency?: number;
    critical?: boolean;
  };

  if (!body.owner || !body.name || !body.why) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  try {
    const draft = await generateIssueDraft({
      owner: body.owner,
      name: body.name,
      why: body.why,
      urgency: body.urgency ?? 0,
      critical: Boolean(body.critical),
    });
    return Response.json({ draft, confirmRequired: true });
  } catch {
    return Response.json({ error: "draft failed" }, { status: 502 });
  }
}
