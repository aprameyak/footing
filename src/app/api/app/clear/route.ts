import { maintainerSession } from "@/lib/auth/maintainer";
import { NextResponse } from "next/server";
import { INSTALLATION_COOKIE } from "@/lib/github-app";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await maintainerSession())?.canManageApp) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const res = NextResponse.redirect(new URL("/setup", req.url), 303);
  res.cookies.set(INSTALLATION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
