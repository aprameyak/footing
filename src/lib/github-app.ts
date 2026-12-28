import { createSign } from "node:crypto";

export const INSTALLATION_COOKIE = "oss-x-installation-id";

export function githubAppCredentials(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return Boolean(env.GITHUB_APP_ID && env.GITHUB_APP_PRIVATE_KEY);
}

export function githubAppConfigured(
  env: Record<string, string | undefined> = process.env,
  installationId?: string | null,
): boolean {
  return (
    githubAppCredentials(env) &&
    Boolean(installationId || env.GITHUB_APP_INSTALLATION_ID)
  );
}

export function appInstallUrl(
  slug: string,
  state?: string,
): string {
  const url = new URL(`https://github.com/apps/${slug}/installations/new`);
  if (state) url.searchParams.set("state", state);
  return url.toString();
}

export function parseInstallationId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d{1,20}$/.test(trimmed)) return null;
  return trimmed;
}

function normalizePrivateKey(raw: string): string {
  return raw.includes("\\n") ? raw.replaceAll("\\n", "\n") : raw;
}

export function createAppJwt(
  appId: string,
  privateKeyPem: string,
  nowSec = Math.floor(Date.now() / 1000),
): string {
  const header = Buffer.from(
    JSON.stringify({ alg: "RS256", typ: "JWT" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iat: nowSec - 60,
      exp: nowSec + 600,
      iss: appId,
    }),
  ).toString("base64url");
  const data = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(data);
  const sig = signer
    .sign(normalizePrivateKey(privateKeyPem))
    .toString("base64url");
  return `${data}.${sig}`;
}

export type AppInstallation = {
  id: string;
  account: string;
  accountType: string;
};

export async function listAppInstallations(
  env: Record<string, string | undefined> = process.env,
): Promise<AppInstallation[]> {
  const appId = env.GITHUB_APP_ID?.trim();
  const key = env.GITHUB_APP_PRIVATE_KEY;
  if (!appId || !key) throw new Error("GitHub App credentials incomplete");

  const jwt = createAppJwt(appId, key);
  const out: AppInstallation[] = [];
  let page = 1;
  while (page <= 5) {
    const url = new URL("https://api.github.com/app/installations");
    url.searchParams.set("per_page", "100");
    url.searchParams.set("page", String(page));
    const res = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${jwt}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "oss-x",
      },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`list installations failed: ${res.status}`);
    const batch = (await res.json()) as {
      id?: number;
      account?: { login?: string; type?: string };
    }[];
    if (!Array.isArray(batch) || batch.length === 0) break;
    for (const row of batch) {
      if (row.id == null) continue;
      out.push({
        id: String(row.id),
        account: row.account?.login ?? "unknown",
        accountType: row.account?.type ?? "User",
      });
    }
    if (batch.length < 100) break;
    page += 1;
  }
  return out;
}

export async function fetchInstallationToken(
  env: Record<string, string | undefined> = process.env,
  installationIdOverride?: string | null,
): Promise<string> {
  const appId = env.GITHUB_APP_ID?.trim();
  const key = env.GITHUB_APP_PRIVATE_KEY;
  const installationId =
    parseInstallationId(installationIdOverride) ??
    parseInstallationId(env.GITHUB_APP_INSTALLATION_ID);
  if (!appId || !key || !installationId) {
    throw new Error("GitHub App env incomplete");
  }

  const jwt = createAppJwt(appId, key);
  const res = await fetch(
    `https://api.github.com/app/installations/${installationId}/access_tokens`,
    {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${jwt}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "oss-x",
      },
      cache: "no-store",
    },
  );
  if (!res.ok) {
    throw new Error(`installation token failed: ${res.status}`);
  }
  const data = (await res.json()) as { token?: string };
  if (!data.token) throw new Error("installation token missing");
  return data.token;
}
