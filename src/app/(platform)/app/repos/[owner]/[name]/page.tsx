import Link from "next/link";
import { notFound } from "next/navigation";
import { maintainerSession } from "@/lib/auth/maintainer";
import { RepoHistory } from "@/components/repo-history";
import { resolveAccessToken } from "@/lib/access-token";
import { getFleet } from "@/lib/fleet-cache";
import { authConfigured } from "@/lib/github";
import { sampleFleet } from "@/lib/sample-fleet";

export const dynamic = "force-dynamic";

export default async function RepoDetailPage({
  params,
}: {
  params: Promise<{ owner: string; name: string }>;
}) {
  const { owner, name } = await params;
  const session = authConfigured() ? await maintainerSession() : null;
  const token = await resolveAccessToken(session);

  let repos = sampleFleet();
  if (token) {
    try {
      repos = await getFleet(token);
    } catch {
      repos = sampleFleet();
    }
  }

  const repo = repos.find(
    (r) =>
      r.owner.toLowerCase() === owner.toLowerCase() &&
      r.name.toLowerCase() === name.toLowerCase(),
  );
  if (!repo) notFound();

  const s = repo.scores;

  return (
    <>
      <section className="mx-auto max-w-3xl px-6 py-8">
        <p className="mb-4 text-sm">
          <Link href="/app" className="text-[var(--muted)] hover:underline">
            ← Triage
          </Link>
          {token && (
            <Link className="ml-5" href={{ pathname: "/feed", query: { analyze: repo.owner + "/" + repo.name } }}>
              Find issues to contribute to →
            </Link>
          )}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {repo.owner}/{repo.name}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className="underline">
            GitHub
          </a>
          {repo.language ? ` · ${repo.language}` : ""}
          {` · ★ ${repo.stars}`}
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <dt className="text-xs uppercase text-[var(--muted)]">Urgency</dt>
            <dd className="mono text-xl">{s?.urgency ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-[var(--muted)]">Debt</dt>
            <dd className="mono text-xl">{s?.debt ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-[var(--muted)]">Load</dt>
            <dd className="mono text-xl">{s?.load ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-[var(--muted)]">Freshness</dt>
            <dd className="mono text-xl">{s?.freshness ?? "—"}</dd>
          </div>
        </dl>

        <div className="mt-6 border border-[var(--line)] p-4">
          <p className="text-sm text-[var(--muted)]">Why</p>
          <p className="mt-1">{s?.why ?? "—"}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs uppercase">
            {s?.critical ? (
              <span className="text-[var(--danger)]">critical</span>
            ) : null}
            {s?.loadFlag === "high" ? (
              <span className="text-[var(--warn)]">load</span>
            ) : null}
          </div>
        </div>

        <p className="mt-6 text-sm text-[var(--muted)]">
          Open issues/PRs (GitHub count): {repo.openIssues}
        </p>

        <div className="mt-8 border border-[var(--line)] p-4">
          <p className="text-sm text-[var(--muted)]">Badge</p>
          <p className="mt-2 mono text-xs break-all">
            {`![oss-x](/api/badge/${repo.owner}/${repo.name})`}
          </p>
        </div>

        <RepoHistory repoId={repo.id} />
      </section>
    </>
  );
}
