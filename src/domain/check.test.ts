import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCase } from "./check";
import { getRules } from "./rules";
import type { Case, Event, EventType, Finding, Party, ServiceCategory } from "./types";

const T0 = "2026-04-06T09:00:00.000Z";
const PLUS_1H = "2026-04-06T10:00:00.000Z";
const PLUS_1H_1MS = "2026-04-06T10:00:00.001Z";
const PLUS_6H = "2026-04-06T15:00:00.000Z";
const PLUS_6H_1MS = "2026-04-06T15:00:00.001Z";
const PLUS_24H = "2026-04-07T09:00:00.000Z";
const PLUS_24H_1MS = "2026-04-07T09:00:00.001Z";
const PAST_UNVERIFIED =
  "past the limit, but this rule is not yet verified against the directive";

function event(input: {
  id: string;
  type: EventType;
  at: string | null;
  actor?: Party;
  evidenceRef?: string | null;
  detail?: Event["detail"];
}): Event {
  return {
    id: input.id,
    caseId: "C-1",
    type: input.type,
    actor: input.actor ?? "clinic",
    at: input.at,
    source: "unit-test",
    evidenceRef: input.evidenceRef === undefined ? `ev:${input.id}` : input.evidenceRef,
    provenance: "synthetic",
    detail: input.detail,
  };
}

function makeCase(events: Event[], serviceCategory: ServiceCategory = "elective_outpatient"): Case {
  return {
    id: "C-1",
    patientLabel: "Patient A",
    clinicLabel: "Palm Clinic (fictional)",
    insurerLabel: "Northgate Health (fictional)",
    service: { code: "MRI", name: "MRI" },
    serviceCategory,
    events,
  };
}

function byRule(findings: Finding[], ruleId: string): Finding[] {
  return findings.filter((item) => item.ruleId === ruleId);
}

function one(findings: Finding[], ruleId: string): Finding {
  const matches = byRule(findings, ruleId);
  assert.equal(matches.length, 1, `${ruleId} findings: ${matches.map((item) => item.outcome).join(",")}`);
  return matches[0];
}

test("a pre-authorisation at exactly 1 hour is on time", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit", type: "preauth_submitted", at: PLUS_1H }),
    ]),
    new Date(PLUS_1H),
  );
  const preauth = one(findings, "preauth_submission");
  assert.equal(preauth.outcome, "on_time");
  assert.equal(preauth.dueAt, PLUS_1H);
  assert.equal(preauth.ownerParty, "clinic");
});

test("a pre-authorisation one millisecond past 1 hour is overdue unverified", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit", type: "preauth_submitted", at: PLUS_1H_1MS }),
    ]),
    new Date(PLUS_1H_1MS),
  );
  const preauth = one(findings, "preauth_submission");
  assert.equal(preauth.outcome, "overdue_unverified");
  assert.equal(preauth.reason, PAST_UNVERIFIED);
});

test("an open pre-authorisation clock is pending until the limit and overdue after it", () => {
  const base = makeCase([event({ id: "order", type: "order_created", at: T0 })]);
  const atLimit = one(checkCase(base, new Date(PLUS_1H)), "preauth_submission");
  assert.equal(atLimit.outcome, "pending");
  assert.equal(atLimit.dueAt, PLUS_1H);
  const past = one(checkCase(base, new Date(PLUS_1H_1MS)), "preauth_submission");
  assert.equal(past.outcome, "overdue_unverified");
  assert.equal(past.reason, PAST_UNVERIFIED);
});

test("elective outpatient insurer response at exactly 6 hours is on time", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit", type: "preauth_submitted", at: T0 }),
      event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
      event({ id: "decision", type: "decision_approved", at: PLUS_6H, actor: "insurer" }),
    ]),
    new Date(PLUS_6H),
  );
  assert.equal(one(findings, "insurer_response_elective_outpatient").outcome, "on_time");
});

test("elective outpatient insurer response one millisecond past 6 hours is overdue unverified", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit", type: "preauth_submitted", at: T0 }),
      event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
      event({ id: "decision", type: "decision_denied", at: PLUS_6H_1MS, actor: "insurer" }),
    ]),
    new Date(PLUS_6H_1MS),
  );
  const response = one(findings, "insurer_response_elective_outpatient");
  assert.equal(response.outcome, "overdue_unverified");
  assert.equal(response.ownerParty, "insurer");
});

test("elective inpatient insurer response at exactly 24 hours is on time", () => {
  const findings = checkCase(
    makeCase(
      [
        event({ id: "order", type: "order_created", at: T0 }),
        event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
        event({ id: "decision", type: "decision_approved", at: PLUS_24H, actor: "insurer" }),
      ],
      "elective_inpatient",
    ),
    new Date(PLUS_24H),
  );
  assert.equal(one(findings, "insurer_response_elective_inpatient").outcome, "on_time");
  assert.equal(byRule(findings, "insurer_response_elective_outpatient").length, 0);
});

test("elective inpatient insurer response one millisecond past 24 hours is overdue unverified", () => {
  const findings = checkCase(
    makeCase(
      [
        event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
        event({ id: "decision", type: "decision_approved", at: PLUS_24H_1MS, actor: "insurer" }),
      ],
      "elective_inpatient",
    ),
    new Date(PLUS_24H_1MS),
  );
  assert.equal(one(findings, "insurer_response_elective_inpatient").outcome, "overdue_unverified");
});

test("a missing end timestamp is cannot_verify and names the event", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit", type: "preauth_submitted", at: null }),
    ]),
    new Date(T0),
  );
  const preauth = one(findings, "preauth_submission");
  assert.equal(preauth.outcome, "cannot_verify");
  assert.match(preauth.reason, /missing timestamp for preauth_submitted \(submit\)/);
});

test("a missing start event is cannot_verify for the pre-authorisation clock", () => {
  const findings = checkCase(
    makeCase([event({ id: "submit", type: "preauth_submitted", at: T0 })]),
    new Date(T0),
  );
  const preauth = one(findings, "preauth_submission");
  assert.equal(preauth.outcome, "cannot_verify");
  assert.equal(preauth.reason, "missing order_created event");
});

test("a null start timestamp is cannot_verify and names the event", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: null }),
      event({ id: "submit", type: "preauth_submitted", at: PLUS_1H }),
    ]),
    new Date(PLUS_1H),
  );
  const preauth = one(findings, "preauth_submission");
  assert.equal(preauth.outcome, "cannot_verify");
  assert.match(preauth.reason, /missing timestamp for order_created \(order\)/);
});

test("an end event before the start is contradictory", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: PLUS_1H }),
      event({ id: "submit", type: "preauth_submitted", at: T0 }),
    ]),
    new Date(PLUS_1H),
  );
  const preauth = one(findings, "preauth_submission");
  assert.equal(preauth.outcome, "cannot_verify");
  assert.equal(preauth.reason, "events are contradictory");
});

test("an unanswered information request makes the insurer clock cannot_verify", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit", type: "preauth_submitted", at: T0 }),
      event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
      event({
        id: "info",
        type: "info_requested",
        at: PLUS_1H,
        actor: "insurer",
        detail: { itemId: "radiologist_clinical_summary", label: "Attending radiologist's clinical summary" },
      }),
      event({
        id: "earlier-doc",
        type: "document_provided",
        at: T0,
        detail: { itemId: "referral_letter" },
      }),
    ]),
    new Date(PLUS_24H),
  );
  const response = one(findings, "insurer_response_elective_outpatient");
  assert.equal(response.outcome, "cannot_verify");
  assert.match(response.reason, /pauses the insurer clock is unknown/);
  assert.equal(one(findings, "preauth_submission").outcome, "on_time");
});

test("a later document for the requested item lets the insurer clock run", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit", type: "preauth_submitted", at: T0 }),
      event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
      event({
        id: "info",
        type: "info_requested",
        at: PLUS_1H,
        actor: "insurer",
        detail: { itemId: "radiologist_clinical_summary" },
      }),
      event({
        id: "report",
        type: "document_provided",
        at: PLUS_1H,
        detail: { itemId: "radiologist_clinical_summary" },
      }),
      event({ id: "decision", type: "decision_approved", at: PLUS_6H, actor: "insurer" }),
    ]),
    new Date(PLUS_6H),
  );
  assert.equal(one(findings, "insurer_response_elective_outpatient").outcome, "on_time");
});

test("45 calendar days from 31 January lands on 17 March and is on time", () => {
  const start = "2026-01-31T08:00:00.000Z";
  const due = "2026-03-17T08:00:00.000Z";
  const past = "2026-03-17T08:00:00.001Z";
  const onTime = checkCase(
    makeCase([
      event({ id: "claim", type: "claim_submitted", at: start, actor: "clinic" }),
      event({ id: "pay", type: "payment_made", at: due, actor: "insurer" }),
    ]),
    new Date(due),
  );
  assert.equal(one(onTime, "payment_initial").outcome, "on_time");
  assert.equal(one(onTime, "payment_initial").dueAt, due);
  const late = checkCase(
    makeCase([
      event({ id: "claim", type: "claim_submitted", at: start, actor: "clinic" }),
      event({ id: "pay", type: "payment_made", at: past, actor: "insurer" }),
    ]),
    new Date(past),
  );
  assert.equal(one(late, "payment_initial").outcome, "overdue_unverified");
});

test("30 calendar days from 31 January lands on 2 March", () => {
  const start = "2026-01-31T08:00:00.000Z";
  const due = "2026-03-02T08:00:00.000Z";
  const findings = checkCase(
    makeCase([
      event({ id: "resub", type: "resubmitted", at: start, actor: "clinic" }),
      event({ id: "pay", type: "payment_made", at: due, actor: "insurer" }),
    ]),
    new Date(due),
  );
  assert.equal(one(findings, "payment_resubmission").outcome, "on_time");
  assert.equal(one(findings, "payment_resubmission").dueAt, due);
});

test("a clock that has not started is not applicable", () => {
  const findings = checkCase(
    makeCase([event({ id: "order", type: "order_created", at: T0 })]),
    new Date(T0),
  );
  assert.equal(one(findings, "payment_initial").outcome, "not_applicable");
  assert.equal(one(findings, "insurer_response_elective_outpatient").outcome, "not_applicable");
});

test("an immediate emergency decision at the same instant is on time", () => {
  const findings = checkCase(
    makeCase(
      [
        event({ id: "order", type: "order_created", at: T0 }),
        event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
        event({ id: "decision", type: "decision_approved", at: T0, actor: "insurer" }),
      ],
      "emergency",
    ),
    new Date(T0),
  );
  assert.equal(one(findings, "insurer_response_emergency").outcome, "on_time");
  assert.equal(one(findings, "written_emergency_approval").outcome, "on_time");
});

test("an emergency decision one millisecond later misses the immediate rule only", () => {
  const later = "2026-04-06T09:00:00.001Z";
  const findings = checkCase(
    makeCase(
      [
        event({ id: "order", type: "order_created", at: T0 }),
        event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
        event({ id: "decision", type: "decision_approved", at: later, actor: "insurer" }),
      ],
      "emergency",
    ),
    new Date(later),
  );
  assert.equal(one(findings, "insurer_response_emergency").outcome, "overdue_unverified");
  assert.equal(one(findings, "written_emergency_approval").outcome, "on_time");
});

test("late_verified is impossible while every rule is unverified", () => {
  const lateCases = [
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit", type: "preauth_submitted", at: PLUS_6H }),
    ]),
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
    ]),
    makeCase(
      [
        event({ id: "receipt", type: "insurer_received", at: T0, actor: "insurer" }),
        event({ id: "decision", type: "decision_approved", at: PLUS_24H_1MS, actor: "insurer" }),
      ],
      "elective_inpatient",
    ),
  ];
  for (const caseData of lateCases) {
    const findings = checkCase(caseData, new Date(PLUS_24H_1MS));
    assert.equal(
      findings.some((item) => item.outcome === "late_verified"),
      false,
    );
  }
  assert.equal(getRules().every((rule) => rule.verified === false), true);
});

test("late_verified is returned only when the caller supplies a verified rule", () => {
  const rules = getRules().map((rule) =>
    rule.id === "preauth_submission" ? { ...rule, verified: true } : rule,
  );
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit", type: "preauth_submitted", at: PLUS_1H_1MS }),
    ]),
    new Date(PLUS_1H_1MS),
    rules,
  );
  assert.equal(one(findings, "preauth_submission").outcome, "late_verified");
});

test("a second pre-authorisation submission is reported and does not hide the clock", () => {
  const findings = checkCase(
    makeCase([
      event({ id: "order", type: "order_created", at: T0 }),
      event({ id: "submit-1", type: "preauth_submitted", at: T0 }),
      event({ id: "submit-2", type: "preauth_submitted", at: PLUS_1H }),
    ]),
    new Date(PLUS_1H),
  );
  const matches = byRule(findings, "preauth_submission");
  assert.ok(matches.some((item) => item.outcome === "on_time"));
  assert.ok(matches.some((item) => item.reason === "duplicate preauth_submitted events"));
});

test("informational rules are not judged as clocks", () => {
  const findings = checkCase(
    makeCase([event({ id: "order", type: "order_created", at: T0 })]),
    new Date(T0),
  );
  assert.equal(byRule(findings, "delay_fee_and_fines").length, 0);
  assert.equal(byRule(findings, "info_request_pauses_insurer_clock").length, 0);
  assert.equal(byRule(findings, "claims_eclaimlink_only").length, 0);
});
