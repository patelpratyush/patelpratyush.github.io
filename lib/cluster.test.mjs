import test from "node:test";
import assert from "node:assert/strict";
import { answering, nextLeader } from "./cluster.js";

// cut = [1–2, 1–3, 2–3]
test("a whole cluster answers", () => {
  assert.equal(nextLeader(1, [false, false, false]), 1);
  assert.deepEqual(answering(1, [false, false, false]), [1, 2, 3]);
});

test("losing a link between followers changes nothing", () => {
  assert.deepEqual(answering(nextLeader(1, [false, false, true]), [false, false, true]), [1, 2, 3]);
});

test("a follower that loses the leader stops, even if it reaches the other follower", () => {
  assert.equal(nextLeader(1, [false, true, false]), 1);
  assert.deepEqual(answering(1, [false, true, false]), [1, 2]);
});

test("a cut-off leader is replaced and stops answering", () => {
  const cut = [true, true, false];
  assert.equal(nextLeader(1, cut), 2);
  assert.deepEqual(answering(2, cut), [2, 3]);
});

test("with no links nobody answers, and one link brings a pair back", () => {
  assert.equal(nextLeader(2, [true, true, true]), null);
  assert.deepEqual(answering(null, [true, true, true]), []);
  assert.deepEqual(answering(nextLeader(null, [true, false, true]), [true, false, true]), [1, 3]);
});
