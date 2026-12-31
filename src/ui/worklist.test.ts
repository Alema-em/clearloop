import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import { checkCase } from "../domain/check";
import { nextOwner } from "../domain/owner";
import { approveAction, openFixtureCase, readWorklist, startHero, stepCase } from "../server/session";
import { heroFocus, heroStatusChip } from "./display";
import {
  filterWorklist,
  firstActionCase,
  nextUpCase,
  selectedRowVisible,
  sortWorklist,
  worklistCounts,
  worklistRow,
  type WorklistRole,
  type WorklistSource,
} from "./worklist";

const NOW = "2026-04-06T09:00:00.000Z";

function sourceFromCase(caseId: string): WorklistSource {
  const caseData = loadCases().find((item) => item.id === caseId);
  assert.ok(caseData);
  const now = new Date(NOW);
  const owner = nextOwner(caseData, now);
  return {
    caseId: caseData.id,
    serviceName: caseData.service.name,
    clinicLabel: caseData.clinicLabel,
    insurerLabel: caseData.insurerLabel,
    patientLabel: caseData.patientLabel,
    ownerParty: owner.party,
    findings: checkCase(caseData, now).map((finding) => ({
      ruleId: finding.ruleId,
      outcome: finding.outcome,
      reason: finding.reason,
      ownerParty: finding.ownerParty,
      unverified: true,
      dueAt: finding.dueAt,
    })),
    events: caseData.events.map((event) => ({ type: event.type, at: event.at })),
    now: NOW,
  };
}

test("worklist counters equal the rows each filter shows", () => {
  const rows = loadCases().map((item) => worklistRow(sourceFromCase(item.id), "clinic"));
  const counts = worklistCounts(rows);
  assert.equal(counts.needs, filterWorklist(rows, "needs", "").length);
  assert.equal(counts.waiting, filterWorklist(rows, "waiting", "").length);
  assert.equal(counts.past, filterWorklist(rows, "past", "").length);
  assert.equal(counts.unknown, filterWorklist(rows, "unknown", "").length);
});

test("the worklist sorts past windows first, then least time left", () => {
  const rows = sortWorklist(loadCases().map((item) => worklistRow(sourceFromCase(item.id), "clinic")));
  for (let index = 1; index < rows.length; index += 1) {
    const prev = rows[index - 1];
    const next = rows[index];
    if (prev.pastWindow !== next.pastWindow) {
      assert.equal(prev.pastWindow, true);
      continue;
    }
    const prevRemain = prev.remainingMs ?? Number.POSITIVE_INFINITY;
    const nextRemain = next.remainingMs ?? Number.POSITIVE_INFINITY;
    assert.equal(prevRemain <= nextRemain, true);
  }
});

test("the role switch changes Needs your action", () => {
  const sources = loadCases().map((item) => sourceFromCase(item.id));
  const clinic = worklistCounts(sources.map((source) => worklistRow(source, "clinic"))).needs;
  const insurer = worklistCounts(sources.map((source) => worklistRow(source, "insurer"))).needs;
  const regulator = worklistCounts(sources.map((source) => worklistRow(source, "regulator"))).needs;
  assert.notEqual(clinic, insurer);
  assert.equal(regulator, sources.map((source) => worklistRow(source, "regulator")).filter((row) => row.pastWindow).length);
});

test("Next up skips to the next case that needs the role", () => {
  const rows = sortWorklist(loadCases().map((item) => worklistRow(sourceFromCase(item.id), "clinic")));
  const needing = rows.filter((row) => row.needsAction);
  assert.ok(needing.length >= 2);
  assert.equal(nextUpCase(rows, needing[0].caseId), needing[1].caseId);
  assert.equal(nextUpCase(rows, needing[needing.length - 1].caseId), needing[0].caseId);
  const none = rows.map((row) => ({ ...row, needsAction: false }));
  assert.equal(nextUpCase(none, needing[0].caseId), null);
});

test("approve updates the worklist row and the audit log", async () => {
  let view = startHero();
  view = await stepCase(view.snapshot, view.caseId);
  const proposed = view.actions.find((action) => action.status === "proposed");
  assert.ok(proposed);
  const before = readWorklist(view.snapshot).rows.find((row) => row.caseId === "DX-1042");
  assert.ok(before);
  view = approveAction(view.snapshot, proposed.id, "demo reviewer");
  assert.equal(view.audit.some((entry) => entry.step === "approve"), true);
  const after = readWorklist(view.snapshot).rows.find((row) => row.caseId === "DX-1042");
  assert.ok(after);
  const beforeRow = worklistRow(before, "clinic");
  const afterRow = worklistRow(after, "clinic");
  assert.equal(afterRow.caseId, "DX-1042");
  assert.notEqual(after.events.length, before.events.length);
  assert.equal(typeof beforeRow.ownerParty, "string");
});

test("the first action case is the first needing row and a selected row stays visible in the full list", () => {
  const rows = sortWorklist(loadCases().map((item) => worklistRow(sourceFromCase(item.id), "clinic")));
  const first = firstActionCase(rows);
  assert.ok(first);
  assert.equal(rows.find((row) => row.needsAction)?.caseId, first);
  assert.equal(selectedRowVisible(rows, first), true);
  assert.equal(selectedRowVisible(filterWorklist(rows, "unknown", ""), first), rows.find((row) => row.caseId === first)?.cannotVerify ?? false);
  assert.equal(selectedRowVisible(rows, "NO-SUCH"), false);
});

test("the hero and the list row never disagree for any of the 25 cases", () => {
  const roles: WorklistRole[] = ["clinic", "insurer", "regulator"];
  for (const caseData of loadCases()) {
    const view = openFixtureCase(startHero().snapshot, caseData.id);
    const source: WorklistSource = {
      caseId: view.caseId,
      serviceName: view.serviceName,
      clinicLabel: view.clinicLabel,
      insurerLabel: view.insurerLabel,
      patientLabel: view.patientLabel,
      ownerParty: view.ownerParty,
      findings: view.findings,
      events: view.events,
      now: view.now,
    };
    const focus = heroFocus({
      ownerParty: view.ownerParty,
      findings: view.findings,
      labels: view,
      now: view.now,
      events: view.events,
    });
    const chip = heroStatusChip(focus.finding);
    for (const role of roles) {
      const row = worklistRow(source, role);
      assert.equal(row.chip, chip.label);
      assert.equal(row.timeLabel, focus.window.value);
      assert.equal(row.ownerParty, focus.finding?.ownerParty ?? view.ownerParty);
    }
  }
});
