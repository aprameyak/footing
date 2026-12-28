import assert from "node:assert/strict";
import { hitsToCounts, mergeVulnHits } from "./vuln-hits";

const merged = mergeVulnHits(
  [
    { id: "GHSA-aaaa-bbbb-cccc", severity: "high" },
    { id: "CVE-2024-1", severity: "moderate" },
  ],
  [
    { id: "ghsa-aaaa-bbbb-cccc", severity: "critical" },
    { id: "GHSA-zzzz-yyyy-xxxx", severity: "low" },
  ],
);

assert.deepEqual(
  merged.sort((a, b) => a.id.localeCompare(b.id)),
  [
    { id: "CVE-2024-1", severity: "moderate" },
    { id: "GHSA-AAAA-BBBB-CCCC", severity: "critical" },
    { id: "GHSA-ZZZZ-YYYY-XXXX", severity: "low" },
  ],
);

assert.deepEqual(hitsToCounts(merged), [
  { severity: "critical", count: 1 },
  { severity: "moderate", count: 1 },
  { severity: "low", count: 1 },
]);

console.log("vuln-hits ok");
