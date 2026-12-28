import assert from "node:assert/strict";
import { badgeStatus, renderBadgeSvg } from "./badge";

assert.deepEqual(badgeStatus({ critical: true, loadFlag: "low", urgency: 10 }), {
  label: "OSSX",
  message: "critical",
  color: "#b91c1c",
});
assert.equal(
  badgeStatus({ critical: false, loadFlag: "high", urgency: 40 }).message,
  "load",
);
assert.equal(
  badgeStatus({ critical: false, loadFlag: "low", urgency: 12 }).message,
  "quiet",
);
assert.equal(
  badgeStatus({ critical: false, loadFlag: "low", urgency: 72 }).message,
  "urgency 72",
);

const svg = renderBadgeSvg(
  badgeStatus({ critical: true, loadFlag: "low", urgency: 90 }),
);
assert.ok(svg.includes("critical"));
assert.ok(svg.includes("#b91c1c"));
assert.ok(!svg.includes("<script"));

console.log("badge ok");
