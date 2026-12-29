import test from "node:test";
import assert from "node:assert/strict";
import { currentCheck, firstCheck } from "./ping-check.js";

test("without ping, the first check calls everything cut and the current one errors", () => {
  for (const cut of [true, false]) {
    assert.equal(firstCheck({ cut, installed: false }), "cut");
    assert.equal(currentCheck({ cut, installed: false }), "error");
  }
});

test("with ping installed both checks tell the truth", () => {
  for (const check of [firstCheck, currentCheck]) {
    assert.equal(check({ cut: true, installed: true }), "cut");
    assert.equal(check({ cut: false, installed: true }), "connected");
  }
});
