import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { createTurn, degrees, project, START, TILT } from "./car.js";

const asset = (name) => new URL(`../public/car/${name}`, import.meta.url);

test("the whole car stays inside its frame from every angle", () => {
  for (const aspect of [860 / 470, 1.2, 2.4])
    for (let yaw = 0; yaw < 6.3; yaw += 0.05)
      for (const [x, y] of project(yaw, aspect))
        assert.ok(Math.abs(x) <= 0.97 && Math.abs(y) <= 0.97, `${x},${y} at ${yaw}, ${aspect}`);
});

test("the car fills its frame side on, and the camera is above the ground", () => {
  const across = project(0, 860 / 470).map(([x]) => x);
  assert.ok(Math.max(...across) - Math.min(...across) > 1.7);
  assert.ok(TILT > 0);
});

test("a drag turns the car with the pointer", () => {
  const turn = createTurn(0);
  turn.drag(50, 0);
  assert.equal(turn.yaw, 0, "nothing held yet");
  turn.grab(100, 0);
  turn.drag(150, 16);
  assert.ok(Math.abs(turn.yaw - 0.5) < 1e-9);
});

const settle = (turn) => {
  let steps = 0;
  while (turn.step(1 / 60)) assert.ok(++steps < 600, "it never stops");
  return steps;
};

test("a flick coasts to a stop, the same way", () => {
  const turn = createTurn(0);
  turn.grab(0, 0);
  for (let i = 1; i <= 5; i++) turn.drag(i * 10, i * 16);
  turn.release(85);
  const let_go = turn.yaw;
  assert.ok(settle(turn) > 20);
  assert.ok(turn.yaw > let_go + 0.2 && turn.yaw < let_go + 2.5);
});

test("it stays put after a pause, a cancelled touch or with reduced motion", () => {
  for (const release of [(t) => t.release(400), (t) => t.release(20, false)]) {
    const turn = createTurn(0);
    turn.grab(0, 0);
    turn.drag(60, 16);
    release(turn);
    assert.equal(settle(turn), 0);
    assert.ok(Math.abs(turn.yaw - 0.6) < 1e-9);
  }
});

test("key presses add up and land exactly", () => {
  const turn = createTurn(0);
  turn.nudge(0.25);
  turn.step(1 / 60);
  turn.nudge(0.25);
  settle(turn);
  assert.equal(turn.yaw, 0.5);
  turn.nudge(-0.5, false);
  assert.equal(turn.yaw, 0);
});

test("the slider reports whole degrees from 0 to 359", () => {
  assert.equal(degrees(START), 217);
  assert.equal(degrees(-0.001), 0);
  assert.equal(degrees(2 * Math.PI), 0);
});

test("the model is light, compressed and complete", () => {
  const glb = readFileSync(asset("car.glb"));
  assert.ok(glb.length < 2_000_000, `${glb.length} bytes`);
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  assert.ok(json.extensionsRequired.includes("EXT_meshopt_compression"));
  assert.deepEqual(
    json.nodes.map((node) => node.name).filter(Boolean).sort(),
    ["accent", "arms", "carbon", "exhaust", "lamp", "metal", "mirror", "paint", "rubber", "satin", "screen", "upholstery"]
  );
  assert.ok(json.images.every((image) => image.bufferView !== undefined), "nothing is fetched from elsewhere");
  for (const name of ["still.webp", "small.webp", "shadow.webp"]) assert.ok(statSync(asset(name)).size < 150_000, name);
});
