# Contributing

## Setup

Node 22 or newer.

```sh
cp .env.example .env
pnpm install
pnpm db:push
pnpm check
```

Fill `.env` only as needed. Never commit secrets.

### GitHub login on localhost

1. Open [New OAuth App](https://github.com/settings/applications/new) and name the app OSSX Local.
2. Set the homepage to `http://localhost:3000` and the authorization callback URL to `http://localhost:3000/api/auth/callback/github`.
3. Register the app, generate a client secret and put the credentials in `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `.env`. Generate a separate `AUTH_SECRET` with `openssl rand -base64 32`.
4. Restart `pnpm dev` and sign in with GitHub.

Re-auth after scope changes (`security_events` for Dependabot, `read:org` for org membership repos, `user:email` for digest).

### Optional integrations

Optional load flags: `OSSX_LOAD_RESPONSE_DAYS` (default 7) and `OSSX_LOAD_BACKLOG` (default 50). The triage UI can override these locally.

Optional digest email: set `RESEND_API_KEY` and `RESEND_FROM`, then re-auth so the session includes `user:email`. Send is manual from triage (no silent mail).

Optional GitHub App: set `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` (PEM; `\n` ok), and `GITHUB_APP_SLUG`. Point the App setup URL at `/api/app/setup`. Install from `/setup`; the installation id is stored in a cookie (or set `GITHUB_APP_INSTALLATION_ID`). Set GITHUB_APP_ADMIN_ID to the numeric GitHub user ID allowed to manage installations. Only that user can use the installation token.

## Finding work

- Start with [`good first issue`](https://github.com/aprameyak/ossx/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).
- Broader help: [`help wanted`](https://github.com/aprameyak/ossx/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22).
- One open issue per pull request. Comment first if something is already assigned or has an open PR.

## Where things live

- App routes: `src/app/`
- UI bits: `src/components/`
- Scoring and helpers: `src/lib/`
- Dashboard and triage: `src/app/(platform)/`

## Pull requests

- One logical change, with tests when behavior changes.
- `pnpm check` must pass.
- Small commits. Imperative messages, e.g. `fix freshness decay edge`.
- No code comments that restate the code. No `Co-authored-by` trailers.
- Do not open GitHub issues or call Gemini from a PR unless that is the change under review — and never without an explicit confirm path.
