import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCase } from "../domain/check";
import type { Case, Finding } from "../domain/types";
import { ITEM_SOURCE, loadCases, loadDirectory, loadRequirements, validateCases } from "./load";

const BANNED = ["daman", "axa", "bupa", "cigna", "aetna", "allianz", "metlife", "nextcare", "neuron", "sukoon", "mednet", "mediclinic"];

function asOf(caseData: Case): Date {
  if (caseData.scenario === "insurer_silent") {
    const receipt = caseData.events.find((event) => event.type === "insurer_received" && event.at);
    if (!receipt?.at) throw new Error(`${caseData.id} has no insurer receipt`);
    return new Date(new Date(receipt.at).getTime() + 7 * 3_600_000);
  }
  const times = caseData.events
    .map((event) => event.at)
    .filter((at): at is string => typeof at === "string")
    .map((at) => new Date(at).getTime())
    .filter((time) => !Number.isNaN(time));
  if (times.length === 0) return new Date("2026-04-06T12:00:00.000Z");
  return new Date(Math.max(...times));
}

function outcomes(findings: Finding[]): Array<{ ruleId: string; outcome: string }> {
  return findings.map((item) => ({ ruleId: item.ruleId, outcome: item.outcome }));
}

function responseRule(caseData: Case): string {
  if (caseData.serviceCategory === "elective_inpatient") return "insurer_response_elective_inpatient";
  if (caseData.serviceCategory === "emergency") return "insurer_response_emergency";
  return "insurer_response_elective_outpatient";
}

test("directory, requirements, and 25 cases validate", () => {
  const directory = loadDirectory();
  assert.equal(directory.provenance, "synthetic");
  assert.equal(directory.insurers.length, 5);
  assert.equal(directory.clinics.length, 5);
  assert.ok(directory.patients.some((patient) => patient.label === "Sara Demo"));
  const blob = JSON.stringify(directory).toLowerCase();
  for (const banned of BANNED) assert.equal(blob.includes(banned), false, banned);

  const requirements = loadRequirements();
  assert.equal(requirements.length, 20);
  for (const row of requirements) {
    for (const item of row.items) {
      assert.equal(item.verified, false);
      assert.equal(item.source, ITEM_SOURCE);
    }
  }
  const northgateMri = requirements.find(
    (row) => row.insurerLabel === "Northgate Health (fictional)" && row.serviceCode === "MRI",
  );
  const cedarMri = requirements.find(
    (row) => row.insurerLabel === "Cedar Plan (fictional)" && row.serviceCode === "MRI",
  );
  assert.ok(northgateMri && cedarMri);
  const northIds = new Set(northgateMri.items.map((item) => item.itemId));
  const cedarIds = new Set(cedarMri.items.map((item) => item.itemId));
  const difference = [...cedarIds].filter((id) => !northIds.has(id));
  assert.ok(difference.length >= 2);

  const cases = loadCases();
  assert.equal(cases.length, 25);
  assert.equal(new Set(cases.map((item) => item.id)).size, 25);
  for (const caseData of cases) {
    for (const event of caseData.events) {
      assert.equal(event.provenance, "synthetic");
    }
  }
  const hero = cases.find((item) => item.id === "DX-1042");
  assert.ok(hero);
  assert.equal(hero.patientLabel, "Sara Demo");
  assert.equal(hero.clinicLabel, "Palm Clinic (fictional)");
  assert.equal(hero.insurerLabel, "Northgate Health (fictional)");
  assert.equal(hero.events.length, 1);
  assert.equal(hero.events[0].type, "order_created");
  assert.equal(hero.events[0].at, "2026-04-06T09:00:00.000Z");
});

test("validateCases fails loudly on a malformed case", () => {
  const cases = loadCases();
  const broken = JSON.parse(JSON.stringify(cases));
  broken[0].events[0].provenance = "real";
  assert.throws(() => validateCases(broken), /provenance must be synthetic/);
});

test("each scenario gets a sensible clock result and none are late_verified", () => {
  const counts: Record<string, number> = {};
  for (const caseData of loadCases()) {
    const key = caseData.scenario ?? "none";
    counts[key] = (counts[key] ?? 0) + 1;
    const findings = checkCase(caseData, asOf(caseData));
    assert.equal(findings.some((item) => item.outcome === "late_verified"), false, caseData.id);
    if (key === "hero") {
      assert.equal(findings.find((item) => item.ruleId === "preauth_submission")?.outcome, "pending");
    }
    if (key === "on_time") {
      assert.equal(findings.find((item) => item.ruleId === "preauth_submission")?.outcome, "on_time", caseData.id);
      assert.equal(findings.find((item) => item.ruleId === responseRule(caseData))?.outcome, "on_time", caseData.id);
    }
    if (key === "provider_late") {
      assert.equal(findings.find((item) => item.ruleId === "preauth_submission")?.outcome, "overdue_unverified", caseData.id);
    }
    if (key === "insurer_silent") {
      const response = findings.find((item) => item.ruleId === responseRule(caseData));
      assert.equal(response?.outcome, "overdue_unverified", caseData.id);
      assert.equal(response?.ownerParty, "insurer");
    }
    if (key === "info_request") {
      const response = findings.find((item) => item.ruleId === responseRule(caseData));
      assert.equal(response?.outcome, "cannot_verify", caseData.id);
      assert.match(response?.reason ?? "", /unknown/);
    }
    if (key === "missing_timestamp") {
      assert.ok(findings.some((item) => item.outcome === "cannot_verify" && item.reason.includes("missing timestamp")), caseData.id);
    }
    if (key === "contradictory") {
      assert.ok(findings.some((item) => item.reason === "events are contradictory"), caseData.id);
    }
    if (key === "duplicate") {
      assert.ok(findings.some((item) => item.reason === "duplicate preauth_submitted events"), caseData.id);
      assert.ok(findings.some((item) => item.ruleId === "preauth_submission" && item.outcome === "on_time"));
    }
    if (key === "resubmission") {
      assert.equal(findings.find((item) => item.ruleId === "resubmission_window")?.outcome, "on_time", caseData.id);
    }
    if (key === "late_payment") {
      assert.equal(findings.find((item) => item.ruleId === "payment_initial")?.outcome, "overdue_unverified", caseData.id);
    }
    if (key === "emergency") {
      assert.equal(findings.find((item) => item.ruleId === "insurer_response_emergency")?.outcome, "on_time");
      assert.equal(findings.find((item) => item.ruleId === "written_emergency_approval")?.outcome, "on_time");
    }
  }
  assert.deepEqual(counts, {
    hero: 1,
    on_time: 5,
    provider_late: 3,
    insurer_silent: 3,
    info_request: 3,
    missing_timestamp: 2,
    contradictory: 2,
    duplicate: 1,
    resubmission: 2,
    late_payment: 2,
    emergency: 1,
  });
});

test("snapshot of checkCase outcomes for five cases", () => {
  const cases = loadCases();
  const picked = ["DX-1042", "ON-1001", "PL-2001", "MT-5001", "CT-6001"];
  const actual = Object.fromEntries(
    picked.map((id) => {
      const caseData = cases.find((item) => item.id === id);
      assert.ok(caseData);
      return [id, outcomes(checkCase(caseData, asOf(caseData)))];
    }),
  );
  assert.deepEqual(actual, {
    "DX-1042": [
      { ruleId: "preauth_submission", outcome: "pending" },
      { ruleId: "insurer_response_elective_outpatient", outcome: "not_applicable" },
      { ruleId: "payment_initial", outcome: "not_applicable" },
      { ruleId: "payment_resubmission", outcome: "not_applicable" },
      { ruleId: "resubmission_window", outcome: "not_applicable" },
    ],
    "ON-1001": [
      { ruleId: "preauth_submission", outcome: "on_time" },
      { ruleId: "insurer_response_elective_outpatient", outcome: "on_time" },
      { ruleId: "payment_initial", outcome: "not_applicable" },
      { ruleId: "payment_resubmission", outcome: "not_applicable" },
      { ruleId: "resubmission_window", outcome: "not_applicable" },
    ],
    "PL-2001": [
      { ruleId: "preauth_submission", outcome: "overdue_unverified" },
      { ruleId: "insurer_response_elective_outpatient", outcome: "not_applicable" },
      { ruleId: "payment_initial", outcome: "not_applicable" },
      { ruleId: "payment_resubmission", outcome: "not_applicable" },
      { ruleId: "resubmission_window", outcome: "not_applicable" },
    ],
    "MT-5001": [
      { ruleId: "preauth_submission", outcome: "cannot_verify" },
      { ruleId: "insurer_response_elective_outpatient", outcome: "not_applicable" },
      { ruleId: "payment_initial", outcome: "not_applicable" },
      { ruleId: "payment_resubmission", outcome: "not_applicable" },
      { ruleId: "resubmission_window", outcome: "not_applicable" },
    ],
    "CT-6001": [
      { ruleId: "preauth_submission", outcome: "cannot_verify" },
      { ruleId: "insurer_response_elective_outpatient", outcome: "not_applicable" },
      { ruleId: "payment_initial", outcome: "not_applicable" },
      { ruleId: "payment_resubmission", outcome: "not_applicable" },
      { ruleId: "resubmission_window", outcome: "not_applicable" },
    ],
  });
});
