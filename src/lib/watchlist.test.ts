import assert from "node:assert/strict";
import {
  filterWatched,
  parseWatchCookie,
  parseWatchlist,
  prioritizeRefs,
  toggleWatch,
  watchCookieValue,
} from "./watchlist";

assert.deepEqual(parseWatchlist(null), []);
assert.deepEqual(parseWatchlist('["a","b"]'), ["a", "b"]);
assert.deepEqual(toggleWatch(["a"], "b"), ["a", "b"]);
assert.deepEqual(toggleWatch(["a", "b"], "a"), ["b"]);
assert.deepEqual(
  filterWatched([{ id: "a" }, { id: "b" }], ["b"], true),
  [{ id: "b" }],
);
assert.deepEqual(
  prioritizeRefs([{ id: "a" }, { id: "b" }, { id: "c" }], ["c", "a"]).map(
    (r) => r.id,
  ),
  ["a", "c", "b"],
);
const cookie = watchCookieValue(["x", "y"]);
assert.deepEqual(parseWatchCookie(cookie), ["x", "y"]);

console.log("watchlist ok");
