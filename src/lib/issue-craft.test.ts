import assert from "node:assert/strict";
import { filterLabels, titleTooSimilar } from "./issue-craft";

assert.deepEqual(filterLabels(["bug", "hack", "enhancement"]), [
  "bug",
  "enhancement",
]);
assert.equal(
  titleTooSimilar(["Fix lodash advisory"], "fix lodash advisory"),
  true,
);
assert.equal(titleTooSimilar(["Other issue"], "Bump requests"), false);

console.log("issue-craft ok");
