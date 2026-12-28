import { cookies } from "next/headers";
import { maintainerSession } from "@/lib/auth/maintainer";
import { signIn } from "@/lib/auth";
import { QueueActions } from "@/components/queue-actions";
import { TriageQueue } from "@/components/triage-queue";
import { resolveAccessToken } from "@/lib/access-token";
import { getFleet } from "@/lib/fleet-cache";
import { geminiConfigured } from "@/lib/gemini";
import { authConfigured } from "@/lib/github";
import { resendConfigured } from "@/lib/resend";
import { sampleFleet } from "@/lib/sample-fleet";
import { WATCHLIST_COOKIE, parseWatchCookie } from "@/lib/watchlist";

export const dynamic = "force-dynamic";

export default async function TriagePage() {
  const session = authConfigured() ? await maintainerSession() : null;
  const token = await resolveAccessToken(session);
  const jar = await cookies();
  const preferIds = parseWatchCookie(jar.get(WATCHLIST_COOKIE)?.value);

  let mode: "sample" | "live" = "sample";
  let repos = sampleFleet();
  let error: string | null = null;

  if (token) {
    try {
      repos = await getFleet(token, undefined, { preferIds });
      mode = "live";
    } catch {
      error = "Could not load repos from GitHub.";
      repos = sampleFleet();
      mode = "sample";
    }
  }

  return (
    <>
      <section className="mx-auto max-w-5xl px-6 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Triage</h1>
          </div>
          {session && (
            <form action={async () => {
              "use server";
              await signIn("github", { redirectTo: "/app" }, {
                scope: "read:user user:email read:org public_repo security_events",
              });
            }}>
              <button className="rounded-md border px-3 py-2">Enable issue posting and security alerts</button>
            </form>
          )}
        </header>
        {error ? (
          <p className="mb-4 text-sm text-[var(--danger)]">{error}</p>
        ) : null}
        {mode === "live" ? (
          <div className="mb-4">
            <QueueActions
              repos={repos}
              resyncEnabled={Boolean(token)}
              emailEnabled={Boolean(session?.accessToken) && resendConfigured()}
            />
          </div>
        ) : null}
        {mode === "live" && repos.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No public non-fork personal or org repos on this account.
          </p>
        ) : (
          <TriageQueue
            repos={repos}
            mode={mode}
            craftEnabled={Boolean(session?.accessToken) && geminiConfigured()}
          />
        )}
      </section>
    </>
  );
}
