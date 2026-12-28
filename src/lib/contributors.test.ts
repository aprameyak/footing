import assert from "node:assert/strict";
import { countUniqueAuthors } from "./contributors";

assert.equal(countUniqueAuthors([]), 0);
assert.equal(
  countUniqueAuthors([
    { author: { login: "Ada" } },
    { author: { login: "ada" } },
    { author: { login: "bob" } },
    { author: null, commit: { author: { name: "Eve" } } },
  ]),
  3,
);

console.log("contributors ok");
