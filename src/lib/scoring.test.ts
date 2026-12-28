import assert from "node:assert/strict";
import {
  compareQueue,
  debtScore,
  freshnessScore,
  hasCritical,
  loadFlag,
  loadScore,
  queueRank,
  urgencyScore,
} from "./scoring";

assert.equal(freshnessScore(0), 100);
assert.equal(freshnessScore(14), 100);
assert.equal(freshnessScore(180), 0);
assert.equal(freshnessScore(200), 0);
assert.equal(freshnessScore(97), 50);
assert.equal(freshnessScore(Number.NaN), 100);

assert.equal(
  debtScore({
    vulns: [{ severity: "critical", count: 1 }],
    outdatedMajors: 0,
  }),
  35,
);
assert.ok(
  debtScore({
    vulns: [{ severity: "critical", count: 1 }],
    outdatedMajors: 0,
  }) <
    debtScore({
      vulns: [{ severity: "critical", count: 10 }],
      outdatedMajors: 0,
    }),
);
assert.equal(
  debtScore({
    vulns: [{ severity: "critical", count: 20 }],
    outdatedMajors: 50,
  }),
  100,
);
assert.equal(
  debtScore({
    vulns: [{ severity: "critical", count: 10 }],
    outdatedMajors: 0,
  }),
  debtScore({
    vulns: [{ severity: "critical", count: 11 }],
    outdatedMajors: 0,
  }),
);

assert.equal(
  loadFlag({ medianFirstResponseDays: 7, openBacklog: 50 }),
  "low",
);
assert.equal(
  loadFlag({ medianFirstResponseDays: 8, openBacklog: 10 }),
  "high",
);
assert.equal(
  loadFlag({ medianFirstResponseDays: 2, openBacklog: 51 }),
  "high",
);
assert.equal(
  loadFlag(
    { medianFirstResponseDays: 8, openBacklog: 10 },
    { responseDays: 14, backlog: 50 },
  ),
  "low",
);
assert.equal(
  loadFlag(
    { medianFirstResponseDays: 2, openBacklog: 40 },
    { responseDays: 7, backlog: 30 },
  ),
  "high",
);

const abandoned = loadScore({
  medianFirstResponseDays: 2,
  openBacklog: 3,
  activeContributors90d: 0,
});
const solo = loadScore({
  medianFirstResponseDays: 2,
  openBacklog: 3,
  activeContributors90d: 1,
});
assert.ok(abandoned > solo);

assert.equal(urgencyScore(100, 0, 100), 45);
assert.equal(urgencyScore(0, 100, 0), 55);
assert.equal(urgencyScore(0, 0, 100), 0);

assert.equal(hasCritical([{ severity: "critical", count: 1 }]), true);
assert.equal(hasCritical([{ severity: "high", count: 4 }]), false);

const oneCrit = {
  critical: true,
  urgency: urgencyScore(
    debtScore({
      vulns: [{ severity: "critical", count: 1 }],
      outdatedMajors: 0,
    }),
    loadScore({
      medianFirstResponseDays: 2,
      openBacklog: 4,
      activeContributors90d: 2,
    }),
    freshnessScore(3),
  ),
};
const noisy = {
  critical: false,
  urgency: urgencyScore(
    5,
    loadScore({
      medianFirstResponseDays: 10,
      openBacklog: 120,
      activeContributors90d: 2,
    }),
    freshnessScore(20),
  ),
};
const stale = {
  critical: false,
  urgency: urgencyScore(0, 10, freshnessScore(200)),
};

assert.ok(queueRank(oneCrit) > queueRank(noisy));
assert.ok(queueRank(oneCrit) > queueRank(stale));
assert.ok(compareQueue(oneCrit, noisy) < 0);

console.log("scoring ok");
