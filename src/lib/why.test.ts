import assert from "node:assert/strict";
import { whyLine } from "./why";

assert.equal(
  whyLine({
    criticalCount: 1,
    topSeverity: "critical",
    medianFirstResponseDays: 1,
    openBacklog: 0,
    daysSincePush: 3,
    outdatedMajors: 0,
  }),
  "1 critical advisory",
);

assert.equal(
  whyLine({
    criticalCount: 2,
    topSeverity: "critical",
    medianFirstResponseDays: 1,
    openBacklog: 0,
    daysSincePush: 3,
    outdatedMajors: 0,
  }),
  "2 critical advisories",
);

assert.equal(
  whyLine({
    criticalCount: 0,
    topSeverity: "high",
    medianFirstResponseDays: 1,
    openBacklog: 0,
    daysSincePush: 3,
    outdatedMajors: 0,
  }),
  "high severity deps",
);

assert.equal(
  whyLine({
    criticalCount: 0,
    topSeverity: null,
    medianFirstResponseDays: 9,
    openBacklog: 0,
    daysSincePush: 3,
    outdatedMajors: 0,
  }),
  "first response ~9d",
);

assert.equal(
  whyLine({
    criticalCount: 0,
    topSeverity: null,
    medianFirstResponseDays: 2,
    openBacklog: 60,
    daysSincePush: 3,
    outdatedMajors: 0,
  }),
  "60 open issues/prs",
);

assert.equal(
  whyLine({
    criticalCount: 0,
    topSeverity: null,
    medianFirstResponseDays: 2,
    openBacklog: 1,
    daysSincePush: 120,
    outdatedMajors: 0,
  }),
  "no push in 120d",
);

assert.equal(
  whyLine({
    criticalCount: 0,
    topSeverity: null,
    medianFirstResponseDays: 2,
    openBacklog: 1,
    daysSincePush: 5,
    outdatedMajors: 2,
  }),
  "2 major bumps behind",
);

assert.equal(
  whyLine({
    criticalCount: 0,
    topSeverity: null,
    medianFirstResponseDays: 2,
    openBacklog: 1,
    daysSincePush: 5,
    outdatedMajors: 0,
  }),
  "quiet",
);

console.log("why ok");
