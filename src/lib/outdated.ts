import type { LockedPackage } from "./lockfiles";

export function majorOf(version: string): number | null {
  const cleaned = version.trim().replace(/^[vV=^~]+/, "");
  const m = cleaned.match(/^(\d+)/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

export function isMajorBehind(current: string, latest: string): boolean {
  const a = majorOf(current);
  const b = majorOf(latest);
  if (a == null || b == null) return false;
  return b > a;
}

export function uniqueByEcosystem(
  packages: LockedPackage[],
  ecosystem: LockedPackage["ecosystem"],
  limit = 40,
): LockedPackage[] {
  const out: LockedPackage[] = [];
  const seen = new Set<string>();
  for (const pkg of packages) {
    if (pkg.ecosystem !== ecosystem) continue;
    const key = pkg.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(pkg);
    if (out.length >= limit) break;
  }
  return out;
}

export function uniqueNpmPackages(
  packages: LockedPackage[],
  limit = 40,
): LockedPackage[] {
  return uniqueByEcosystem(packages, "npm", limit);
}

export async function fetchNpmLatest(name: string): Promise<string | null> {
  const encoded = encodeURIComponent(name).replace(/^%40/, "@");
  const res = await fetch(`https://registry.npmjs.org/${encoded}/latest`, {
    headers: { Accept: "application/json", "User-Agent": "oss-x" },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { version?: string };
  return data.version ?? null;
}

export async function fetchPypiLatest(name: string): Promise<string | null> {
  const res = await fetch(
    `https://pypi.org/pypi/${encodeURIComponent(name)}/json`,
    {
      headers: { Accept: "application/json", "User-Agent": "oss-x" },
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { info?: { version?: string } };
  return data.info?.version ?? null;
}

export async function countNpmOutdatedMajors(
  packages: LockedPackage[],
): Promise<number> {
  const targets = uniqueNpmPackages(packages);
  let count = 0;
  for (const pkg of targets) {
    try {
      const latest = await fetchNpmLatest(pkg.name);
      if (latest && isMajorBehind(pkg.version, latest)) count += 1;
    } catch {
      continue;
    }
  }
  return count;
}

export async function countPypiOutdatedMajors(
  packages: LockedPackage[],
): Promise<number> {
  const targets = uniqueByEcosystem(packages, "PyPI");
  let count = 0;
  for (const pkg of targets) {
    try {
      const latest = await fetchPypiLatest(pkg.name);
      if (latest && isMajorBehind(pkg.version, latest)) count += 1;
    } catch {
      continue;
    }
  }
  return count;
}

export async function fetchCratesLatest(name: string): Promise<string | null> {
  const res = await fetch(
    `https://crates.io/api/v1/crates/${encodeURIComponent(name)}`,
    {
      headers: { Accept: "application/json", "User-Agent": "oss-x" },
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as {
    crate?: { default_version?: string; max_stable_version?: string };
  };
  return (
    data.crate?.max_stable_version ?? data.crate?.default_version ?? null
  );
}

export async function countCratesOutdatedMajors(
  packages: LockedPackage[],
): Promise<number> {
  const targets = uniqueByEcosystem(packages, "crates.io", 25);
  let count = 0;
  for (const pkg of targets) {
    try {
      const latest = await fetchCratesLatest(pkg.name);
      if (latest && isMajorBehind(pkg.version, latest)) count += 1;
    } catch {
      continue;
    }
  }
  return count;
}

export async function countOutdatedMajors(
  packages: LockedPackage[],
): Promise<number> {
  const [npm, pypi, crates] = await Promise.all([
    countNpmOutdatedMajors(packages),
    countPypiOutdatedMajors(packages),
    countCratesOutdatedMajors(packages),
  ]);
  return npm + pypi + crates;
}
