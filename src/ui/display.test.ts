import assert from "node:assert/strict";
import { test } from "node:test";
import {
  boardRange,
  formatClockStamp,
  formatOffset,
  heroExplanation,
  ownerHeadline,
  primaryProposedAction,
  regulatorHeadline,
  windowReadout,
  type DisplayFinding,
} from "./display";

const LABELS = {
  patientLabel: "Sara Demo",
  clinicLabel: "Palm Clinic (fictional)",
  insurerLabel: "Northgate Health (fictional)",
};

function finding(partial: Partial<DisplayFinding> & Pick<DisplayFinding, "outcome" | "reason">): DisplayFinding {
  return {
    ruleId: "insurer_response_elective_outpatient",
    ownerParty: "insurer",
    unverified: true,
    dueAt: "2026-04-06T15:40:00.000Z",
    ...partial,
  };
}

test("the clock stamp uses the simulated UTC time", () => {
  assert.equal(formatClockStamp("2026-04-06T16:00:00.000Z"), "MON 06 APR 16:00:00");
});

test("the hero headline names the party who owns the next action", () => {
  assert.deepEqual(ownerHeadline("insurer", LABELS), { kicker: "Waiting on", name: "Northgate Health" });
  assert.deepEqual(ownerHeadline("clinic", LABELS), { kicker: "Waiting on", name: "Palm Clinic" });
  assert.equal(ownerHeadline("unknown", LABELS).name, "Cannot be judged");
});

test("missing items are named from the readiness list", () => {
  const text = heroExplanation({
    ownerParty: "clinic",
    ownerReason: "the order is recorded and the pre-authorisation has not been submitted",
    findings: [finding({ outcome: "pending", reason: "not yet due", ruleId: "preauth_submission" })],
    labels: LABELS,
    missing: [{ label: "Insurance card copy", heldBy: "patient" }],
  });
  assert.match(text, /Insurance card copy held by the patient/);
});

test("an unverified overdue finding is not called a confirmed breach", () => {
  const text = heroExplanation({
    ownerParty: "insurer",
    ownerReason: "the pre-authorisation is submitted and the insurer has not decided",
    findings: [
      finding({
        outcome: "overdue_unverified",
        reason: "past the limit, but this rule is not yet verified against the directive",
      }),
    ],
    labels: LABELS,
  });
  assert.doesNotMatch(text, /Waiting on Northgate Health/);
  assert.match(text, /not yet verified/);
  assert.match(text, /does not call this a confirmed breach/);
  assert.doesNotMatch(text, /late verified/i);
});

test("a preview late finding names the preview-only reason", () => {
  const text = heroExplanation({
    ownerParty: "clinic",
    ownerReason: "the order is recorded and the pre-authorisation has not been submitted",
    findings: [
      finding({
        outcome: "late_verified",
        reason: "past the limit. Preview only: this rule is not verified.",
        ruleId: "preauth_submission",
        dueAt: "2026-04-06T10:00:00.000Z",
      }),
    ],
    labels: LABELS,
    now: "2026-04-06T16:00:00.000Z",
  });
  assert.match(text, /Preview only/);
  assert.match(text, /not verified/);
  assert.doesNotMatch(text, /confirmed breach/);
});

test("an unverified overdue explanation names the minutes past the due time", () => {
  const text = heroExplanation({
    ownerParty: "insurer",
    ownerReason: "the pre-authorisation is submitted and the insurer has not decided",
    findings: [
      finding({
        outcome: "overdue_unverified",
        reason: "past the limit, but this rule is not yet verified against the directive",
      }),
    ],
    labels: LABELS,
    now: "2026-04-06T16:00:00.000Z",
  });
  assert.match(text, /20 minutes past the 15:40 limit/);
  assert.match(text, /does not call this a confirmed breach/);
});

test("a preview late window is past the limit without calling the shipped rule verified", () => {
  const preview = windowReadout("2026-04-06T16:00:00.000Z", [
    finding({
      outcome: "late_verified",
      reason: "past the limit. Preview only: this rule is not verified.",
      ruleId: "preauth_submission",
      dueAt: "2026-04-06T10:00:00.000Z",
    }),
  ]);
  assert.equal(preview.label, "Past window");
  assert.equal(preview.value, "+6:00");
});

test("the window readout uses the checker due time and does not invent one", () => {
  const overdue = windowReadout(
    "2026-04-06T16:00:00.000Z",
    [
      finding({
        outcome: "overdue_unverified",
        reason: "past the limit, but this rule is not yet verified against the directive",
      }),
    ],
    "2026-04-06T09:40:00.000Z",
  );
  assert.equal(overdue.value, "+0:20");
  assert.equal(overdue.detail, "Window 6 h from 09:40, due 15:40");

  const unknown = windowReadout("2026-04-06T16:00:00.000Z", [
    finding({
      outcome: "cannot_verify",
      reason: "Whether an information request pauses the insurer clock is unknown, and an information request is still unanswered.",
      dueAt: null,
    }),
  ]);
  assert.equal(unknown.value, "Unknown");
  assert.equal(unknown.tone, "unknown");
});

test("offset formatting stays in hours and minutes", () => {
  assert.equal(formatOffset(20 * 60_000), "0:20");
  assert.equal(formatOffset(80 * 60_000), "1:20");
});

test("the board range covers the events, the due time and now", () => {
  const range = boardRange(
    "2026-04-06T09:00:00.000Z",
    [{ id: "order", type: "order_created", actor: "clinic", at: "2026-04-06T09:00:00.000Z", evidenceRef: null, detailLabel: null }],
    [finding({ outcome: "pending", reason: "not yet due", dueAt: "2026-04-06T10:00:00.000Z", ruleId: "preauth_submission" })],
  );
  assert.equal(range.startMs, Date.parse("2026-04-06T09:00:00.000Z"));
  assert.ok(range.endMs - range.startMs >= 8 * 3_600_000);
});

test("an escalation is the primary waiting action when a proposal is also waiting", () => {
  const primary = primaryProposedAction([
    { status: "proposed", kind: "propose_requirement_update", subject: "Requirements proposal" },
    { status: "proposed", kind: "escalate", subject: "Review requested" },
  ]);
  assert.equal(primary?.kind, "escalate");
});

test("the regulator headline counts past windows without calling unverified clocks a breach", () => {
  assert.equal(
    regulatorHeadline({ caseCount: 25, overdueUnverified: 10, lateVerified: 0, cannotVerify: 3 }),
    "10 of 25 cases are past a window. None is a confirmed breach.",
  );
});
