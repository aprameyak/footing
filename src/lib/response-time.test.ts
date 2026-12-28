import assert from "node:assert/strict";
import { medianNumber } from "./response-time";

assert.equal(medianNumber([]), 0);
assert.equal(medianNumber([3]), 3);
assert.equal(medianNumber([1, 5, 9]), 5);
assert.equal(medianNumber([1, 2, 3, 4]), 2.5);

console.log("response-time ok");
