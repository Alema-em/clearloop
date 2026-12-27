import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import { checkCase } from "./check";
import {
  checkCasePreview,
  PREVIEW_BANNER,
  PREVIEW_LATE_LABEL,
  PREVIEW_TOGGLE_LABEL,
  previewOutcomeLabel,
  rulesAssumedVerified,
} from "./preview";
import { getRules } from "./rules";

test("preview copies treat clock rules as verified without changing the shipped file", () => {
  const shipped = getRules();
  const preview = rulesAssumedVerified(shipped);
  assert.equal(shipped.every((rule) => rule.verified === false), true);
  assert.equal(getRules().every((rule) => rule.verified === false), true);
  for (const rule of preview) {
    if (rule.kind === "clock") assert.equal(rule.verified, true, rule.id);
    else assert.equal(rule.verified, false, rule.id);
  }
  const pause = preview.find((rule) => rule.id === "info_request_pauses_insurer_clock");
  assert.equal(pause?.value, "unknown");
  assert.equal(pause?.verified, false);
});

test("the preview path can return late_verified while the real checker cannot", () => {
  const late = loadCases().find((item) => item.id === "PL-2001");
  assert.ok(late);
  const now = new Date("2026-04-11T12:00:00.000Z");
  const real = checkCase(late, now);
  const preview = checkCasePreview(late, now);
  assert.equal(real.some((finding) => finding.outcome === "late_verified"), false);
  assert.equal(preview.some((finding) => finding.outcome === "late_verified"), true);
  assert.equal(previewOutcomeLabel("late_verified", true), PREVIEW_LATE_LABEL);
  assert.equal(previewOutcomeLabel("late_verified", false), null);
  assert.equal(previewOutcomeLabel("overdue_unverified", true), null);
});

test("an unanswered information request stays cannot_verify in preview", () => {
  const open = loadCases().find((item) => item.id === "IR-4001");
  assert.ok(open);
  const now = new Date("2026-04-17T18:00:00.000Z");
  const preview = checkCasePreview(open, now);
  const response = preview.find((finding) => finding.ruleId.startsWith("insurer_response"));
  assert.equal(response?.outcome, "cannot_verify");
});

test("preview labels are the demo wording", () => {
  assert.equal(PREVIEW_TOGGLE_LABEL, "Preview: assume rules verified");
  assert.equal(PREVIEW_BANNER, "PREVIEW ONLY: rules are shown as if verified. They are not.");
});
