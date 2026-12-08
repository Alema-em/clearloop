import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import { summariseRegulator } from "./regulator";

const START = new Date("2026-04-06T09:00:00.000Z");
const LATER = new Date("2026-04-06T12:00:00.000Z");
const FAR = new Date("2026-06-01T00:00:00.000Z");

test("the regulator summary lists every case and never counts an unverified rule as late verified", () => {
  const cases = loadCases();
  const early = summariseRegulator(cases, START);
  assert.equal(early.caseCount, 25);
  assert.equal(early.rows.length, 25);
  assert.equal(early.outcomeCounts.late_verified, 0);
  assert.equal(early.rows.some((row) => row.worstOutcome === "late_verified"), false);

  const hero = early.rows.find((row) => row.caseId === "DX-1042");
  assert.ok(hero);
  assert.equal(hero.worstOutcome, "pending");
  assert.equal(hero.ruleId, "preauth_submission");
  assert.equal(hero.ageHours, -1);

  const later = summariseRegulator(cases, LATER);
  const heroLater = later.rows.find((row) => row.caseId === "DX-1042");
  assert.equal(heroLater?.worstOutcome, "overdue_unverified");
  assert.equal(heroLater?.ownerParty, "clinic");
  assert.equal(heroLater?.ageHours, 2);
  assert.notEqual(hero.worstOutcome, heroLater?.worstOutcome);

  const far = summariseRegulator(cases, FAR);
  assert.equal(far.outcomeCounts.late_verified, 0);
  assert.equal(far.rows.some((row) => row.worstOutcome === "late_verified"), false);
  const delayFindings = far.outcomeCounts.overdue_unverified + far.outcomeCounts.late_verified;
  const byParty = far.delaysByParty.reduce((sum, item) => sum + item.count, 0);
  const byInsurer = far.delaysByInsurer.reduce((sum, item) => sum + item.count, 0);
  assert.equal(byParty, delayFindings);
  assert.equal(byInsurer, delayFindings);
  assert.ok(far.delaysByParty.every((item, index) => index === 0 || item.count <= far.delaysByParty[index - 1].count));
  assert.ok(far.delaysByInsurer.every((item) => item.label.includes("(fictional)")));
});
