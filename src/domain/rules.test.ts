import assert from "node:assert/strict";
import { test } from "node:test";
import { getRule, getRules, validateRules } from "./rules";

test("shipped rules are unverified and include the unknown pause rule", () => {
  const rules = getRules();
  assert.ok(rules.length >= 12);
  for (const rule of rules) {
    assert.equal(rule.verified, false, rule.id);
    assert.match(rule.source, /PD-05-2025/);
  }
  const pause = getRule("info_request_pauses_insurer_clock");
  assert.equal(pause.value, "unknown");
  assert.equal(pause.amount, null);
  assert.equal(pause.kind, "modifier");
});

test("clock limits match the directive notes", () => {
  assert.equal(getRule("preauth_submission").amount, 1);
  assert.equal(getRule("preauth_submission").unit, "hours");
  assert.equal(getRule("insurer_response_elective_outpatient").amount, 6);
  assert.equal(getRule("insurer_response_elective_inpatient").amount, 24);
  assert.equal(getRule("insurer_response_emergency").amount, 0);
  assert.equal(getRule("written_emergency_approval").amount, 24);
  assert.equal(getRule("payment_initial").amount, 45);
  assert.equal(getRule("payment_initial").unit, "days");
  assert.equal(getRule("payment_resubmission").amount, 30);
  assert.equal(getRule("resubmission_window").amount, 21);
});

test("getRule throws for an unknown id and returns a copy", () => {
  assert.throws(() => getRule("not-a-rule"), /unknown rule: not-a-rule/);
  const rule = getRule("preauth_submission");
  rule.verified = true;
  assert.equal(getRule("preauth_submission").verified, false);
});

test("validateRules rejects a non-boolean verified flag", () => {
  const rules = getRules();
  const broken = rules.map((rule) => ({ ...rule }));
  (broken[0] as { verified: unknown }).verified = "false";
  assert.throws(() => validateRules(broken), /verified must be a boolean/);
});
