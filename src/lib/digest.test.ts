import assert from "node:assert/strict";
import { formatDigestText, pickDigestRepos } from "./digest";
import { sampleFleet } from "./sample-fleet";

const lines = pickDigestRepos(sampleFleet(), 2);
assert.equal(lines.length, 2);
assert.ok(lines[0]?.fullName.includes("/"));

const text = formatDigestText(lines);
assert.ok(text.startsWith("OSSX digest"));
assert.ok(text.includes(lines[0]!.fullName));

assert.equal(
  formatDigestText([]),
  "OSSX digest\n\nNo repos in queue.",
);

console.log("digest ok");
