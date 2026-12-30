import assert from "node:assert/strict";
import { isSafeRepoPath } from "./public-repo";

assert.equal(isSafeRepoPath("aprameyak", "oss-x"), true);
assert.equal(isSafeRepoPath("../etc", "passwd"), false);
assert.equal(isSafeRepoPath("a/b", "c"), false);
assert.equal(isSafeRepoPath("ok", "also.ok-1"), true);

assert.equal(isSafeRepoPath("a-b", ".github"), true);
for (const owner of ["", "..", "a.b", "-org", "org-", "a--b", "a".repeat(40)]) {
  assert.equal(isSafeRepoPath(owner, "repo"), false);
}
for (const name of [".", "..", "a/b", "x?y", "a".repeat(101)]) {
  assert.equal(isSafeRepoPath("org", name), false);
}

console.log("public-repo ok");
