import { checkCase } from "../domain/check";
import { nextOwner } from "../domain/owner";
import { getRule } from "../domain/rules";
import type { FindingOutcome } from "../domain/types";
import { isScenarioName, loadScenario, type ScenarioName } from "../sim/scenarios";

export type ViewEvent = {
  id: string;
  type: string;
  actor: string;
  at: string | null;
  source: string;
  evidenceRef: string | null;
  provenance: "synthetic";
};

export type ViewFinding = {
  ruleId: string;
  outcome: FindingOutcome;
  reason: string;
  ownerParty: string;
  unverified: boolean;
};

export type CaseView = {
  scenario: ScenarioName;
  caseId: string;
  now: string;
  patientLabel: string;
  clinicLabel: string;
  insurerLabel: string;
  serviceName: string;
  ownerParty: string;
  ownerReason: string;
  events: ViewEvent[];
  findings: ViewFinding[];
};

type Session = {
  name: ScenarioName;
  world: ReturnType<typeof loadScenario>["world"];
  caseId: string;
};

const globalStore = globalThis as typeof globalThis & { __clearloop?: Session };

function session(): Session {
  if (!globalStore.__clearloop) {
    const loaded = loadScenario("hero");
    globalStore.__clearloop = { name: "hero", world: loaded.world, caseId: loaded.caseId };
  }
  return globalStore.__clearloop;
}

function unverified(ruleId: string, outcome: FindingOutcome): boolean {
  if (outcome === "not_applicable") return false;
  return getRule(ruleId).verified === false;
}

export function readState(): CaseView {
  const current = session();
  const now = current.world.now();
  const caseData = current.world.getCase(current.caseId);
  const owner = nextOwner(caseData, now);
  return {
    scenario: current.name,
    caseId: caseData.id,
    now: now.toISOString(),
    patientLabel: caseData.patientLabel,
    clinicLabel: caseData.clinicLabel,
    insurerLabel: caseData.insurerLabel,
    serviceName: caseData.service.name,
    ownerParty: owner.party,
    ownerReason: owner.reason,
    events: caseData.events.map((event) => ({
      id: event.id,
      type: event.type,
      actor: event.actor,
      at: event.at,
      source: event.source,
      evidenceRef: event.evidenceRef,
      provenance: "synthetic" as const,
    })),
    findings: checkCase(caseData, now).map((finding) => ({
      ruleId: finding.ruleId,
      outcome: finding.outcome,
      reason: finding.reason,
      ownerParty: finding.ownerParty,
      unverified: unverified(finding.ruleId, finding.outcome),
    })),
  };
}

export function advanceHours(hours: number): CaseView {
  if (!Number.isFinite(hours) || hours < 0) throw new Error("hours must be a non-negative number");
  session().world.advance(hours);
  return readState();
}

export function resetSession(): CaseView {
  const loaded = loadScenario(session().name);
  globalStore.__clearloop = { name: session().name, world: loaded.world, caseId: loaded.caseId };
  return readState();
}

export function loadNamedScenario(name: string): CaseView {
  if (!isScenarioName(name)) throw new Error("unknown scenario");
  const loaded = loadScenario(name);
  globalStore.__clearloop = { name, world: loaded.world, caseId: loaded.caseId };
  return readState();
}
