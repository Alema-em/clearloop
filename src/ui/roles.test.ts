import assert from "node:assert/strict";
import { test } from "node:test";
import { patientNextStep, roleSeesCaseFile, roleSeesDrafts } from "./roles";

test("the patient next step names only the item they hold", () => {
  assert.equal(
    patientNextStep([
      { label: "Referral letter", heldBy: "clinic", status: "missing" },
      { label: "Insurance card copy", heldBy: "patient", status: "missing" },
    ]),
    "Your next step is to send the insurance card copy.",
  );
  assert.equal(
    patientNextStep([{ label: "Insurance card copy", heldBy: "patient", status: "present" }]),
    "Nothing is waiting on you.",
  );
});

test("drafts stay with the clinic and the insurer", () => {
  assert.equal(roleSeesDrafts("clinic"), true);
  assert.equal(roleSeesDrafts("insurer"), true);
  assert.equal(roleSeesDrafts("patient"), false);
  assert.equal(roleSeesDrafts("regulator"), false);
  assert.equal(roleSeesCaseFile("regulator"), true);
  assert.equal(roleSeesCaseFile("patient"), false);
});
