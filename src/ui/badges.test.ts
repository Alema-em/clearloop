import assert from "node:assert/strict";
import { test } from "node:test";
import { leadOutcome, outcomeBadge, partyLabel } from "./badges";

test("outcome badges use text and a tone", () => {
  assert.deepEqual(outcomeBadge("on_time"), { label: "On time", tone: "teal" });
  assert.deepEqual(outcomeBadge("late_verified"), { label: "Late verified", tone: "red" });
  assert.deepEqual(outcomeBadge("overdue_unverified"), { label: "Overdue unverified", tone: "amber" });
  assert.deepEqual(outcomeBadge("cannot_verify"), { label: "Cannot verify", tone: "amber" });
  assert.deepEqual(outcomeBadge("pending"), { label: "Pending", tone: "neutral" });
});

test("the lead clock prefers an unknown result over a pending one", () => {
  assert.equal(leadOutcome(["pending", "on_time", "not_applicable"]), "pending");
  assert.equal(leadOutcome(["on_time", "overdue_unverified"]), "overdue_unverified");
  assert.equal(leadOutcome(["pending", "cannot_verify"]), "cannot_verify");
  assert.equal(leadOutcome(["not_applicable"]), null);
});

test("the agent sender label is Clearloop agent", () => {
  assert.equal(partyLabel("agent"), "Clearloop agent");
  assert.equal(partyLabel("clinic"), "Clinic");
});
