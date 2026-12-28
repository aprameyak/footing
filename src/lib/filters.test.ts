import assert from "node:assert/strict";
import { filterByLanguage, sortRepos, uniqueLanguages } from "./filters";
import { sampleFleet } from "./sample-fleet";

const repos = sampleFleet();
assert.ok(uniqueLanguages(repos).includes("TypeScript"));
assert.equal(filterByLanguage(repos, "Go").length, 1);
assert.equal(filterByLanguage(repos, null).length, repos.length);

const byDebt = sortRepos(repos, "debt");
assert.equal(byDebt[0]?.scores?.critical, true);

console.log("filters ok");
