import assert from "node:assert/strict";
import { test } from "node:test";
import { demoCaption } from "./captions";

test("demo captions name the step and stay one line", () => {
  assert.equal(demoCaption(null), "No new step. The agent is waiting.");
  assert.match(demoCaption({ kind: "request_item", body: "Please send the Referral letter." }), /notices missing items/);
  assert.match(demoCaption({ kind: "submit_preauth", body: "Please submit." }), /asks before sending/);
  assert.match(
    demoCaption({ kind: "follow_up", body: "We cannot confirm whether the response window has passed." }),
    /will not call the insurer late/,
  );
  assert.match(demoCaption({ kind: "propose_requirement_update", body: "The table was not changed." }), /cannot change the rules/);
  assert.match(demoCaption({ kind: "escalate", body: "Please review." }), /asks before escalating/);
  for (const kind of ["request_item", "submit_preauth", "follow_up", "propose_requirement_update", "escalate"]) {
    const line = demoCaption({ kind, body: "We cannot confirm whether the response window has passed." });
    assert.equal(line.includes("\n"), false);
  }
});
