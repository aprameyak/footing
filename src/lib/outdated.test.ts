import assert from "node:assert/strict";
import {
  isMajorBehind,
  majorOf,
  uniqueByEcosystem,
  uniqueNpmPackages,
} from "./outdated";

assert.equal(majorOf("1.2.3"), 1);
assert.equal(majorOf("v2.0.0"), 2);
assert.equal(majorOf("^3.1.0"), 3);
assert.equal(majorOf("not-a-version"), null);

assert.equal(isMajorBehind("1.9.9", "2.0.0"), true);
assert.equal(isMajorBehind("2.0.0", "2.1.0"), false);
assert.equal(isMajorBehind("3.0.0", "2.9.9"), false);

assert.deepEqual(
  uniqueNpmPackages(
    [
      { name: "a", version: "1.0.0", ecosystem: "npm" },
      { name: "a", version: "1.1.0", ecosystem: "npm" },
      { name: "b", version: "1.0.0", ecosystem: "PyPI" },
      { name: "c", version: "1.0.0", ecosystem: "npm" },
    ],
    10,
  ).map((p) => p.name),
  ["a", "c"],
);

assert.deepEqual(
  uniqueByEcosystem(
    [
      { name: "Requests", version: "2.0.0", ecosystem: "PyPI" },
      { name: "requests", version: "2.1.0", ecosystem: "PyPI" },
      { name: "flask", version: "3.0.0", ecosystem: "PyPI" },
    ],
    "PyPI",
  ).map((p) => p.name),
  ["Requests", "flask"],
);

console.log("outdated ok");
