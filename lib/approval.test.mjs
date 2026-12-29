import test from "node:test";
import assert from "node:assert/strict";
import { ORIGINAL, preserves, RULES } from "./approval.js";

// Expected values come from running Counterseal's Go engine on the same rules.
test("the demo agrees with Counterseal's engine", () => {
  assert.deepEqual(
    RULES.map((rule) => [rule.text, preserves(ORIGINAL, rule)]),
    [
      ["refund.amount > 300", true],
      ["refund.amount >= 500", true],
      ["refund.amount > 500", false],
      ["refund.amount >= 700", false],
      ["500 <= refund.amount", false],
    ]
  );
});
