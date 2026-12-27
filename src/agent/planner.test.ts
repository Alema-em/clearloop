import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import {
  compactPlannerInput,
  deterministicPlan,
  LlmPlanner,
  plansAgree,
  validatePlannerOutput,
} from "./planner";

function hero() {
  const found = loadCases().find((item) => item.id === "DX-1042");
  assert.ok(found);
  return found;
}

test("the deterministic planner asks the clinic for the missing referral", () => {
  const plan = deterministicPlan(hero(), new Date("2026-04-06T09:00:00.000Z"));
  assert.equal(plan.action, "request_item");
  assert.equal(plan.args.party, "clinic");
  assert.equal(plan.args.item, "referral_letter");
});

test("the validator blocks a send, a deadline, and a missing evidence ref", () => {
  const state = compactPlannerInput(hero(), new Date("2026-04-06T09:00:00.000Z"), []);
  assert.equal(
    validatePlannerOutput(
      { action: "send", args: {}, reason: "send now", evidenceRefs: [state.evidenceIds[0]] },
      state,
    ).ok,
    false,
  );
  assert.equal(
    validatePlannerOutput(
      {
        action: "request_item",
        args: { party: "clinic", item: "referral_letter" },
        reason: "missing",
        evidenceRefs: [state.evidenceIds[0]],
        deadline: "15:40",
      },
      state,
    ).ok,
    false,
  );
  assert.equal(
    validatePlannerOutput(
      {
        action: "request_item",
        args: { party: "clinic", item: "referral_letter" },
        reason: "missing",
        evidenceRefs: ["not-in-the-case"],
      },
      state,
    ).ok,
    false,
  );
});

test("a valid model plan that matches the oracle agrees", () => {
  const now = new Date("2026-04-06T09:00:00.000Z");
  const oracle = deterministicPlan(hero(), now);
  const state = compactPlannerInput(hero(), now, []);
  const checked = validatePlannerOutput(oracle, state);
  assert.equal(checked.ok, true);
  if (!checked.ok) return;
  assert.equal(plansAgree(checked.plan, oracle), true);
});

test("the model planner is not called when no key is set", async () => {
  let called = 0;
  const planner = new LlmPlanner({
    env: {},
    fetchImpl: async () => {
      called += 1;
      throw new Error("should not be called");
    },
  });
  await assert.rejects(() => planner.plan(compactPlannerInput(hero(), new Date("2026-04-06T09:00:00.000Z"), [])));
  assert.equal(called, 0);
  assert.equal(planner.lastUse(), "rules-fallback");
});
