import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EVENT_LABELS,
  RULE_LABELS,
  SOURCE_LABELS,
  displayReason,
  evidenceChipLabel,
  ruleLabel,
  sourceChipLabel,
  usedDisplayIds,
} from "./labels";

test("every rule id, event kind and source id used by the hero case and the 25 cases has a label", () => {
  const used = usedDisplayIds();
  assert.ok(used.ruleIds.length > 0);
  assert.ok(used.eventKinds.length > 0);
  assert.ok(used.sourceIds.length > 0);
  for (const id of used.ruleIds) {
    assert.equal(typeof RULE_LABELS[id], "string", id);
    assert.doesNotMatch(RULE_LABELS[id], /_/);
    assert.notEqual(RULE_LABELS[id], id);
  }
  for (const id of used.eventKinds) {
    assert.ok(EVENT_LABELS[id], id);
    assert.doesNotMatch(EVENT_LABELS[id].title, /_/);
    assert.doesNotMatch(EVENT_LABELS[id].shortTitle, /_/);
  }
  for (const id of used.sourceIds) {
    assert.equal(typeof SOURCE_LABELS[id], "string", id);
    assert.doesNotMatch(SOURCE_LABELS[id], /_/);
  }
});

test("chips and finding reasons use human labels", () => {
  assert.equal(ruleLabel("insurer_response_elective_outpatient"), "Insurer response rule (elective outpatient)");
  assert.equal(
    sourceChipLabel({ type: "order_created", at: "2026-04-06T09:00:00.000Z", source: "synthetic-fixture", evidenceRef: "fixture:DX-1042:order" }),
    "Source: physician order at 09:00",
  );
  assert.equal(
    sourceChipLabel({ type: "info_requested", at: "2026-04-06T15:00:00.000Z", source: "message-reader", evidenceRef: "Please send the attending radiologist's clinical summary." }),
    '"Please send the attending radiologist\'s clinical summary."',
  );
  assert.equal(evidenceChipLabel("sim:DX-1042:receipt"), "Source: insurer receipt");
  assert.equal(displayReason("missing timestamp for insurer_received (ms-receipt)"), "missing timestamp for insurer receipt");
  assert.doesNotMatch(displayReason("duplicate preauth_submitted events"), /preauth_submitted/);
  assert.doesNotMatch(displayReason("Rule insurer_response_elective_outpatient"), /insurer_response/);
});
