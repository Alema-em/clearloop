import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceHours, approveAction, loadNamedScenario, stepCase } from "./session";

test("approve clicks and a 7 hour jump reach the escalation still unsent", async () => {
  let view = loadNamedScenario("hero");
  view = await stepCase(view.caseId);
  const subjects: string[] = [];

  for (let turn = 0; turn < 3; turn += 1) {
    const proposed = view.actions.find((action) => action.status === "proposed");
    assert.ok(proposed, `expected a proposal on pass ${turn + 1}`);
    subjects.push(proposed.subject);
    view = approveAction(proposed.id, "demo reviewer");
    assert.equal(view.actions.find((action) => action.id === proposed.id)?.status, "sent");
    view = await stepCase(view.caseId);
  }

  assert.match(subjects[0], /Referral letter/);
  assert.match(subjects[1], /Insurance card copy/);
  assert.match(subjects[2], /Submit pre-authorisation/);

  view = advanceHours(7);
  view = await stepCase(view.caseId);
  const followUp = view.actions.find((action) => action.status === "proposed");
  assert.ok(followUp);
  assert.equal(followUp.kind, "follow_up");
  assert.match(followUp.body, /radiologist/i);

  view = approveAction(followUp.id, "demo reviewer");
  view = await stepCase(view.caseId);
  const escalation = view.actions.find((action) => action.status === "proposed");
  assert.ok(escalation);
  assert.equal(escalation.kind, "escalate");
  assert.equal(escalation.toParty, "insurer");
  assert.match(escalation.body, /cannot confirm/i);
  assert.equal(
    view.actions.some((action) => action.kind === "escalate" && action.status === "sent"),
    false,
  );
});
