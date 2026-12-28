import assert from "node:assert/strict";
import { sampleFleet } from "./sample-fleet";

const repos = sampleFleet();
assert.ok(repos.length >= 4);
assert.equal(repos[0]?.scores?.critical, true);
assert.equal(repos[0]?.name, "api");
assert.ok((repos[0]?.scores?.urgency ?? 0) >= 0);

console.log("sample-fleet ok");
