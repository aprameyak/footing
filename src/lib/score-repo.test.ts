import assert from "node:assert/strict";
import { compareQueue } from "./scoring";
import { scoreRepo } from "./score-repo";

const api = scoreRepo({
  daysSincePush: 4,
  vulns: [{ severity: "critical", count: 1 }],
  outdatedMajors: 0,
  medianFirstResponseDays: 3,
  openBacklog: 12,
  activeContributors90d: 2,
});
const cli = scoreRepo({
  daysSincePush: 20,
  vulns: [{ severity: "high", count: 1 }],
  outdatedMajors: 0,
  medianFirstResponseDays: 11,
  openBacklog: 55,
  activeContributors90d: 1,
});
const docs = scoreRepo({
  daysSincePush: 140,
  vulns: [],
  outdatedMajors: 2,
  medianFirstResponseDays: 2,
  openBacklog: 3,
  activeContributors90d: 1,
});
const web = scoreRepo({
  daysSincePush: 2,
  vulns: [],
  outdatedMajors: 0,
  medianFirstResponseDays: 1,
  openBacklog: 4,
  activeContributors90d: 3,
});

assert.equal(api.critical, true);
assert.equal(api.why, "1 critical advisory");
assert.equal(cli.critical, false);

const ranked = [api, cli, docs, web].sort(compareQueue);
assert.equal(ranked[0], api);
assert.ok(ranked[ranked.length - 1] === web || ranked[3] === web);

console.log("score-repo ok");
