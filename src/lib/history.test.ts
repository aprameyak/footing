import assert from "node:assert/strict";
import {
  buildSnapshot,
  parseHistory,
  recordSnapshot,
  repoHistory,
  urgencyDelta,
} from "./history";

const snapA = buildSnapshot(
  [
    {
      id: "r1",
      scores: {
        urgency: 40,
        critical: false,
        debt: 10,
        load: 20,
        freshness: 80,
      },
    },
  ],
  "2026-01-01T12:00:00.000Z",
);
const snapB = buildSnapshot(
  [
    {
      id: "r1",
      scores: {
        urgency: 55,
        critical: false,
        debt: 12,
        load: 22,
        freshness: 70,
      },
    },
  ],
  "2026-01-02T12:00:00.000Z",
);

let hist = recordSnapshot([], snapA);
hist = recordSnapshot(hist, snapB);
assert.equal(hist.length, 2);
assert.equal(urgencyDelta(hist, "r1"), 15);
assert.equal(urgencyDelta(hist, "missing"), null);

const sameDay = buildSnapshot(
  [
    {
      id: "r1",
      scores: {
        urgency: 60,
        critical: true,
        debt: 30,
        load: 10,
        freshness: 50,
      },
    },
  ],
  "2026-01-02T18:00:00.000Z",
);
hist = recordSnapshot(hist, sameDay);
assert.equal(hist.length, 2);
assert.equal(hist[1]?.repos[0]?.urgency, 60);

assert.deepEqual(
  repoHistory(hist, "r1").map((p) => p.urgency),
  [40, 60],
);

assert.deepEqual(parseHistory("nope"), []);
assert.equal(parseHistory(JSON.stringify(hist)).length, 2);

console.log("history ok");
