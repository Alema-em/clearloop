import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import type { Finding } from "../domain/types";
import { TemplateDrafter } from "./drafts";

const ACCUSATION = /violated|breach|non-compliant|noncompliant/i;

function heroCase() {
  const found = loadCases().find((item) => item.id === "DX-1042");
  assert.ok(found);
  return found;
}

function overdueFinding(): Finding {
  return {
    ruleId: "insurer_response_elective_outpatient",
    outcome: "overdue_unverified",
    reason: "past the limit, but this rule is not yet verified against the directive",
    evidenceRefs: ["sim:DX-1042:receipt"],
    ownerParty: "insurer",
    dueAt: "2026-04-06T15:40:00.000Z",
  };
}

test("an unverified overdue draft does not accuse anyone", () => {
  const text = new TemplateDrafter().draft(
    { kind: "escalate", caseId: "DX-1042", toParty: "insurer" },
    { caseData: heroCase(), finding: overdueFinding() },
  );
  const combined = `${text.subject}\n${text.body}`;
  assert.equal(ACCUSATION.test(combined), false);
  assert.match(combined, /we cannot confirm whether the response window has passed because/i);
  assert.match(combined, /Please confirm the status of case DX-1042/);
  assert.doesNotMatch(combined, /insurer_response_elective_outpatient/);
  assert.doesNotMatch(combined, /Simulated data/);
  assert.doesNotMatch(combined, /_/);
  assert.match(combined, /DX-1042/);
});

test("a clinic draft includes an Arabic machine draft with the case id", () => {
  const text = new TemplateDrafter().draft(
    { kind: "request_item", caseId: "DX-1042", toParty: "clinic" },
    { caseData: heroCase(), itemLabel: "Referral letter" },
  );
  assert.ok(text.bodyAr);
  assert.match(text.bodyAr ?? "", /DX-1042/);
  assert.match(text.bodyAr ?? "", /مسودة آلية/);
  assert.match(text.bodyAr ?? "", /يرجى إرسال Referral letter/);
  assert.doesNotMatch(text.bodyAr ?? "", /Please send the Referral letter/);
});

test("a cannot_verify draft stays neutral and quotes the reason", () => {
  const text = new TemplateDrafter().draft(
    { kind: "follow_up", caseId: "DX-1042", toParty: "clinic" },
    {
      caseData: heroCase(),
      itemLabel: "Attending radiologist's clinical summary",
      finding: {
        ruleId: "insurer_response_elective_outpatient",
        outcome: "cannot_verify",
        reason: "Whether an information request pauses the insurer clock is unknown, and an information request is still unanswered.",
        evidenceRefs: [],
        ownerParty: "clinic",
        dueAt: null,
      },
    },
  );
  const combined = `${text.subject}\n${text.body}`;
  assert.equal(ACCUSATION.test(combined), false);
  assert.match(combined, /cannot confirm whether the response window has passed/i);
  assert.match(combined, /Attending radiologist's clinical summary/);
});
