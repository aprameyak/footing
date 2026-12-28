import { maintainerSession } from "@/lib/auth/maintainer";
import { cookies } from "next/headers";
import Link from "next/link";
import {
  INSTALLATION_COOKIE,
  appInstallUrl,
  githubAppCredentials,
  listAppInstallations,
  parseInstallationId,
} from "@/lib/github-app";

export const dynamic = "force-dynamic";

export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await maintainerSession())?.canManageApp) {
    return (
      <section className="panel p-6">
        <h1 className="text-xl font-semibold">GitHub App setup</h1>
        <p className="my-3">Only the configured GitHub App administrator can manage installations. You can use triage with your own GitHub account.</p>
        <Link href="/app">Open triage →</Link>
      </section>
    );
  }
  const params = await searchParams;
  const jar = await cookies();
  const cookieId = parseInstallationId(jar.get(INSTALLATION_COOKIE)?.value);
  const envId = parseInstallationId(process.env.GITHUB_APP_INSTALLATION_ID);
  const activeId = cookieId ?? envId;
  const slug = process.env.GITHUB_APP_SLUG?.trim() ?? "";
  const creds = githubAppCredentials();
  const error =
    typeof params.error === "string" ? params.error : null;
  const ok = params.ok === "1";

  let installations: Awaited<ReturnType<typeof listAppInstallations>> = [];
  let listError: string | null = null;
  if (creds) {
    try {
      installations = await listAppInstallations();
    } catch {
      listError = "Could not list installations.";
    }
  }

  return (
    <>
      <section className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Setup</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Install the GitHub App on an account or org, then use triage.
          </p>
        </div>

        {ok ? (
          <p className="text-sm text-[var(--ok)]">
            Installation saved{activeId ? ` (${activeId})` : ""}.
          </p>
        ) : null}
        {error ? (
          <p className="text-sm text-[var(--danger)]">
            {error === "missing_installation"
              ? "No installation id returned."
              : error}
          </p>
        ) : null}

        <section className="border border-[var(--line)] p-4">
          <h2 className="text-sm font-medium">Status</h2>
          <ul className="mt-2 space-y-1 text-sm text-[var(--muted)]">
            <li>App credentials: {creds ? "set" : "missing"}</li>
            <li>
              Active installation: {activeId ?? "none"}
              {cookieId ? " (cookie)" : envId ? " (env)" : ""}
            </li>
            <li>App slug: {slug || "GITHUB_APP_SLUG unset"}</li>
          </ul>
        </section>

        {slug ? (
          <a
            href={appInstallUrl(slug)}
            className="w-fit rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white"
          >
            Install on GitHub
          </a>
        ) : (
          <p className="text-sm text-[var(--muted)]">
            Set GITHUB_APP_SLUG to show the install button.
          </p>
        )}

        {listError ? (
          <p className="text-sm text-[var(--danger)]">{listError}</p>
        ) : null}

        {installations.length > 0 ? (
          <section className="border border-[var(--line)] p-4">
            <h2 className="text-sm font-medium">Installations</h2>
            <ul className="mt-3 divide-y divide-[var(--line)]">
              {installations.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm"
                >
                  <span>
                    {row.account}
                    <span className="text-[var(--muted)]">
                      {" "}
                      · {row.accountType} · {row.id}
                    </span>
                  </span>
                  <form action="/api/app/setup" method="post">
                    <input
                      type="hidden"
                      name="installation_id"
                      value={row.id}
                    />
                    <button
                      type="submit"
                      className="rounded-md border border-[var(--line)] px-3 py-1.5"
                    >
                      {activeId === row.id ? "Active" : "Use"}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {activeId ? (
          <form action="/api/app/clear" method="post">
            <button
              type="submit"
              className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm"
            >
              Clear saved installation
            </button>
          </form>
        ) : null}

        <p className="text-sm">
          <Link href="/app" className="underline">
            Open triage
          </Link>
        </p>
      </section>
    </>
  );
}
