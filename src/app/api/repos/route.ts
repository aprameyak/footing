import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getGithubToken } from "@/lib/auth/session";
import { parseGitHubInput } from "@/lib/utils/github-parse";
import {
  ingestRepository,
  ingestSingleIssue,
  rankOpportunitiesForUser,
  deepenOpportunityAnalysis,
} from "@/lib/github/ingest";
import { prisma } from "@/lib/db/prisma";
import { toJson } from "@/lib/utils/json";
import { z } from "zod";

const INGEST_TIMEOUT_MS = 25000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("INGEST_TIMEOUT")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const body = z.object({ input: z.string().min(3) }).safeParse(json);
  if (!body.success) {
    return NextResponse.json(
      { error: "Provide a GitHub repository or issue URL" },
      { status: 400 }
    );
  }
  const parsed = parseGitHubInput(body.data.input);
  if (!parsed) {
    return NextResponse.json(
      { error: "Could not parse GitHub repository or issue URL" },
      { status: 400 }
    );
  }

  const userId = session.user.id;
  const input = body.data.input;
  const target = parsed;
  const token = await getGithubToken(userId);

  try {
    return await withTimeout(analyzeInput(), INGEST_TIMEOUT_MS);
  } catch (e) {
    if (e instanceof Error && e.message === "INGEST_TIMEOUT") {
      return NextResponse.json(
        { error: "Repository analysis timed out. Try again with a smaller repository.", code: "timeout" },
        { status: 504 }
      );
    }
    const status = e instanceof Error && "status" in e ? e.status : undefined;
    if (status === 429 || (status === 403 && e instanceof Error && /rate limit/i.test(e.message))) {
      return NextResponse.json(
        { error: "GitHub’s request limit was reached. Try again later." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Could not analyze this repository. Check that it is public and try again." },
      { status: 502 }
    );
  }

  async function analyzeInput() {
    let repositoryId: string;
    let fullName: string;
    let focusOpportunityId: string | null = null;

    if (target.kind === "issue") {
      const single = await ingestSingleIssue(
        target.owner,
        target.repo,
        target.number,
        token
      );
      repositoryId = single.repository.id;
      fullName = single.repository.fullName;
      focusOpportunityId = single.opportunity.id;
      await deepenOpportunityAnalysis(
        focusOpportunityId,
        userId,
        token
      );
    } else {
      const recent = !token && await prisma.repository.findFirst({
        where: {
          fullName: target.owner + "/" + target.repo,
          lastAnalyzedAt: { gte: new Date(Date.now() - 15 * 60_000) },
          opportunities: { some: {} },
        },
        select: { id: true, fullName: true },
      });
      const repository = recent ||
        (await ingestRepository(target.owner, target.repo, token)).repository;
      repositoryId = repository.id;
      fullName = repository.fullName;
    }

    await prisma.userRepositoryInterest.upsert({
      where: {
        userId_fullName: {
          userId: userId,
          fullName,
        },
      },
      create: {
        userId: userId,
        fullName,
        repositoryId,
      },
      update: { repositoryId },
    });

    const ranked = await rankOpportunitiesForUser(
      userId,
      repositoryId
    );

    await prisma.recommendationEvent.create({
      data: {
        userId: userId,
        opportunityId: focusOpportunityId,
        event: "repo_analyzed",
        metadata: { fullName, input: input },
      },
    });

    const issueIds = ranked.slice(0, 20).map((r) => r.issue.id);
    const labelRows = await prisma.issueLabel.findMany({
      where: { issueId: { in: issueIds } },
    });
    const labelsByIssue = new Map<string, string[]>();
    for (const row of labelRows) {
      const list = labelsByIssue.get(row.issueId) || [];
      list.push(row.name);
      labelsByIssue.set(row.issueId, list);
    }

    return NextResponse.json(
      toJson({
        repositoryId,
        fullName,
        focusOpportunityId,
        opportunities: ranked.slice(0, 20).map((r) => ({
          id: r.opportunityId,
          score: r.score,
          reasons: r.reasons,
          title: r.issue.title,
          number: r.issue.number,
          htmlUrl: r.issue.htmlUrl,
          issueType: r.issueType,
          changeComplexity: r.changeComplexity,
          setupFriction: r.setupFriction,
          updatedAt: r.issue.updatedAtGithub,
          labels: labelsByIssue.get(r.issue.id) || [],
        })),
      })
    );
  }
}
