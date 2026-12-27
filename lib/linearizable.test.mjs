import test from "node:test";
import assert from "node:assert/strict";
import { linearize } from "./linearizable.js";

const op = (id, type, value, start, end) => ({ id, type, value, start, end });
const ids = (ops) => linearize(ops)?.map((o) => o.id) ?? null;

test("a read overlapping a write may see the old value", () => {
  assert.deepEqual(
    ids([op("w1", "set", 1, 0, 10), op("w2", "set", 2, 20, 40), op("r", "get", 1, 30, 50)]),
    ["w1", "r", "w2"]
  );
});

test("a read after a finished write may not see the old value", () => {
  assert.equal(
    ids([op("w1", "set", 1, 0, 10), op("w2", "set", 2, 20, 40), op("r", "get", 1, 41, 50)]),
    null
  );
});

test("a read cannot see a write that has not started", () => {
  assert.equal(ids([op("r", "get", 1, 0, 5), op("w1", "set", 1, 10, 20)]), null);
});

test("reads cannot go back in time", () => {
  assert.equal(
    ids([
      op("w1", "set", 1, 0, 5),
      op("w2", "set", 2, 10, 60),
      op("r2", "get", 2, 20, 30),
      op("r1", "get", 1, 40, 50),
    ]),
    null
  );
});
