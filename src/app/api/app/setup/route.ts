import { maintainerSession } from "@/lib/auth/maintainer";
import { NextResponse } from "next/server";
import {
  INSTALLATION_COOKIE,
  parseInstallationId,
} from "@/lib/github-app";

export const dynamic = "force-dynamic";

function redirectToSetup(req: Request, query: Record<string, string>) {
  const url = new URL("/setup", req.url);
  for (const [k, v] of Object.entries(query)) {
    url.searchParams.set(k, v);
  }
  return url;
}

export async function GET(req: Request) {
  if (!(await maintainerSession())?.canManageApp) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const incoming = new URL(req.url);
  const installationId = parseInstallationId(
    incoming.searchParams.get("installation_id"),
  );
  const setupAction = incoming.searchParams.get("setup_action") ?? "install";

  if (!installationId) {
    return NextResponse.redirect(
      redirectToSetup(req, { error: "missing_installation" }), 303,
    );
  }

  const res = NextResponse.redirect(
    redirectToSetup(req, {
      ok: "1",
      setup_action: setupAction,
      installation_id: installationId,
    }),
  );
  res.cookies.set(INSTALLATION_COOKIE, installationId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

export async function POST(req: Request) {
  if (!(await maintainerSession())?.canManageApp) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const form = await req.formData();
  const installationId = parseInstallationId(
    String(form.get("installation_id") ?? ""),
  );
  if (!installationId) {
    return NextResponse.redirect(
      redirectToSetup(req, { error: "missing_installation" }), 303,
    );
  }
  const res = NextResponse.redirect(
    redirectToSetup(req, { ok: "1", installation_id: installationId }), 303,
  );
  res.cookies.set(INSTALLATION_COOKIE, installationId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
