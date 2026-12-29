import test from "node:test";
import assert from "node:assert/strict";
import { createRope, movePins, NODES, step, thread } from "./rope.js";

const PINS = [
  { x: 0, y: 100, z: 36 },
  { x: 200, y: 40, z: 36 },
  { x: 600, y: 200, z: 36 },
  { x: 1000, y: 100, z: 36 },
];
const table = () => 0;
const settle = (rope, floor = table, limit = 900) => {
  let frames = 0;
  while (step(rope, floor) > 0.05 && frames < limit) frames++;
  return frames;
};

test("a taut cord stays up, reaches every pin and comes to rest", () => {
  const rope = createRope(PINS);
  assert.ok(settle(rope) < 900);
  assert.equal(rope.nodes.length, NODES);
  rope.pins.forEach((p) => {
    const n = rope.nodes[p.index];
    assert.ok(Math.hypot(n.x - p.x, n.y - p.y, n.z - p.z) < 2);
  });
  assert.ok(Math.min(...rope.nodes.map((n) => n.z)) > 20);
});

test("a cut cord falls to the table, rests, and never sinks through it", () => {
  const rope = createRope(PINS);
  settle(rope);
  thread(rope, PINS, 1);
  assert.ok(settle(rope) < 900);
  assert.ok(rope.nodes[rope.cut].z < 3 && rope.nodes[rope.cut - 1].z < 3);
  assert.ok(rope.nodes.every((n) => n.z >= 0 && Number.isFinite(n.x)));
});

test("re-tying pulls the cord back up and taut", () => {
  const rope = createRope(PINS);
  thread(rope, PINS, 1);
  settle(rope);
  thread(rope, PINS, -1);
  assert.ok(settle(rope) < 900);
  assert.ok(Math.min(...rope.nodes.map((n) => n.z)) > 20);
});

test("moving a pin drags the cord with it", () => {
  const rope = createRope(PINS);
  const moved = PINS.map((p, i) => (i === 1 ? { ...p, x: 320, z: 60 } : p));
  movePins(rope, moved);
  settle(rope);
  const n = rope.nodes[rope.pins[1].index];
  assert.ok(Math.hypot(n.x - 320, n.z - 60) < 2);
});
