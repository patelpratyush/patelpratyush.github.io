import test from "node:test";
import assert from "node:assert/strict";
import { checkHandoffs } from "./handoff.js";

const check = (...lists) =>
  checkHandoffs(lists.map((permissions, i) => ({ name: `agent${i}`, permissions })));

test("narrowing or keeping permissions is allowed", () => {
  assert.deepEqual(check(["a", "b", "c"], ["b", "c"], ["b", "c"]).map((h) => h.allowed), [true, true]);
});

test("adding a permission is refused and named", () => {
  const [first, second] = check(["a", "b"], ["b"], ["b", "a"]);
  assert.equal(first.allowed, true);
  assert.deepEqual([second.allowed, second.extra, second.passed], [false, ["a"], ["b"]]);
});

test("a refused handoff leaves nothing to pass on", () => {
  const [first, second] = check(["a"], ["a", "z"], ["a"]);
  assert.equal(first.allowed, false);
  assert.deepEqual([second.allowed, second.extra], [false, ["a"]]);
});
