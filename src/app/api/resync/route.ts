import { cookies } from "next/headers";
import { maintainerSession } from "@/lib/auth/maintainer";
import { resolveAccessToken } from "@/lib/access-token";
import { getFleet, invalidateFleet } from "@/lib/fleet-cache";
import { authConfigured } from "@/lib/github";
import { WATCHLIST_COOKIE, parseWatchCookie } from "@/lib/watchlist";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = authConfigured() ? await maintainerSession() : null;
  const token = await resolveAccessToken(session);
  if (!token) {
    return Response.json({ error: "auth required" }, { status: 401 });
  }

  try {
    const jar = await cookies();
    const preferIds = parseWatchCookie(jar.get(WATCHLIST_COOKIE)?.value);
    invalidateFleet(token);
    const repos = await getFleet(token, Date.now(), {
      force: true,
      preferIds,
    });
    return Response.json({ ok: true, count: repos.length });
  } catch {
    return Response.json({ error: "resync failed" }, { status: 502 });
  }
}
