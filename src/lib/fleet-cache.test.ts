import assert from "node:assert/strict";
import { FLEET_CACHE_TTL_MS } from "./fleet-cache";

assert.equal(FLEET_CACHE_TTL_MS, 300_000);
console.log("fleet-cache ok");
