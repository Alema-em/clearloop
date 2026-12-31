import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import { checkCase } from "../domain/check";
import { checkCasePreview } from "../domain/preview";
import { nextOwner } from "../domain/owner";
import groundTruth from "../eval/groundTruth.json";
import {
  boardRange,
  clockLimitLabel,
  chipAgreesWithNumber,
  formatAsOf,
  formatClockStamp,
  formatDuration,
  formatHeroClock,
  formatHourMinute,
  formatOffset,
  hourTicks,
  visibleRulerTicks,
  heroExplanation,
  heroFocus,
  heroStatusChip,
  isKeyTimelineEvent,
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

test("the hero clock is sentence case with a mono time", () => {
  assert.equal(formatHeroClock("2026-04-06T16:00:00.000Z"), "Mon 6 Apr, 16:00");
});

test("the as-of line names the simulated clock", () => {
  assert.equal(formatAsOf("2026-04-06T11:00:00.000Z"), "As of Mon 6 Apr, 11:00 (simulated)");
});

test("durations are shown in words", () => {
  assert.equal(formatDuration(0).text, "less than a minute left");
  assert.equal(formatDuration(30_000).text, "less than a minute left");
  assert.equal(formatDuration(-20_000).text, "less than a minute over");
  assert.equal(formatDuration(45 * 60_000).text, "45 min left");
  assert.equal(formatDuration(-(45 * 60_000)).text, "45 min over");
  assert.equal(formatDuration((2 * 60 + 10) * 60_000).text, "2 h 10 min left");
  assert.equal(formatDuration(3 * 24 * 3_600_000 * -1).text, "3 days over");
  assert.equal(formatDuration(12 * 24 * 3_600_000).text, "12 days left");
  assert.equal(formatDuration(-(100 * 24 * 3_600_000)).text, "14 weeks over");
});

test("the hero status chip uses the three v3 words", () => {
  assert.deepEqual(heroStatusChip(finding({ outcome: "on_time", reason: "within the limit" })), {
    label: "On time",
    tone: "ok",
  });
  assert.deepEqual(
    heroStatusChip(finding({ outcome: "overdue_unverified", reason: "past the limit, but this rule is not yet verified against the directive" })),
    { label: "Past the window", tone: "late" },
  );
  assert.deepEqual(heroStatusChip(finding({ outcome: "cannot_verify", reason: "time missing", dueAt: null })), {
    label: "Cannot verify",
    tone: "unknown",
  });
});

test("the quiet timeline labels only the key events", () => {
  assert.equal(isKeyTimelineEvent("order_created"), true);
  assert.equal(isKeyTimelineEvent("preauth_submitted"), true);
  assert.equal(isKeyTimelineEvent("document_provided"), false);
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
  assert.equal(preview.value, "6 h over");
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
  assert.equal(overdue.value, "20 min over");
  assert.equal(overdue.detail, "6 h window, due at 15:40");

  const unknown = windowReadout("2026-04-06T16:00:00.000Z", [
    finding({
      outcome: "cannot_verify",
      reason: "Whether an information request pauses the insurer clock is unknown and an information request is still unanswered.",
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
  assert.ok(range.startMs <= Date.parse("2026-04-06T09:00:00.000Z"));
  assert.ok(range.endMs >= Date.parse("2026-04-06T10:00:00.000Z"));
  assert.ok(range.endMs - range.startMs >= 8 * 3_600_000);
});

test("a dataset case keeps the timeline on its own dates", () => {
  const range = boardRange(
    "2026-04-06T09:00:00.000Z",
    [{ id: "order", type: "order_created", actor: "clinic", at: "2026-03-01T08:00:00.000Z", evidenceRef: null, detailLabel: null }],
    [finding({ outcome: "pending", reason: "not yet due", dueAt: "2026-03-01T09:00:00.000Z", ruleId: "preauth_submission" })],
  );
  assert.ok(range.startMs <= Date.parse("2026-03-01T08:00:00.000Z"));
  assert.ok(range.endMs < Date.parse("2026-04-06T09:00:00.000Z"));
});

test("an escalation is the primary waiting action when a proposal is also waiting", () => {
  const primary = primaryProposedAction([
    { status: "proposed", kind: "propose_requirement_update", subject: "Requirements proposal" },
    { status: "proposed", kind: "escalate", subject: "Review requested" },
  ]);
  assert.equal(primary?.kind, "escalate");
});

test("long dataset boards thin ticks to whole days", () => {
  const range = { startMs: Date.UTC(2026, 0, 1, 8, 0, 0), endMs: Date.UTC(2026, 1, 15, 11, 0, 0) };
  const ticks = hourTicks(range, false);
  assert.ok(ticks.length < 50);
  assert.equal(ticks[1] - ticks[0], 24 * 3_600_000);
});

test("ruler labels that would touch are hidden", () => {
  const range = { startMs: Date.UTC(2026, 3, 6, 9, 0, 0), endMs: Date.UTC(2026, 3, 6, 17, 0, 0) };
  const ticks = hourTicks(range, false);
  const shown = visibleRulerTicks(ticks, range, 280);
  assert.ok(shown.length < ticks.length);
  for (let index = 1; index < shown.length; index += 1) {
    const span = range.endMs - range.startMs;
    const gap = ((shown[index] - shown[index - 1]) / span) * 280;
    assert.ok(gap >= 64);
  }
});

test("narrow boards thin hour ticks to every second hour", () => {
  const range = { startMs: Date.UTC(2026, 3, 6, 9, 0, 0), endMs: Date.UTC(2026, 3, 6, 17, 0, 0) };
  const wide = hourTicks(range, false).map((tick) => new Date(tick).getUTCHours());
  const narrow = hourTicks(range, true).map((tick) => new Date(tick).getUTCHours());
  assert.deepEqual(wide, [9, 10, 11, 12, 13, 14, 15, 16, 17]);
  assert.deepEqual(narrow, [9, 11, 13, 15, 17]);
});

test("the regulator headline counts past windows without calling unverified clocks a breach", () => {
  assert.equal(
    regulatorHeadline({ caseCount: 25, overdueUnverified: 10, lateVerified: 0, cannotVerify: 3 }),
    "10 of 25 cases are past a window. None is a confirmed breach.",
  );
});

function asDisplay(finding: {
  ruleId: string;
  outcome: DisplayFinding["outcome"];
  reason: string;
  ownerParty: string;
  dueAt: string | null;
}): DisplayFinding {
  return {
    ruleId: finding.ruleId,
    outcome: finding.outcome,
    reason: finding.reason,
    ownerParty: finding.ownerParty,
    unverified: true,
    dueAt: finding.dueAt,
  };
}

function partyNameFor(
  ownerParty: string,
  labels: { patientLabel: string; clinicLabel: string; insurerLabel: string },
): string {
  return ownerHeadline(ownerParty, labels).name;
}

test("across the 25 cases the hero party, window text and offset come from the same finding", () => {
  const cases = loadCases();
  assert.equal(cases.length, 25);
  for (const caseData of cases) {
    const key = groundTruth.cases.find((item) => item.id === caseData.id);
    assert.ok(key, caseData.id);
    const now = new Date(key.asOf);
    const findings = checkCase(caseData, now).map(asDisplay);
    const owner = nextOwner(caseData, now);
    const focus = heroFocus({
      ownerParty: owner.party,
      findings,
      labels: caseData,
      now: key.asOf,
      events: caseData.events,
    });
    assert.ok(focus.finding, caseData.id);
    assert.equal(focus.headline.name, partyNameFor(focus.finding.ownerParty, caseData), caseData.id);
    if (focus.finding.dueAt && focus.finding.outcome !== "cannot_verify") {
      assert.match(focus.window.detail, new RegExp(clockLimitLabel(focus.finding.ruleId).replace(" ", "\\s")));
      assert.match(focus.window.detail, new RegExp(`due at ${formatHourMinute(focus.finding.dueAt)}`));
      const due = Date.parse(focus.finding.dueAt);
      const delta = now.getTime() - due;
      const chip = heroStatusChip(focus.finding);
      assert.equal(chipAgreesWithNumber(chip.label, focus.window.value), true, caseData.id);
      if (focus.finding.outcome === "on_time") {
        assert.doesNotMatch(focus.window.value, /\bover\b/, caseData.id);
      } else if (delta > 0) {
        assert.equal(focus.window.value, formatDuration(-delta).text, caseData.id);
      } else {
        assert.equal(focus.window.value, formatDuration(-delta).text, caseData.id);
      }
    } else {
      assert.equal(focus.window.value, "Unknown", caseData.id);
    }
  }
});

test("the chip agrees with the number across all 25 cases", () => {
  const cases = loadCases();
  for (const caseData of cases) {
    const key = groundTruth.cases.find((item) => item.id === caseData.id);
    assert.ok(key, caseData.id);
    const now = new Date(key.asOf);
    const findings = checkCase(caseData, now).map(asDisplay);
    const owner = nextOwner(caseData, now);
    const focus = heroFocus({
      ownerParty: owner.party,
      findings,
      labels: caseData,
      now: key.asOf,
      events: caseData.events,
    });
    const chip = heroStatusChip(focus.finding);
    assert.equal(chipAgreesWithNumber(chip.label, focus.window.value), true, `${caseData.id} ${chip.label} ${focus.window.value}`);
  }
});

test("preview mode on a late submission names the clinic and its own one-hour window", () => {
  const order = "2026-04-06T09:00:00.000Z";
  const submitted = "2026-04-06T12:00:00.000Z";
  const now = "2026-04-06T16:00:00.000Z";
  const caseData = {
    id: "PL-3001",
    patientLabel: "Patient Late",
    clinicLabel: "Palm Clinic (fictional)",
    insurerLabel: "Northgate Health (fictional)",
    service: { code: "MRI", name: "MRI" },
    serviceCategory: "elective_outpatient" as const,
    events: [
      {
        id: "pl-order",
        caseId: "PL-3001",
        type: "order_created" as const,
        actor: "clinic" as const,
        at: order,
        source: "sim-script",
        evidenceRef: "sim:pl-order",
        provenance: "synthetic" as const,
      },
      {
        id: "pl-preauth",
        caseId: "PL-3001",
        type: "preauth_submitted" as const,
        actor: "clinic" as const,
        at: submitted,
        source: "sim-script",
        evidenceRef: "sim:pl-preauth",
        provenance: "synthetic" as const,
      },
    ],
  };
  const findings = checkCasePreview(caseData, new Date(now)).map(asDisplay);
  const owner = nextOwner(caseData, new Date(now));
  assert.equal(owner.party, "insurer");
  const focus = heroFocus({
    ownerParty: owner.party,
    findings,
    labels: caseData,
    now,
    events: caseData.events,
  });
  assert.equal(focus.finding?.ruleId, "preauth_submission");
  assert.equal(focus.finding?.ownerParty, "clinic");
  assert.equal(focus.headline.name, "Palm Clinic");
  assert.equal(focus.window.value, "6 h over");
  assert.match(focus.window.detail, /1 h window/);
  assert.match(focus.window.detail, /due at 10:00/);
  assert.doesNotMatch(focus.headline.name, /Northgate/);
});
