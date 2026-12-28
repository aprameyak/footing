import assert from "node:assert/strict";
import { dependabotToHits, dependabotToVulnCounts } from "./dependabot";
import { hitsToCounts, mergeVulnHits } from "./vuln-hits";

const counts = dependabotToVulnCounts([
  { state: "open", security_advisory: { severity: "critical" } },
  { state: "open", security_advisory: { severity: "high" } },
  { state: "dismissed", security_advisory: { severity: "critical" } },
]);
assert.deepEqual(counts, [
  { severity: "critical", count: 1 },
  { severity: "high", count: 1 },
]);

const hits = dependabotToHits([
  {
    state: "open",
    security_advisory: { ghsa_id: "GHSA-1111-2222-3333", severity: "high" },
  },
  {
    state: "open",
    security_advisory: { ghsa_id: "GHSA-aaaa-bbbb-cccc", severity: "low" },
  },
  { state: "dismissed", security_advisory: { ghsa_id: "GHSA-xxxx", severity: "critical" } },
]);
assert.deepEqual(
  hitsToCounts(
    mergeVulnHits(hits, [
      { id: "GHSA-1111-2222-3333", severity: "critical" },
    ]),
  ),
  [
    { severity: "critical", count: 1 },
    { severity: "low", count: 1 },
  ],
);

console.log("dependabot ok");
