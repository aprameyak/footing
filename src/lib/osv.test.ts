import assert from "node:assert/strict";
import { aggregateSeverities, severityFromOsv } from "./osv";

assert.equal(
  severityFromOsv({ database_specific: { severity: "CRITICAL" } }),
  "critical",
);
assert.equal(
  severityFromOsv({
    severity: [{ type: "CVSS_V3", score: "9.8" }],
  }),
  "critical",
);
assert.equal(
  severityFromOsv({
    severity: [{ type: "CVSS_V3", score: "7.5" }],
  }),
  "high",
);

const agg = aggregateSeverities([
  { database_specific: { severity: "CRITICAL" } },
  { database_specific: { severity: "CRITICAL" } },
  { database_specific: { severity: "LOW" } },
]);
assert.deepEqual(agg, [
  { severity: "critical", count: 2 },
  { severity: "low", count: 1 },
]);

console.log("osv ok");
