import assert from "node:assert/strict";
import { collectPackagesFromFiles } from "./collect-packages";

async function main() {
  const files: Record<string, string> = {
    "pnpm-lock.yaml": `
packages:
  left-pad@1.3.0:
    resolution: {integrity: sha512-x}
`,
    "poetry.lock": `
[[package]]
name = "django"
version = "4.2.0"
`,
    "composer.lock": JSON.stringify({
      packages: [{ name: "laravel/framework", version: "v10.0.0" }],
    }),
  };

  const pkgs = await collectPackagesFromFiles(
    async (path) => files[path] ?? null,
  );
  assert.ok(pkgs.some((p) => p.name === "left-pad"));
  assert.ok(pkgs.some((p) => p.name === "django" && p.ecosystem === "PyPI"));
  assert.ok(
    pkgs.some(
      (p) =>
        p.name === "laravel/framework" && p.ecosystem === "Packagist",
    ),
  );

  const preferNpm = await collectPackagesFromFiles(async (path) => {
    if (path === "package-lock.json") {
      return JSON.stringify({
        packages: {
          "": { version: "1.0.0" },
          "node_modules/only-npm": { version: "1.0.0" },
        },
      });
    }
    if (path === "pnpm-lock.yaml") {
      return `
packages:
  should-skip@9.9.9:
    resolution: {integrity: sha512-x}
`;
    }
    return null;
  });
  assert.ok(preferNpm.some((p) => p.name === "only-npm"));
  assert.ok(!preferNpm.some((p) => p.name === "should-skip"));

  console.log("collect-packages ok");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
