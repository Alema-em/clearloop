import { createConfiguredLoop } from "../agent/select";
import type { Loop } from "../agent/loop";
import type { AuditEntry, ProposedAction } from "../agent/types";
import { checkCase } from "../domain/check";
import { nextOwner } from "../domain/owner";
import { checkCasePreview } from "../domain/preview";
import { readinessCheck } from "../domain/readiness";
import { summariseRegulator, type RegulatorSummary } from "../domain/regulator";
import { evidenceLevelWords, getRule, UNCHECKED_LIMIT_LINE } from "../domain/rules";
import type { Finding, FindingOutcome } from "../domain/types";
import { loadCases, loadRequirements } from "../data/load";
import { languageModelStatus, type LanguageModelStatus } from "../reader/config";
import { regeneratedArabicDraft } from "../ui/arabic";
import { DEMO_APPROVER, DEMO_START, HERO_STORY, type StoryOp } from "../demo/story";
import { isScenarioName, loadScenario, type ScenarioName } from "../sim/scenarios";
import { World } from "../sim/world";
import { isDemoSnapshot, type DemoSnapshot, type SessionName } from "./snapshot";
import { datasetAsOf } from "../ui/case-clock";

export type { DemoSnapshot, SessionName };
export { isDemoSnapshot };

export type ViewEvent = {
  id: string;
  type: string;
  actor: string;
  at: string | null;
  source: string;
  evidenceRef: string | null;
  detailLabel: string | null;
  provenance: "synthetic";
};

export type ViewFinding = {
  ruleId: string;
  outcome: FindingOutcome;
  reason: string;
  ownerParty: string;
  unverified: boolean;
  dueAt: string | null;
  evidenceLevel: string;
  evidenceWords: string;
  sources: string[];
  uncheckedLine: string;
  limitLabel: string;
};

export type ViewItem = {
  itemId: string;
  label: string;
  heldBy: string;
  status: "present" | "missing";
};

export type ViewAction = {
  id: string;
  kind: string;
  toParty: string | null;
  queue: string | null;
  subject: string;
  body: string;
  bodyAr: string | null;
  status: string;
  findingIds: string[];
  evidence: string[];
  sentAt: string | null;
};

export type ViewAudit = {
  at: string;
  step: string;
  detail: string;
  evidence: string[];
};

export type CaseView = {
  scenario: ScenarioName | "fixture";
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
  previewFindings: ViewFinding[];
  pauseEvidence: {
    evidenceLevel: string;
    evidenceWords: string;
    sources: string[];
    uncheckedLine: string;
    limitLabel: string;
  };
  items: ViewItem[];
  actions: ViewAction[];
  audit: ViewAudit[];
  languageModel: LanguageModelStatus;
  planner: { label: string; reason: string; evidenceRefs: string[] };
};

export type SessionResult = CaseView & { snapshot: DemoSnapshot };

type Session = {
  name: SessionName;
  world: World;
  caseId: string;
  loop: Loop;
};

function open(name: ScenarioName): Session {
  const loaded = loadScenario(name);
  return { name, world: loaded.world, caseId: loaded.caseId, loop: createConfiguredLoop() };
}

function restore(snapshot: DemoSnapshot): Session {
  if (!isDemoSnapshot(snapshot)) throw new Error("demo state is incomplete");
  const loop = createConfiguredLoop();
  loop.restore(snapshot.loop);
  return {
    name: snapshot.name,
    world: World.restore(snapshot.world),
    caseId: snapshot.caseId,
    loop,
  };
}

function pack(session: Session): SessionResult {
  return { ...viewFrom(session), snapshot: snapshotFrom(session) };
}

function snapshotFrom(session: Session): DemoSnapshot {
  return {
    version: 1,
    name: session.name,
    caseId: session.caseId,
    world: session.world.snapshot(),
    loop: session.loop.snapshot(),
  };
}

function unverified(ruleId: string, outcome: FindingOutcome): boolean {
  if (outcome === "not_applicable") return false;
  return getRule(ruleId).verified === false;
}

function viewFinding(finding: Finding): ViewFinding {
  const rule = getRule(finding.ruleId);
  const limitLabel =
    rule.amount === null ? "Unknown" : `${rule.amount} ${rule.unit === "hours" ? "h" : "calendar days"}`;
  return {
    ruleId: finding.ruleId,
    outcome: finding.outcome,
    reason: finding.reason,
    ownerParty: finding.ownerParty,
    unverified: unverified(finding.ruleId, finding.outcome),
    dueAt: finding.dueAt,
    evidenceLevel: rule.evidenceLevel,
    evidenceWords: evidenceLevelWords(rule),
    sources: [...rule.sources],
    uncheckedLine: UNCHECKED_LIMIT_LINE,
    limitLabel,
  };
}

function viewPreviewFinding(finding: Finding): ViewFinding {
  const view = viewFinding(finding);
  if (finding.outcome !== "late_verified") return { ...view, unverified: true };
  return {
    ...view,
    reason: "past the limit. Preview only: this rule is not verified.",
    unverified: true,
  };
}

function sentAtFor(action: ProposedAction, audit: AuditEntry[]): string | null {
  if (action.status !== "sent") return null;
  for (let index = audit.length - 1; index >= 0; index -= 1) {
    const entry = audit[index];
    if (entry.step === "sent" && entry.detail.includes(action.id)) return entry.at;
  }
  return null;
}

function viewFrom(current: Session): CaseView {
  const now = current.world.now();
  const caseData = current.world.getCase(current.caseId);
  const owner = nextOwner(caseData, now);
  const actions = current.loop.actions();
  const audit = current.loop.audit();
  const readiness = readinessCheck(caseData, loadRequirements());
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
      detailLabel: event.detail?.label ?? null,
      provenance: "synthetic" as const,
    })),
    findings: checkCase(caseData, now).map(viewFinding),
    previewFindings: checkCasePreview(caseData, now).map(viewPreviewFinding),
    pauseEvidence: (() => {
      const rule = getRule("info_request_pauses_insurer_clock");
      return {
        evidenceLevel: rule.evidenceLevel,
        evidenceWords: evidenceLevelWords(rule),
        sources: [...rule.sources],
        uncheckedLine: UNCHECKED_LIMIT_LINE,
        limitLabel: "Unknown",
      };
    })(),
    items: readiness.items.map((item) => ({
      itemId: item.itemId,
      label: item.label,
      heldBy: item.heldBy,
      status: item.status,
    })),
    actions: actions.map((action) => ({
      id: action.id,
      kind: action.kind,
      toParty: action.toParty,
      queue: action.queue,
      subject: action.draftSubject,
      body: action.draftBody,
      bodyAr: action.draftBodyAr,
      status: action.status,
      findingIds: action.reasonFindingIds,
      evidence: action.evidence,
      sentAt: sentAtFor(action, audit),
    })),
    audit: [...audit].reverse().map((entry) => ({
      at: entry.at,
      step: entry.step,
      detail: entry.detail,
      evidence: actions.filter((action) => entry.detail.includes(action.id)).flatMap((action) => action.evidence),
    })),
    languageModel: languageModelStatus(),
    planner: current.loop.planner(),
  };
}

export function startHero(): SessionResult {
  return pack(open("hero"));
}

export function readState(snapshot: DemoSnapshot): SessionResult {
  return pack(restore(snapshot));
}

export function readStateOrStart(snapshot: DemoSnapshot | null): SessionResult {
  if (!snapshot) return startHero();
  return readState(snapshot);
}

export function advanceHours(snapshot: DemoSnapshot, hours: number): SessionResult {
  if (!Number.isFinite(hours) || hours < 0) throw new Error("hours must be a non-negative number");
  const current = restore(snapshot);
  current.world.advance(hours);
  return pack(current);
}

export function resetSession(snapshot: DemoSnapshot): SessionResult {
  const name = snapshot.name;
  return pack(open(isScenarioName(name) ? name : "hero"));
}

export function resetDemo(): SessionResult {
  const result = pack(open("hero"));
  if (result.now !== DEMO_START || result.caseId !== "DX-1042") {
    throw new Error("demo reset did not return to the 09:00 hero start");
  }
  return result;
}

export async function applyStoryOp(snapshot: DemoSnapshot, op: StoryOp): Promise<SessionResult> {
  const current = readState(snapshot);
  if (op.kind === "step") return stepCase(current.snapshot, current.caseId);
  if (op.kind === "advance") return advanceHours(current.snapshot, op.hours);
  const proposed = current.actions.find((action) => action.status === "proposed" && action.kind !== "escalate");
  if (!proposed) throw new Error("nothing waiting for a scripted approval");
  return approveAction(current.snapshot, proposed.id, DEMO_APPROVER);
}

export async function playHeroStory(): Promise<SessionResult> {
  let current = resetDemo();
  for (const op of HERO_STORY) {
    current = await applyStoryOp(current.snapshot, op);
  }
  return current;
}

function displayNowFor(caseData: { id: string; scenario?: string; events: Array<{ type: string; at: string | null }> }, liveId: string | null, liveNow: Date, liveName: SessionName | null): Date {
  if (liveId && caseData.id === liveId && liveName !== "fixture") return liveNow;
  return datasetAsOf(caseData);
}

export function openFixtureCase(snapshot: DemoSnapshot | null, caseId: string): SessionResult {
  const caseData = loadCases().find((item) => item.id === caseId);
  if (!caseData) throw new Error("unknown case");
  const current = snapshot ? restore(snapshot) : null;
  const liveNow = current ? current.world.now() : new Date(DEMO_START);
  const now = displayNowFor(caseData, current?.caseId ?? null, liveNow, current?.name ?? null);
  const world = new World(caseData, { caseId, scheduled: [], replies: [] }, now);
  return pack({ name: "fixture", world, caseId, loop: createConfiguredLoop() });
}

export function readRegulator(snapshot: DemoSnapshot | null): RegulatorSummary {
  const current = snapshot ? restore(snapshot) : null;
  const liveNow = current ? current.world.now() : new Date(DEMO_START);
  const liveId = current?.caseId ?? null;
  const liveName = current?.name ?? null;
  const cases = loadCases();
  const rows = cases.map((caseData) => {
    const source = current && caseData.id === liveId && liveName !== "fixture" ? current.world.getCase(liveId) : caseData;
    const now = displayNowFor(source, liveId, liveNow, liveName);
    return summariseRegulator([source], now).rows[0];
  });
  const summary = summariseRegulator(cases, liveNow);
  const outcomeCounts = { ...summary.outcomeCounts };
  for (const key of Object.keys(outcomeCounts) as Array<keyof typeof outcomeCounts>) outcomeCounts[key] = 0;
  const delayParties: string[] = [];
  const delayInsurers: string[] = [];
  for (const caseData of cases) {
    const source = current && caseData.id === liveId && liveName !== "fixture" ? current.world.getCase(liveId) : caseData;
    const now = displayNowFor(source, liveId, liveNow, liveName);
    const findings = checkCase(source, now);
    for (const finding of findings) {
      outcomeCounts[finding.outcome] += 1;
      if (finding.outcome === "overdue_unverified" || finding.outcome === "late_verified") {
        delayParties.push(finding.ownerParty);
        delayInsurers.push(source.insurerLabel);
      }
    }
  }
  const tally = (labels: string[]) => {
    const counts = new Map<string, number>();
    for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
    return [...counts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  };
  return {
    now: liveNow.toISOString(),
    caseCount: cases.length,
    outcomeCounts,
    rows: rows.filter((row): row is NonNullable<typeof row> => Boolean(row)).sort((a, b) => a.caseId.localeCompare(b.caseId)),
    delaysByParty: tally(delayParties),
    delaysByInsurer: tally(delayInsurers),
  };
}

export function readWorklist(snapshot: DemoSnapshot | null): {
  now: string;
  rows: Array<{
    caseId: string;
    serviceName: string;
    clinicLabel: string;
    insurerLabel: string;
    patientLabel: string;
    ownerParty: string;
    findings: ViewFinding[];
    events: Array<{ type: string; at: string | null }>;
    now: string;
  }>;
} {
  const current = snapshot ? restore(snapshot) : null;
  const liveNow = current ? current.world.now() : new Date(DEMO_START);
  const liveId = current?.caseId ?? null;
  const liveName = current?.name ?? null;
  const rows = loadCases().map((item) => {
    const caseData = current && item.id === liveId && liveName !== "fixture" ? current.world.getCase(liveId) : item;
    const now = displayNowFor(caseData, liveId, liveNow, liveName);
    const owner = nextOwner(caseData, now);
    return {
      caseId: caseData.id,
      serviceName: caseData.service.name,
      clinicLabel: caseData.clinicLabel,
      insurerLabel: caseData.insurerLabel,
      patientLabel: caseData.patientLabel,
      ownerParty: owner.party,
      findings: checkCase(caseData, now).map(viewFinding),
      events: caseData.events.map((event) => ({ type: event.type, at: event.at })),
      now: now.toISOString(),
    };
  });
  return { now: liveNow.toISOString(), rows };
}

export function loadNamedScenario(name: string): SessionResult {
  if (!isScenarioName(name)) throw new Error("unknown scenario");
  return pack(open(name));
}

export async function stepCase(snapshot: DemoSnapshot, caseId: string): Promise<SessionResult> {
  const current = restore(snapshot);
  if (caseId !== current.caseId) throw new Error("case does not match the open scenario");
  await current.loop.step(current.world, current.caseId, current.world.now());
  return pack(current);
}

export function approveAction(
  snapshot: DemoSnapshot,
  actionId: string,
  who: string,
  shownBody?: string,
): SessionResult {
  const current = restore(snapshot);
  current.loop.approve(current.world, actionId, who, shownBody);
  return pack(current);
}

export function rejectAction(snapshot: DemoSnapshot, actionId: string, who: string, reason: string): SessionResult {
  const current = restore(snapshot);
  current.loop.reject(actionId, who, reason);
  return pack(current);
}

export async function playInsurer(snapshot: DemoSnapshot, body: string): Promise<SessionResult> {
  const text = typeof body === "string" ? body.trim() : "";
  if (text === "") throw new Error("The reader could not understand that message. Nothing was changed.");
  const current = restore(snapshot);
  const result = await current.loop.interpret(text, {
    caseId: current.caseId,
    source: "demo-box",
    allowedTexts: [text],
  });
  if (!result.ok || result.event.type === "other") {
    throw new Error("The reader could not understand that message. Nothing was changed.");
  }
  current.world.receiveInsurer(current.caseId, text);
  await current.loop.step(current.world, current.caseId, current.world.now());
  return pack(current);
}

export function editAction(snapshot: DemoSnapshot, actionId: string, body: string): SessionResult {
  const current = restore(snapshot);
  const before = current.loop.actions().find((action) => action.id === actionId)?.draftBody;
  const currentAction = current.loop.actions().find((action) => action.id === actionId);
  const arabic =
    currentAction?.draftBodyAr && (currentAction.toParty === "clinic" || currentAction.toParty === "insurer")
      ? regeneratedArabicDraft(body, current.caseId)
      : currentAction?.draftBodyAr ?? null;
  current.loop.edit(actionId, body, arabic);
  const after = current.loop.actions().find((action) => action.id === actionId)?.draftBody;
  if (before !== body && after !== body) {
    throw new Error("This draft has already been revised twice.");
  }
  return pack(current);
}
