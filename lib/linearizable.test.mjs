import test from "node:test";
import assert from "node:assert/strict";
import { effectTimes, explain, linearize } from "./linearizable.js";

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

const history = (moves = {}) =>
  [
    { id: "a1", client: "A", type: "set", value: 1, start: 4, end: 28 },
    { id: "b1", client: "B", type: "set", value: 2, start: 36, end: 60 },
    { id: "c1", client: "C", type: "get", value: 1, start: 46, end: 68 },
    { id: "a2", client: "A", type: "get", value: 2, start: 70, end: 92 },
  ].map((o) => (o.id in moves ? { ...o, start: moves[o.id], end: moves[o.id] + o.end - o.start } : o));

test("effect times keep the order and stay inside each operation", () => {
  const order = linearize(history());
  const times = effectTimes(order);
  order.forEach((o, i) => {
    assert.ok(times[o.id] >= o.start && times[o.id] <= o.end);
    if (i) assert.ok(times[o.id] >= times[order[i - 1].id]);
  });
});

test("the opening history is consistent", () => {
  assert.deepEqual(explain(history()).order.map((o) => o.id), ["a1", "c1", "b1", "a2"]);
});

test("a stale read names the read and the write that rules it out", () => {
  const { impossible, reasons } = explain(history({ c1: 72 }));
  assert.deepEqual(impossible.map((o) => o.id), ["c1"]);
  assert.equal(
    reasons[0],
    "Client C read 1, but client B had already finished writing 2 before that read began."
  );
});

test("a read before its write names the write", () => {
  const { impossible, reasons } = explain(history({ a2: 30, b1: 60, c1: 30 }));
  assert.deepEqual(impossible.map((o) => o.id), ["a2"]);
  assert.equal(reasons[0], "Client A read 2, but client B hadn’t started writing 2 yet.");
});

test("a read that goes back in time names the earlier read", () => {
  const { impossible, reasons } = explain([
    { id: "w1", client: "A", type: "set", value: 1, start: 0, end: 5 },
    { id: "w2", client: "B", type: "set", value: 2, start: 10, end: 90 },
    { id: "r2", client: "A", type: "get", value: 2, start: 20, end: 30 },
    { id: "r1", client: "C", type: "get", value: 1, start: 40, end: 50 },
  ]);
  assert.deepEqual(impossible.map((o) => o.id), ["r1"]);
  assert.equal(reasons[0], "Client C read 1, but client A had already read 2 before that read began.");
});

test("two impossible reads are both explained", () => {
  const both = explain([
    { id: "w1", client: "A", type: "set", value: 1, start: 50, end: 60 },
    { id: "r1", client: "B", type: "get", value: 1, start: 0, end: 10 },
    { id: "r2", client: "C", type: "get", value: 7, start: 0, end: 10 },
  ]);
  assert.equal(both.impossible.length, 2);
  assert.ok(both.reasons.includes("Client C read 7, but nobody ever wrote 7."));
});
