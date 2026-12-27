import assert from "node:assert/strict";
import { test } from "node:test";
import { checkExplanation, explainCase, templateExplanation, templateViews } from "./explain";

const FACTS = {
  caseId: "DX-1042",
  findings: [
    {
      ruleId: "insurer_response_elective_outpatient",
      outcome: "overdue_unverified",
      reason: "past the limit, but this rule is not yet verified against the directive",
      dueAt: "2026-04-06T15:40:00.000Z",
    },
  ],
};

test("template explanations are 3 or 4 sentences and keep finding times", () => {
  const views = templateViews(FACTS);
  for (const role of ["patient", "clinic", "insurer", "regulator"] as const) {
    assert.equal(checkExplanation(views[role], FACTS, role).ok, true, role);
  }
  assert.match(templateExplanation("patient", FACTS), /does not give medical advice/);
});

test("an explanation with a new time is rejected", () => {
  const text = "Case DX-1042 is open. The due time is 18:00. The finding is overdue. Please wait.";
  assert.equal(checkExplanation(text, FACTS, "clinic").ok, false);
});

test("explainCase uses the template when no key is set", async () => {
  const result = await explainCase(FACTS, { env: {} });
  assert.equal(result.use, "template");
  assert.equal(checkExplanation(result.views.patient, FACTS, "patient").ok, true);
});
