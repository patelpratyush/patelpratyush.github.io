import test from "node:test";
import assert from "node:assert/strict";
import { drawCar } from "./car.js";

test("the car stays inside its frame from every angle", () => {
  for (let yaw = 0; yaw < 6.3; yaw += 0.1) {
    const { polygons } = drawCar(yaw);
    assert.ok(polygons.length > 50);
    for (const [points] of polygons)
      for (const point of points.split(" ")) {
        const [x, y] = point.split(",").map(Number);
        assert.ok(Math.abs(x) < 430 && y > -210 && y < 260, `${point} at ${yaw}`);
      }
  }
});
