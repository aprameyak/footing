# OSSX

OSSX brings contribution workspaces and maintainer triage into one dashboard. It helps developers find open-source issues they can realistically finish, then walks them from reading the issue to opening a pull request. It reads a repository through the GitHub API, scores its open issues against your skills and goals, and turns the repo's own docs into setup and verification checklists.

## How you use it

1. Open [OSSX](https://ossx.aprameyakannan.com) and continue as a guest. Signing out ends access to guest work. GitHub sign-in is available when OAuth is configured.
2. Paste `owner/repo` or a public GitHub issue URL on the dashboard. Optionally choose skills, learning goals and a challenge level to personalize matches.
3. OSSX ingests the repo and its open issues, ranks them for you, and lists the reasons for each match, both for and against.
4. Open an issue to investigate it: a summary, what the maintainer asked for, difficulty estimates with an explanation, viability signals, suggested files to start from, and reproduce steps. Inferred items are labeled as inferred.
5. Start a contribution to get a workspace with seven stages: understand, setup, reproduce, investigate, implement, verify, submit.

## Features

- Matching (`src/lib/matching/engine.ts`): rule-based scoring on language, topic, and label overlap, issue recency, assignees, linked PRs, comment count, archived status, setup friction, and estimated complexity, weighted by your challenge preference.
- Repository readiness (`src/lib/analysis/repository.ts`): detects CONTRIBUTING docs, documented setup and test instructions, issue templates, recent activity and external PRs, CLA requirements, and AI policies, and extracts shell commands from fenced code blocks into checklists that link back to the source file. When a repository has no CONTRIBUTING file or no clear test script, OSSX still builds a fallback checklist: fork and clone steps are inferred, setup commands found in the README are kept, and custom names such as `test:ci`, `verify`, `make test`, or a turbo pipeline become inferred verify items. Inferred items are labeled as inferred so you can tell them from commands copied out of the docs.
- Issue analysis (`src/lib/analysis/issue.ts`): heuristic classification of issue type, code change size, codebase context, and concept complexity, plus suggested relevant paths from the repo tree.
- "I'm stuck" help (`src/lib/analysis/stuck.ts`): fixed guidance for ten blocker categories, such as "Repo won't run", "Tests are failing", and "Maintainer requested changes".
- Saved and hidden opportunities, a search page with label filters (good first issue, help wanted), a contributions list, and a profile.

Issue matching is deterministic. Only the optional issue drafting tool uses Gemini.

## Maintain repositories

Start at `/dashboard` and open **Repository triage**. Sign in with GitHub to rank public repositories by outstanding work, response time, dependency alerts and activity. Guests and local dev accounts see a sample queue. Watch or snooze a repository, inspect its score history, or open it in Find issues. Contributor preferences are optional for maintainers.

- Normal sign-in requests profile and email access. Triage offers a separate authorization step for organization membership, public issue creation and security alerts. Publishing an issue requires confirmation.
- Set `GEMINI_API_KEY` for issue drafting, or `RESEND_API_KEY` and `RESEND_FROM` for optional digest emails.
- See [GitHub App setup](CONTRIBUTING.md#setup) for installation access. Badges remain available at `/api/badge/OWNER/REPO`.
- Existing Footing installations can keep their PostgreSQL database and OAuth callback. The contributor schema is unchanged. Watchlists, snoozes and history use the original OSS-X browser keys on the same origin.

## Missing setup docs

If a repository has little documentation, the setup checklist still starts with the inferred fork and clone steps. Commands found in fenced blocks are added when they exist. If no test command is documented, check the inferred verify items and the linked source file before treating them as required.

For a repo with only a short README and `npm install`, expect an install step plus inferred fork and clone items, and an inferred verify step only when a custom test script or Makefile target is mentioned. You can edit the workspace checklist after it is created if a step does not apply.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- Auth.js (next-auth v5) with GitHub OAuth and an optional dev-only credentials login
- Prisma 5 with PostgreSQL
- Octokit for the GitHub REST API, zod for input validation

## Getting started

Prerequisites: Node.js 20+, pnpm 10+, PostgreSQL.

```bash
createdb footing
cp .env.example .env     # then set AUTH_SECRET, e.g. openssl rand -base64 32
pnpm install
pnpm db:push
pnpm dev                 # http://localhost:3000
```

Environment variables (see `.env.example`):

- `DATABASE_URL`: Postgres connection string
- `AUTH_SECRET`: Auth.js secret
- `AUTH_URL`, `NEXTAUTH_URL`: app URL
- `ENABLE_DEV_LOGIN`: enables the local dev login. It is always off when `NODE_ENV` is `production`, and it is also enabled when `GITHUB_CLIENT_ID` is unset.
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`: GitHub OAuth app (scopes `read:user user:email`)
- `GITHUB_TOKEN`: optional, raises the GitHub API rate limit

Other scripts: `pnpm build`, `pnpm start`, `pnpm lint`, `pnpm typecheck`, `pnpm db:studio`. Run `pnpm check` for the full test, lint, type and build checks.

## How it works

- `src/app/(app)/`: signed-in pages: `feed`, `search`, `saved`, `contributions`, `profile`, `investigate/[id]`, and `workspace/[id]`. `src/middleware.ts` redirects signed-out users to `/login`.
- `src/app/api/`: route handlers for `repos` (ingest a pasted repo or issue), `opportunities`, `contributions`, `onboarding`, and Auth.js.
- `src/lib/github/client.ts` fetches repo bundles, issue details, and file trees with Octokit. `src/lib/github/ingest.ts` stores them, runs the analyzers, ranks opportunities for a user, and creates contribution workspaces.
- `prisma/schema.prisma`: users and their skills and goals, repositories and their docs and analysis, issues and their analysis, opportunities with match reasons, and contributions with stages, checklist items, blockers, and pull requests.

## Contributing

Issues and pull requests are welcome. Run `pnpm check` before opening a PR.

## License

MIT, see [LICENSE](LICENSE).

## Issue Generator

The [Issue Generator workflow](.github/workflows/issues.yml) runs on Mondays and can be started from Actions. It calls the [local reusable workflow](.github/workflows/generate.yml) ported from [issue-generator](https://github.com/aprameyak/issue-generator). Set the GitHub Actions secret `GEMINI_API_KEY` to enable it. A run sends the focus area, tracked file names, short source samples, README excerpt and open issue titles to Gemini. It can publish up to five issues, checks for duplicate titles and restricts labels. This is separate from individual drafts in the triage UI, which require confirmation.

## Cloudflare Workers

The production Worker uses D1. Local development uses PostgreSQL. Set `AUTH_SECRET` with `pnpm exec wrangler secret put AUTH_SECRET`. Guest access is controlled by `ENABLE_GUEST_LOGIN`. For GitHub login, add `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` as Worker secrets and register `https://ossx.aprameyakannan.com/api/auth/callback/github` with GitHub.

Run `pnpm build:worker` to generate the SQLite client and build with OpenNext. Apply pending migrations with `pnpm exec wrangler d1 migrations apply ossx-db --remote` before `pnpm exec wrangler deploy`. Run `pnpm exec prisma generate` to switch back to PostgreSQL locally.
