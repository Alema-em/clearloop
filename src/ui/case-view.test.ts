import assert from "node:assert/strict";
import { test } from "node:test";
import { isCaseView } from "./case-view";

test("a case view needs the lists the screen reads after a refresh", () => {
  assert.equal(isCaseView(null), false);
  assert.equal(isCaseView({ caseId: "DX-1042" }), false);
  assert.equal(
    isCaseView({
      caseId: "DX-1042",
      now: "2026-04-06T09:00:00.000Z",
      scenario: "hero",
      events: [],
      findings: [],
      previewFindings: [],
      items: [],
      actions: [],
      audit: [],
    }),
    true,
  );
});
