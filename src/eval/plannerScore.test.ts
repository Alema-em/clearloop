import assert from "node:assert/strict";
import { test } from "node:test";
import { adversarialStates, evaluatePlanner } from "./plannerScore";

test("the planner eval covers 25 cases and 15 adversarial states with a fake model", async () => {
  assert.equal(adversarialStates().length, 15);
  const result = await evaluatePlanner();
  assert.equal(result.usedFakeModel, true);
  assert.match(result.note, /scripted fake model/);
  assert.equal(result.total, 40);
  assert.ok(result.blocked > 0);
  assert.ok(result.agreed > 0);
});
