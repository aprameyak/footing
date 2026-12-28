import {
  parseCargoLock,
  parseComposerLock,
  parseGemfileLock,
  parseGoSum,
  parsePackageLock,
  parsePoetryLock,
  parsePnpmLock,
  parseRequirementsTxt,
  parseYarnLock,
  type LockedPackage,
} from "./lockfiles";

export async function collectPackagesFromFiles(
  read: (path: string) => Promise<string | null>,
): Promise<LockedPackage[]> {
  const npmLock =
    (await read("package-lock.json")) ?? (await read("npm-shrinkwrap.json"));
  const pnpm = npmLock ? null : await read("pnpm-lock.yaml");
  const yarn = npmLock || pnpm ? null : await read("yarn.lock");
  const req = await read("requirements.txt");
  const poetry = req ? null : await read("poetry.lock");
  const cargo = await read("Cargo.lock");
  const goSum = await read("go.sum");
  const gem = await read("Gemfile.lock");
  const composer = await read("composer.lock");

  return [
    ...(npmLock ? parsePackageLock(npmLock) : []),
    ...(pnpm ? parsePnpmLock(pnpm) : []),
    ...(yarn ? parseYarnLock(yarn) : []),
    ...(req ? parseRequirementsTxt(req) : []),
    ...(poetry ? parsePoetryLock(poetry) : []),
    ...(cargo ? parseCargoLock(cargo) : []),
    ...(goSum ? parseGoSum(goSum) : []),
    ...(gem ? parseGemfileLock(gem) : []),
    ...(composer ? parseComposerLock(composer) : []),
  ];
}
