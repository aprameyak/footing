import assert from "node:assert/strict";
import { daysSince } from "./github";

assert.equal(daysSince(new Date().toISOString()), 0);
assert.ok(daysSince(new Date(Date.now() - 3 * 864e5).toISOString()) >= 2);
assert.equal(daysSince("not-a-date"), 0);

console.log("github ok");
