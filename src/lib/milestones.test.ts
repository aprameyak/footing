import assert from "node:assert/strict";
import { milestones } from "./milestones";

const pr = (id: string, name: string) => ({
  html_url: id,
  title: name,
  labels: [{ name }],
  pull_request: { merged_at: "2026-12-20" },
});
const pulls = [
  pr("a", "bug"),
  pr("a", "bug"),
  pr("b", "docs"),
  pr("c", "spam"),
  pr("d", "duplicate"),
  { ...pr("e", "docs"), pull_request: { merged_at: null } },
];
const approved = new Set(["a", "b", "c", "d", "e", "f"]);
assert.deepEqual(
  milestones(pulls, approved).map((item) => item.links),
  [["a"], ["a"], ["b"], ["a", "b"], []],
);
assert.deepEqual(
  milestones([...pulls, pr("f", "tests")], approved, "review").map(
    (item) => item.links.length,
  ),
  [1, 1, 1, 3, 1],
);
assert(milestones([], approved).every((item) => !item.links.length));
