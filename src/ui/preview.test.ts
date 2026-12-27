import assert from "node:assert/strict";
import { test } from "node:test";
import { PREVIEW_LATE_LABEL } from "../domain/preview";
import { defaultPreviewOn, previewPersistsAcrossReload, shownOutcomeWord } from "./preview";

test("preview starts off and does not persist across reload", () => {
  assert.equal(defaultPreviewOn(), false);
  assert.equal(previewPersistsAcrossReload(), false);
});

test("preview late findings use the preview label", () => {
  assert.equal(shownOutcomeWord("late_verified", true, "Late verified"), PREVIEW_LATE_LABEL);
  assert.equal(shownOutcomeWord("late_verified", false, "Late verified"), "Late verified");
  assert.equal(shownOutcomeWord("overdue_unverified", true, "Overdue unverified"), "Overdue unverified");
});
