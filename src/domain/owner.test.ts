import assert from "node:assert/strict";
import { test } from "node:test";
import { nextOwner } from "./owner";
import type { Case, Event, EventType, Party } from "./types";

const T0 = "2026-04-06T09:00:00.000Z";
const LATER = "2026-04-06T11:00:00.000Z";
const NOW = new Date("2026-04-06T12:00:00.000Z");

function event(id: string, type: EventType, at: string | null, actor: Party = "clinic", detail?: Event["detail"]): Event {
  return {
    id,
    caseId: "C-1",
    type,
    actor,
    at,
    source: "unit-test",
    evidenceRef: null,
    provenance: "synthetic",
    detail,
  };
}

function makeCase(events: Event[]): Case {
  return {
    id: "C-1",
    patientLabel: "Patient A",
    clinicLabel: "Palm Clinic (fictional)",
    insurerLabel: "Northgate Health (fictional)",
    service: { code: "MRI", name: "MRI" },
    serviceCategory: "elective_outpatient",
    events,
  };
}

test("an order with no submission belongs to the clinic", () => {
  const owner = nextOwner(makeCase([event("order", "order_created", T0)]), NOW);
  assert.equal(owner.party, "clinic");
});

test("a missing item belongs to the party that holds it", () => {
  const patientItem = nextOwner(
    makeCase([
      event("order", "order_created", T0),
      event("req", "requirement_requested", T0, "clinic", { itemId: "insurance_card_copy", heldBy: "patient" }),
    ]),
    NOW,
  );
  assert.equal(patientItem.party, "patient");
  const clinicItem = nextOwner(
    makeCase([
      event("order", "order_created", T0),
      event("req", "requirement_requested", T0, "clinic", { itemId: "referral_letter", heldBy: "clinic" }),
    ]),
    NOW,
  );
  assert.equal(clinicItem.party, "clinic");
});

test("an unanswered information request belongs to the clinic", () => {
  const owner = nextOwner(
    makeCase([
      event("order", "order_created", T0),
      event("submit", "preauth_submitted", T0),
      event("receipt", "insurer_received", T0, "insurer"),
      event("info", "info_requested", LATER, "insurer", { itemId: "radiologist_clinical_summary" }),
    ]),
    NOW,
  );
  assert.equal(owner.party, "clinic");
});

test("a submitted case waiting on a decision belongs to the insurer", () => {
  const owner = nextOwner(
    makeCase([
      event("order", "order_created", T0),
      event("submit", "preauth_submitted", T0),
      event("receipt", "insurer_received", T0, "insurer"),
    ]),
    NOW,
  );
  assert.equal(owner.party, "insurer");
});

test("contradictory timestamps have no owner", () => {
  const owner = nextOwner(
    makeCase([
      event("order", "order_created", LATER),
      event("submit", "preauth_submitted", T0),
    ]),
    NOW,
  );
  assert.equal(owner.party, "unknown");
  assert.equal(owner.reason, "events are contradictory");
});

test("a missing timestamp has no owner", () => {
  const owner = nextOwner(
    makeCase([
      event("order", "order_created", T0),
      event("submit", "preauth_submitted", null),
    ]),
    NOW,
  );
  assert.equal(owner.party, "unknown");
});
