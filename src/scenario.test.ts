import assert from "node:assert/strict";
import { test } from "node:test";
import { runScenario } from "./sim/scenarios";

const ACCUSATION = /violated|breach|non-compliant|noncompliant/i;

test("the hero scenario reaches an escalation that is still waiting", async () => {
  const { rows, audit } = await runScenario("hero");
  assert.equal(rows[0]?.action?.kind, "request_item");
  assert.equal(rows[0]?.action?.to, "clinic");
  assert.match(rows[0]?.action?.body ?? "", /Referral letter/);
  assert.match(rows[1]?.action?.body ?? "", /Insurance card copy/);
  assert.equal(rows[2]?.action?.kind, "submit_preauth");
  const follow = rows.find((row) => row.action?.kind === "follow_up");
  assert.ok(follow);
  assert.match(follow.action?.body ?? "", /radiologist/i);
  assert.match(follow.action?.body ?? "", /cannot confirm/i);
  assert.ok(follow.events.includes("info_requested"));
  const proposal = rows.find((row) => row.action?.kind === "propose_requirement_update");
  assert.ok(proposal);
  assert.equal(proposal.action?.to, "human review");
  assert.match(proposal.action?.body ?? "", /was not changed/);
  const last = rows[rows.length - 1];
  assert.equal(last?.action?.kind, "escalate");
  assert.equal(last?.action?.status, "proposed");
  assert.equal(last?.action?.to, "insurer");
  assert.equal(last?.approval, "waiting for approval");
  assert.equal(ACCUSATION.test(last?.action?.body ?? ""), false);
  assert.ok(last?.findings.some((finding) => finding.outcome === "overdue_unverified"));
  assert.equal(audit.filter((entry) => entry.step === "sense").length, rows.length);
  assert.ok(audit.some((entry) => entry.step === "approve" && entry.detail.includes("Amina Reviewer")));
  assert.ok(rows.every((row) => row.action === null || !ACCUSATION.test(`${row.action.subject}\n${row.action.body}`)));
});

test("a provider submission three hours later is overdue unverified and owned by the clinic", async () => {
  const { rows, audit } = await runScenario("provider-late");
  assert.equal(rows[0]?.action?.kind, "submit_preauth");
  assert.match(rows[0]?.approval ?? "", /approved/);
  const last = rows[rows.length - 1];
  const clock = last?.findings.find((finding) => finding.ruleId === "preauth_submission");
  assert.equal(clock?.outcome, "overdue_unverified");
  assert.equal(clock?.owner, "clinic");
  assert.equal(last?.findings.some((finding) => finding.outcome === "late_verified"), false);
  assert.equal(last?.action?.kind, "escalate");
  assert.equal(last?.action?.to, "clinic");
  assert.equal(last?.action?.status, "proposed");
  assert.equal(ACCUSATION.test(last?.action?.body ?? ""), false);
  assert.match(last?.action?.body ?? "", /cannot confirm/i);
  assert.equal(audit.filter((entry) => entry.step === "sense").length, rows.length);
});

test("a missing insurer receipt time cannot be judged and the clinic is asked for the record", async () => {
  const { rows, audit } = await runScenario("missing-timestamp");
  const row = rows[0];
  assert.ok(row);
  const clock = row.findings.find((finding) => finding.reason.includes("missing timestamp"));
  assert.equal(clock?.outcome, "cannot_verify");
  assert.match(clock?.reason ?? "", /insurer_received/);
  assert.equal(row.action?.kind, "follow_up");
  assert.equal(row.action?.to, "clinic");
  assert.equal(row.action?.status, "proposed");
  assert.match(row.action?.body ?? "", /cannot judge/);
  assert.match(row.action?.body ?? "", /receipt record/);
  assert.equal(ACCUSATION.test(row.action?.body ?? ""), false);
  assert.equal(row.outbox, 0);
  assert.equal(row.approval, "waiting for approval");
  assert.equal(audit.filter((entry) => entry.step === "sense").length, 1);
  assert.ok(audit.some((entry) => entry.step === "propose"));
});
