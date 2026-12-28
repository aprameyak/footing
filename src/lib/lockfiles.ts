export type LockedPackage = {
  name: string;
  version: string;
  ecosystem: "npm" | "PyPI" | "crates.io" | "Go" | "RubyGems" | "Packagist";
};

type NpmLock = {
  packages?: Record<string, { version?: string }>;
  dependencies?: Record<string, { version?: string }>;
};

export function parsePackageLock(text: string): LockedPackage[] {
  let data: NpmLock;
  try {
    data = JSON.parse(text) as NpmLock;
  } catch {
    return [];
  }

  const out: LockedPackage[] = [];
  const seen = new Set<string>();

  if (data.packages) {
    for (const [key, meta] of Object.entries(data.packages)) {
      if (!key || key === "") continue;
      const name = key.startsWith("node_modules/")
        ? key.slice("node_modules/".length)
        : key;
      if (!name || name.includes("node_modules/")) continue;
      const version = meta.version;
      if (!version) continue;
      const id = `npm:${name}@${version}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ name, version, ecosystem: "npm" });
    }
  } else if (data.dependencies) {
    for (const [name, meta] of Object.entries(data.dependencies)) {
      const version = meta.version?.replace(/^[^0-9]*/, "");
      if (!version) continue;
      const id = `npm:${name}@${version}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ name, version, ecosystem: "npm" });
    }
  }

  return out;
}

export function parseRequirementsTxt(text: string): LockedPackage[] {
  const out: LockedPackage[] = [];
  const seen = new Set<string>();

  for (const lineRaw of text.split(/\r?\n/)) {
    const line = lineRaw.trim();
    if (!line || line.startsWith("#") || line.startsWith("-")) continue;
    const match = line.match(
      /^([A-Za-z0-9_.-]+)\s*==\s*([0-9][A-Za-z0-9._+-]*)/,
    );
    if (!match) continue;
    const name = match[1];
    const version = match[2];
    const id = `PyPI:${name}@${version}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ name, version, ecosystem: "PyPI" });
  }

  return out;
}

export function parseCargoLock(text: string): LockedPackage[] {
  const out: LockedPackage[] = [];
  const seen = new Set<string>();
  let name: string | null = null;
  let version: string | null = null;

  function flush() {
    if (!name || !version) {
      name = null;
      version = null;
      return;
    }
    const id = `crates.io:${name}@${version}`;
    if (!seen.has(id)) {
      seen.add(id);
      out.push({ name, version, ecosystem: "crates.io" });
    }
    name = null;
    version = null;
  }

  for (const lineRaw of text.split(/\r?\n/)) {
    const line = lineRaw.trim();
    if (line === "[[package]]") {
      flush();
      continue;
    }
    const nm = line.match(/^name\s*=\s*"([^"]+)"$/);
    if (nm) {
      name = nm[1];
      continue;
    }
    const ver = line.match(/^version\s*=\s*"([^"]+)"$/);
    if (ver) {
      version = ver[1];
    }
  }
  flush();
  return out;
}

export function parseGoSum(text: string): LockedPackage[] {
  const out: LockedPackage[] = [];
  const seen = new Set<string>();

  for (const lineRaw of text.split(/\r?\n/)) {
    const line = lineRaw.trim();
    if (!line) continue;
    const parts = line.split(/\s+/);
    if (parts.length < 2) continue;
    const name = parts[0];
    const version = parts[1];
    if (version.endsWith("/go.mod")) continue;
    if (!name || !version) continue;
    const id = `Go:${name}@${version}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ name, version, ecosystem: "Go" });
  }

  return out;
}

export function parseGemfileLock(text: string): LockedPackage[] {
  const out: LockedPackage[] = [];
  const seen = new Set<string>();
  let inSpecs = false;

  for (const lineRaw of text.split(/\r?\n/)) {
    const line = lineRaw.replace(/\t/g, "    ");
    if (/^GEM\s*$/.test(line.trim())) {
      inSpecs = false;
      continue;
    }
    if (/^PLATFORMS\s*$|^DEPENDENCIES\s*$|^BUNDLED WITH\s*$|^GIT\s*$|^PATH\s*$/.test(
      line.trim(),
    )) {
      inSpecs = false;
      continue;
    }
    if (inSpecs === false && /^\s{2}specs:\s*$/.test(line)) {
      inSpecs = true;
      continue;
    }
    if (!inSpecs) continue;
    if (/^\s{4}([A-Za-z0-9_.+-]+)\s+\(([^)]+)\)\s*$/.test(line)) {
      const m = line.match(/^\s{4}([A-Za-z0-9_.+-]+)\s+\(([^)]+)\)\s*$/);
      if (!m) continue;
      const name = m[1];
      const version = m[2];
      const id = `RubyGems:${name}@${version}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ name, version, ecosystem: "RubyGems" });
    }
  }

  return out;
}

export function parseYarnLock(text: string): LockedPackage[] {
  const out: LockedPackage[] = [];
  const seen = new Set<string>();
  let pendingNames: string[] = [];

  for (const lineRaw of text.split(/\r?\n/)) {
    const line = lineRaw.replace(/\t/g, "  ");
    if (!line || line.startsWith("#")) continue;

    if (!/^\s/.test(line) && line.endsWith(":")) {
      pendingNames = line
        .slice(0, -1)
        .split(",")
        .map((part) => part.trim().replace(/^"|"$/g, ""))
        .map((part) => {
          const at = part.lastIndexOf("@");
          if (at <= 0) return part;
          return part.slice(0, at);
        })
        .filter(Boolean);
      continue;
    }

    const ver = line.match(/^\s{2}version\s+"([^"]+)"\s*$/);
    if (!ver || pendingNames.length === 0) continue;
    const version = ver[1];
    for (const name of pendingNames) {
      const id = `npm:${name}@${version}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ name, version, ecosystem: "npm" });
    }
    pendingNames = [];
  }

  return out;
}

export function parsePnpmLock(text: string): LockedPackage[] {
  const out: LockedPackage[] = [];
  const seen = new Set<string>();
  let inPackages = false;

  for (const lineRaw of text.split(/\r?\n/)) {
    const line = lineRaw.replace(/\t/g, "  ");
    if (/^packages:\s*$/.test(line)) {
      inPackages = true;
      continue;
    }
    if (inPackages && /^[A-Za-z]/.test(line)) {
      inPackages = false;
    }
    if (!inPackages) continue;
    const m = line.match(
      /^\s{2}['"]?\/?((?:@[^@'"\s/]+\/)?[^@'"\s/]+)@([^(:'"\s]+)['"]?:/,
    );
    if (!m) continue;
    const name = m[1];
    const version = m[2];
    if (!name || !version) continue;
    const id = `npm:${name}@${version}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ name, version, ecosystem: "npm" });
  }

  return out;
}

export function parsePoetryLock(text: string): LockedPackage[] {
  const out: LockedPackage[] = [];
  const seen = new Set<string>();
  let name: string | null = null;
  let version: string | null = null;

  function flush() {
    if (!name || !version) {
      name = null;
      version = null;
      return;
    }
    const id = `PyPI:${name}@${version}`;
    if (!seen.has(id)) {
      seen.add(id);
      out.push({ name, version, ecosystem: "PyPI" });
    }
    name = null;
    version = null;
  }

  for (const lineRaw of text.split(/\r?\n/)) {
    const line = lineRaw.trim();
    if (line === "[[package]]") {
      flush();
      continue;
    }
    const nm = line.match(/^name\s*=\s*"([^"]+)"$/);
    if (nm) {
      name = nm[1];
      continue;
    }
    const ver = line.match(/^version\s*=\s*"([^"]+)"$/);
    if (ver) {
      version = ver[1];
    }
  }
  flush();
  return out;
}

export function parseComposerLock(text: string): LockedPackage[] {
  let data: {
    packages?: { name?: string; version?: string }[];
    "packages-dev"?: { name?: string; version?: string }[];
  };
  try {
    data = JSON.parse(text) as typeof data;
  } catch {
    return [];
  }

  const out: LockedPackage[] = [];
  const seen = new Set<string>();
  for (const pkg of [...(data.packages ?? []), ...(data["packages-dev"] ?? [])]) {
    const name = pkg.name?.trim();
    let version = pkg.version?.trim();
    if (!name || !version) continue;
    version = version.replace(/^v/, "");
    const id = `Packagist:${name}@${version}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ name, version, ecosystem: "Packagist" });
  }
  return out;
}
