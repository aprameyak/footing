import assert from "node:assert/strict";
import {
  DEFAULT_LOAD_THRESHOLDS,
  loadThresholdsFromEnv,
  normalizeLoadThresholds,
  parseLoadThresholds,
} from "./thresholds";

assert.deepEqual(normalizeLoadThresholds({}), DEFAULT_LOAD_THRESHOLDS);
assert.deepEqual(
  normalizeLoadThresholds({ responseDays: 3.7, backlog: -1 }),
  { responseDays: 4, backlog: 50 },
);

assert.deepEqual(
  parseLoadThresholds(JSON.stringify({ responseDays: 10, backlog: 20 })),
  { responseDays: 10, backlog: 20 },
);
assert.deepEqual(parseLoadThresholds("nope"), DEFAULT_LOAD_THRESHOLDS);

assert.deepEqual(
  loadThresholdsFromEnv({
    OSSX_LOAD_RESPONSE_DAYS: "14",
    OSSX_LOAD_BACKLOG: "80",
  }),
  { responseDays: 14, backlog: 80 },
);

console.log("thresholds ok");
