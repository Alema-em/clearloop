import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advanceHours,
  approveAction,
  editAction,
  loadNamedScenario,
  openFixtureCase,
  playInsurer,
  readRegulator,
  readState,
  rejectAction,
  resetDemo,
  startHero,
  stepCase,
  type SessionResult,
} from "./session";

async function step(view: SessionResult): Promise<SessionResult> {
  return stepCase(view.snapshot, view.caseId);
}

test("approve clicks and a 7 hour jump reach the escalation still unsent", async () => {
  let view = loadNamedScenario("hero");
  view = await step(view);
  const subjects: string[] = [];

  for (let turn = 0; turn < 3; turn += 1) {
    const proposed = view.actions.find((action) => action.status === "proposed");
    assert.ok(proposed, `expected a proposal on pass ${turn + 1}`);
    subjects.push(proposed.subject);
    view = approveAction(view.snapshot, proposed.id, "demo reviewer");
    assert.equal(view.actions.find((action) => action.id === proposed.id)?.status, "sent");
    view = await step(view);
  }

  assert.match(subjects[0], /Referral letter/);
  assert.match(subjects[1], /Insurance card copy/);
  assert.match(subjects[2], /Submit pre-authorisation/);

  view = advanceHours(view.snapshot, 6);
  view = await step(view);
  const followUp = view.actions.find((action) => action.status === "proposed");
  assert.ok(followUp);
  assert.equal(followUp.kind, "follow_up");
  assert.match(followUp.body, /radiologist/i);
  assert.equal(view.events.find((event) => event.type === "info_requested")?.at, "2026-04-06T14:40:00.000Z");

  view = approveAction(view.snapshot, followUp.id, "demo reviewer");
  view = advanceHours(view.snapshot, 1);
  view = await step(view);
  assert.equal(
    view.events.find((event) => event.detailLabel === "Attending radiologist's clinical summary")?.at,
    "2026-04-06T15:10:00.000Z",
  );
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

test("a typed insurer reply becomes an event and an unreadable reply changes nothing", async () => {
  let view = loadNamedScenario("hero");
  view = await step(view);
  const before = view.events.map((event) => event.id);
  await assert.rejects(() => playInsurer(view.snapshot, "The purple calendar sang at noon."), /could not understand/);
  const unchanged = readState(view.snapshot);
  assert.deepEqual(
    unchanged.events.map((event) => event.id),
    before,
  );
  view = await playInsurer(view.snapshot, "Please send the attending radiologist's clinical summary.");
  const read = view.events.find((event) => event.type === "info_requested");
  assert.ok(read);
  assert.equal(read.source, "message-reader");
  assert.match(read.evidenceRef ?? "", /clinical summary/);
  view = await playInsurer(view.snapshot, "Your pre-authorisation is approved.");
  assert.equal(view.events.some((event) => event.type === "decision_approved"), true);
});

test("preview findings can show the late path while shipped findings stay unverified", async () => {
  let view = loadNamedScenario("provider-late");
  view = advanceHours(view.snapshot, 3);
  view = await step(view);
  assert.equal(view.findings.some((finding) => finding.outcome === "late_verified"), false);
  assert.equal(view.findings.some((finding) => finding.outcome === "overdue_unverified"), true);
  assert.equal(view.previewFindings.some((finding) => finding.outcome === "late_verified"), true);
  const late = view.previewFindings.find((finding) => finding.outcome === "late_verified");
  assert.match(late?.reason ?? "", /Preview only/);
  assert.equal(late?.unverified, true);
  assert.equal(view.findings.every((finding) => finding.evidenceLevel.length > 0), true);
});

test("a dataset case opens at the current simulated time and the regulator list stays at 25", () => {
  const started = loadNamedScenario("hero");
  const advanced = advanceHours(started.snapshot, 3);
  const opened = openFixtureCase(advanced.snapshot, "ON-1001");
  assert.equal(opened.caseId, "ON-1001");
  assert.equal(opened.scenario, "fixture");
  assert.equal(opened.now, advanced.now);
  const summary = readRegulator(opened.snapshot);
  assert.equal(summary.caseCount, 25);
  assert.equal(summary.now, advanced.now);
  assert.equal(summary.outcomeCounts.late_verified, 0);
  assert.equal(summary.rows.find((row) => row.caseId === "DX-1042")?.worstOutcome, "overdue_unverified");
  assert.throws(() => openFixtureCase(opened.snapshot, "NO-SUCH"), /unknown case/);
});

test("two sessions stay independent", async () => {
  let left = startHero();
  let right = startHero();
  left = await step(left);
  const proposed = left.actions.find((action) => action.status === "proposed");
  assert.ok(proposed);
  left = approveAction(left.snapshot, proposed.id, "demo reviewer");
  left = advanceHours(left.snapshot, 2);
  assert.equal(left.now, "2026-04-06T11:00:00.000Z");
  assert.equal(left.actions.some((action) => action.status === "sent"), true);
  assert.equal(right.now, "2026-04-06T09:00:00.000Z");
  assert.equal(right.actions.length, 0);
  right = await step(right);
  assert.equal(right.actions.some((action) => action.status === "proposed"), true);
  assert.equal(left.actions.some((action) => action.status === "sent"), true);
  assert.notEqual(left.now, right.now);
});

test("approvals and the audit log stay complete after a snapshot restore", async () => {
  let view = startHero();
  view = await step(view);
  const proposed = view.actions.find((action) => action.status === "proposed");
  assert.ok(proposed);
  view = approveAction(view.snapshot, proposed.id, "demo reviewer");
  const restored = readState(JSON.parse(JSON.stringify(view.snapshot)));
  assert.equal(restored.actions.find((action) => action.id === proposed.id)?.status, "sent");
  assert.equal(restored.audit.some((entry) => entry.step === "approve"), true);
  assert.equal(restored.audit.some((entry) => entry.step === "sent"), true);
  assert.equal(restored.snapshot.world.sent.length, 1);
  const rejectedStart = await step(startHero());
  const waiting = rejectedStart.actions.find((action) => action.status === "proposed");
  assert.ok(waiting);
  const rejected = rejectAction(rejectedStart.snapshot, waiting.id, "demo reviewer", "not this draft");
  const rejectedRestored = readState(rejected.snapshot);
  assert.equal(rejectedRestored.actions.find((action) => action.id === waiting.id)?.status, "rejected");
  assert.equal(rejectedRestored.audit.some((entry) => entry.step === "reject"), true);
});

test("approve, edit and reject work through the snapshot state flow", async () => {
  let view = await step(startHero());
  const first = view.actions.find((action) => action.status === "proposed");
  assert.ok(first);
  const edited = "Please send the Referral letter for case DX-1042. Edited in the snapshot flow.";
  view = editAction(view.snapshot, first.id, edited);
  assert.equal(view.actions.find((action) => action.id === first.id)?.body, edited);
  assert.equal(view.audit.some((entry) => entry.step === "edit"), true);
  view = approveAction(view.snapshot, first.id, "demo reviewer", edited);
  assert.equal(view.actions.find((action) => action.id === first.id)?.status, "sent");
  assert.equal(view.audit.some((entry) => entry.step === "approve"), true);
  assert.equal(view.audit.some((entry) => entry.step === "sent"), true);
  assert.equal(view.snapshot.world.sent.length, 1);
  assert.equal(view.actions.find((action) => action.id === first.id)?.sentAt !== null, true);
  view = await step(view);
  const second = view.actions.find((action) => action.status === "proposed");
  assert.ok(second);
  view = rejectAction(view.snapshot, second.id, "demo reviewer", "not this draft");
  assert.equal(view.actions.find((action) => action.id === second.id)?.status, "rejected");
  assert.equal(view.audit.some((entry) => entry.step === "reject"), true);
  assert.equal(view.snapshot.world.sent.length, 1);
});

test("demo reset returns a fresh hero snapshot", () => {
  const moved = advanceHours(startHero().snapshot, 4);
  const reset = resetDemo();
  assert.equal(reset.caseId, "DX-1042");
  assert.equal(reset.now, "2026-04-06T09:00:00.000Z");
  assert.equal(moved.now, "2026-04-06T13:00:00.000Z");
  assert.equal(readState(moved.snapshot).now, "2026-04-06T13:00:00.000Z");
});
