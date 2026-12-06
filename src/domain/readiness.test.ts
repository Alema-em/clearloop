import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases, loadRequirements } from "../data/load";
import { canSubmit, hasSubmitOverride, proposeRequirementUpdate, readinessCheck } from "./readiness";
import type { Case, Event, RequirementRow } from "./types";

function event(id: string, type: Event["type"], detail?: Event["detail"]): Event {
  return {
    id,
    caseId: "C-1",
    type,
    actor: "clinic",
    at: "2026-04-06T09:00:00.000Z",
    source: "unit-test",
    evidenceRef: `ev:${id}`,
    provenance: "synthetic",
    detail,
  };
}

function makeCase(events: Event[], insurerLabel = "Northgate Health (fictional)"): Case {
  return {
    id: "C-1",
    patientLabel: "Patient A",
    clinicLabel: "Palm Clinic (fictional)",
    insurerLabel,
    service: { code: "MRI", name: "MRI" },
    serviceCategory: "elective_outpatient",
    events,
  };
}

const northgate: RequirementRow = {
  insurerLabel: "Northgate Health (fictional)",
  serviceCode: "MRI",
  serviceName: "MRI",
  serviceCategory: "elective_outpatient",
  items: [
    {
      itemId: "referral_letter",
      label: "Referral letter",
      heldBy: "clinic",
      source: "test",
      verified: false,
    },
    {
      itemId: "insurance_card_copy",
      label: "Insurance card copy",
      heldBy: "patient",
      source: "test",
      verified: false,
    },
  ],
};

const cedar: RequirementRow = {
  ...northgate,
  insurerLabel: "Cedar Plan (fictional)",
  items: [
    ...northgate.items,
    {
      itemId: "clinical_note",
      label: "Clinical note with diagnosis code",
      heldBy: "clinic",
      source: "test",
      verified: false,
    },
    {
      itemId: "prior_imaging_report",
      label: "Prior imaging report",
      heldBy: "clinic",
      source: "test",
      verified: false,
    },
  ],
};

test("DX-1042 is missing the referral letter and the insurance card copy", () => {
  const hero = loadCases().find((item) => item.id === "DX-1042");
  assert.ok(hero);
  const readiness = readinessCheck(hero, loadRequirements());
  assert.equal(readiness.complete, false);
  assert.deepEqual(
    readiness.items.filter((item) => item.status === "missing").map((item) => ({
      label: item.label,
      heldBy: item.heldBy,
    })),
    [
      { label: "Referral letter", heldBy: "clinic" },
      { label: "Insurance card copy", heldBy: "patient" },
    ],
  );
  assert.equal(readiness.missingByParty.clinic.length, 1);
  assert.equal(readiness.missingByParty.patient.length, 1);
  assert.equal(canSubmit(readiness, false), false);
});

test("a case is complete only when every required document is on file", () => {
  const ready = readinessCheck(
    makeCase([
      event("referral", "document_provided", { itemId: "referral_letter" }),
      event("card", "document_provided", { itemId: "insurance_card_copy" }),
    ]),
    [northgate],
  );
  assert.equal(ready.complete, true);
  assert.equal(ready.items.every((item) => item.status === "present"), true);
  assert.equal(ready.items[0].evidenceRef, "ev:referral");
  assert.equal(canSubmit(ready, false), true);
});

test("missing items are split between the patient and the clinic", () => {
  const readiness = readinessCheck(makeCase([]), [northgate]);
  assert.deepEqual(
    readiness.missingByParty.clinic.map((item) => item.itemId),
    ["referral_letter"],
  );
  assert.deepEqual(
    readiness.missingByParty.patient.map((item) => item.itemId),
    ["insurance_card_copy"],
  );
});

test("an incomplete file can be submitted only with a recorded human override", () => {
  const readiness = readinessCheck(makeCase([]), [northgate]);
  assert.equal(canSubmit(readiness, false), false);
  assert.equal(canSubmit(readiness, hasSubmitOverride(makeCase([]))), false);
  const overridden = makeCase([event("ok", "human_approved", { override: true })]);
  assert.equal(hasSubmitOverride(overridden), true);
  assert.equal(canSubmit(readiness, hasSubmitOverride(overridden)), true);
  const plainApproval = makeCase([event("ok", "human_approved", { override: false })]);
  assert.equal(hasSubmitOverride(plainApproval), false);
});

test("the same service has different requirements at two insurers", () => {
  const empty = makeCase([], "Northgate Health (fictional)");
  const north = readinessCheck(empty, [northgate, cedar]);
  const atCedar = readinessCheck({ ...empty, insurerLabel: "Cedar Plan (fictional)" }, [northgate, cedar]);
  assert.equal(north.items.length, 2);
  assert.equal(atCedar.items.length, 4);
  const extra = atCedar.items.map((item) => item.itemId).filter((id) => !north.items.some((item) => item.itemId === id));
  assert.ok(extra.length >= 2);
});

test("a requirement proposal does not change the requirements data", () => {
  const requirements = [northgate, cedar];
  const before = JSON.stringify(requirements);
  const info = event("info", "info_requested", {
    itemId: "radiologist_clinical_summary",
    label: "Attending radiologist's clinical summary",
  });
  const proposal = proposeRequirementUpdate(makeCase([info]), info, requirements);
  assert.equal(JSON.stringify(requirements), before);
  assert.deepEqual(proposal, {
    insurer: "Northgate Health (fictional)",
    service: "MRI",
    newItem: {
      itemId: "radiologist_clinical_summary",
      label: "Attending radiologist's clinical summary",
      heldBy: "clinic",
    },
    evidenceRef: "ev:info",
    status: "needs_human_review",
  });
  const known = event("info-2", "info_requested", { itemId: "referral_letter", label: "Referral letter" });
  assert.equal(proposeRequirementUpdate(makeCase([known]), known, requirements), null);
  assert.equal(JSON.stringify(requirements), before);
});
