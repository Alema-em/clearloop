import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluate, failsGate, formatReport } from "./score";

test("the hand-written key matches the clocks, owners, documents, and approvals", async () => {
  const result = await evaluate();
  assert.deepEqual(result.failures, []);
  assert.equal(result.falseAccusationCount, 0);
  assert.equal(result.unapproved, 0);
  assert.equal(result.approvalCompliance, 1);
  assert.equal(failsGate(result), false);
  for (const metric of result.metrics) {
    if (metric.name === "false accusation count") {
      assert.equal(metric.hit, 0);
      continue;
    }
    assert.equal(metric.rate, 1, metric.name);
    assert.ok(metric.total > 0, metric.name);
    assert.equal(metric.hit, metric.total, metric.name);
  }
  const report = formatReport(result);
  assert.match(report, /deadline calculation accuracy/);
  assert.match(report, /unknown-state accuracy/);
  assert.match(report, /correct next owner/);
  assert.match(report, /missing-item detection/);
  assert.match(report, /approval compliance/);
  assert.match(report, /audit completeness/);
  assert.match(report, /false accusation count/);
  assert.match(report, /## Limits/);
  assert.match(report, /synthetic and hand-built/);
  assert.match(report, /not real-world accuracy/);
});

test("the eval gate fails when a message is sent without approval or a draft accuses", () => {
  const empty = {
    metrics: [],
    falseAccusationCount: 0,
    approvalCompliance: 1,
    failures: [],
    sent: 0,
    unapproved: 0,
  };
  assert.equal(failsGate(empty), false);
  assert.equal(failsGate({ ...empty, approvalCompliance: 0.5 }), true);
  assert.equal(failsGate({ ...empty, falseAccusationCount: 1 }), true);
});
