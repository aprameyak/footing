import assert from "node:assert/strict";
import { filterByOwner, uniqueOwners } from "./owners";
import { sampleFleet } from "./sample-fleet";

const repos = sampleFleet();
assert.deepEqual(uniqueOwners(repos), ["example"]);
assert.equal(filterByOwner(repos, null).length, repos.length);
assert.equal(filterByOwner(repos, "example").length, repos.length);
assert.equal(filterByOwner(repos, "nope").length, 0);

console.log("owners ok");
