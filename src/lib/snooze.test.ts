import assert from "node:assert/strict";
import {
  clearSnooze,
  isSnoozed,
  pruneSnoozes,
  snoozeForDays,
} from "./snooze";

const now = Date.parse("2026-12-02T12:00:00.000Z");

let map = snoozeForDays({}, "r1", 7, now);
assert.equal(isSnoozed(map, "r1", now), true);
assert.equal(isSnoozed(map, "r1", now + 8 * 864e5), false);

map = pruneSnoozes(
  { r1: new Date(now - 1000).toISOString(), r2: new Date(now + 864e5).toISOString() },
  now,
);
assert.equal(Object.keys(map).join(","), "r2");

map = clearSnooze({ r1: new Date(now + 864e5).toISOString() }, "r1");
assert.equal(isSnoozed(map, "r1", now), false);

console.log("snooze ok");
