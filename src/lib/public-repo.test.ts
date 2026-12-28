import assert from "node:assert/strict";
import { isSafeRepoPath } from "./public-repo";

assert.equal(isSafeRepoPath("aprameyak", "oss-x"), true);
assert.equal(isSafeRepoPath("../etc", "passwd"), false);
assert.equal(isSafeRepoPath("a/b", "c"), false);
assert.equal(isSafeRepoPath("ok", "also.ok-1"), true);

console.log("public-repo ok");
