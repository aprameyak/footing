import { Milestones } from "@/components/milestones";
import Link from "next/link";
import { PasteInput } from "@/components/feed/PasteInput";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { formatRelative } from "@/lib/utils/time";

export default async function Dashboard() {
  const { user } = await requireUser();
  const userId = user.id;
  const [saved, active, merged, recent] = await Promise.all([
    prisma.savedOpportunity.count({ where: { userId } }),
    prisma.contribution.count({ where: { userId, status: { notIn: ["abandoned", "merged"] } } }),
    prisma.contribution.count({ where: { userId, status: "merged" } }),
    prisma.contribution.findMany({
      where: { userId, status: { notIn: ["abandoned", "merged"] } },
      orderBy: { updatedAt: "desc" },
      take: 4,
      include: { opportunity: { include: { repository: true, issue: true } } },
    }),
  ]);

  return (
    <div className="space-y-7">
      <header>
        <p className="mono text-xs text-[var(--accent)] mb-2">{user.githubId.startsWith("guest:") ? "Guest workspace" : "@" + user.login}</p>
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
      </header>
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Saved", count: saved, href: "/saved" },
          { label: "In progress", count: active, href: "/contributions" },
          { label: "Merged", count: merged, href: "/contributions" },
        ].map(({ label, count, href }) => (
          <Link href={href} key={label} className="panel rounded-xl px-3 py-4 sm:px-5 hover:border-[var(--accent)]">
            <span className="block text-xs text-[var(--text-muted)]">{label}</span>
            <strong className="mono block mt-2 text-2xl text-[var(--text)]">{count}</strong>
          </Link>
        ))}
      </div>
      <PasteInput />
      <Milestones login={/^\d+$/.test(user.githubId) ? user.login : undefined} />
      <div className="grid md:grid-cols-2 gap-4">
        <section className="panel rounded-xl p-5 flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Contribute</h2>
          <p className="text-[var(--text-muted)]">Find issues that fit your skills or try something more challenging.</p>
          <Link href={user.onboardedAt ? "/feed" : "/onboarding"} className="mt-auto font-medium">
            {user.onboardedAt ? "Browse matches" : "Choose skills and difficulty"} →
          </Link>
        </section>
        <section className="panel rounded-xl p-5 flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Maintain</h2>
          <p className="text-[var(--text-muted)]">{user.githubId.startsWith("guest:") ? "Explore a sample queue of issues, pull requests and dependency alerts." : "Review dependency alerts, spot unanswered requests and plan your next fix."}</p>
          <Link prefetch={false} href="/app" className="mt-auto font-medium">Open repository triage →</Link>
        </section>
      </div>
      <section>
        <h2 className="text-lg font-semibold mb-3">Continue working</h2>
        {recent.length ? recent.map(({ id, opportunity, currentStage, updatedAt }) => (
          <Link key={id} href={`/workspace/${id}`} className="block py-4 border-t">
            <div className="text-[var(--text)] font-medium">{opportunity.issue.title}</div>
            <div className="text-sm text-[var(--text-muted)]">{opportunity.repository.fullName} #{opportunity.issue.number} · {currentStage} · {formatRelative(updatedAt)}</div>
          </Link>
        )) : <p className="text-[var(--text-muted)]">Start a contribution from an issue to keep its setup steps and progress here.</p>}
      </section>
    </div>
  );
}
