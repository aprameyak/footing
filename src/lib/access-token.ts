import { cookies } from "next/headers";
import {
  INSTALLATION_COOKIE,
  fetchInstallationToken,
  githubAppConfigured,
  parseInstallationId,
} from "./github-app";

export async function resolveAccessToken(
  session: { accessToken: string; canManageApp: boolean } | null,
): Promise<string | undefined> {
  if (!session?.canManageApp) return session?.accessToken;

  const jar = await cookies();
  const cookieId = parseInstallationId(jar.get(INSTALLATION_COOKIE)?.value);
  if (!githubAppConfigured(process.env, cookieId)) return session.accessToken;

  try {
    return await fetchInstallationToken(process.env, cookieId);
  } catch {
    return session.accessToken;
  }
}
