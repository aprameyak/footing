import { badgeStatus, renderBadgeSvg } from "@/lib/badge";
import { isSafeRepoPath, scorePublicRepo } from "@/lib/public-repo";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ owner: string; name: string }> },
) {
  const { owner, name } = await ctx.params;
  if (!isSafeRepoPath(owner, name)) {
    return new Response("Invalid repository path", { status: 400 });
  }

  const scores = await scorePublicRepo(owner, name);
  if (!scores) {
    return new Response("Not found", { status: 404 });
  }

  const svg = renderBadgeSvg(
    badgeStatus({
      critical: scores.critical,
      loadFlag: scores.loadFlag,
      urgency: scores.urgency,
    }),
  );

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
