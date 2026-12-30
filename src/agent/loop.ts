import { loadRequirements } from "../data/load";
import { checkCase } from "../domain/check";
import { nextOwner } from "../domain/owner";
import {
  canSubmit,
  hasSubmitOverride,
  proposeRequirementUpdate,
  readinessCheck,
} from "../domain/readiness";
import type { Case, Event, Finding, Party } from "../domain/types";
import { caseSyntheticTexts } from "../reader/guard";
import { readerBlock, readerUse } from "../reader/llm";
import { MockReader } from "../reader/mock";
import type { MessageReader, ReaderContext, ReaderResult } from "../reader/types";
import { senderLabel } from "../sim/sender";
import type { Message } from "../sim/types";
import type { World } from "../sim/world";
import { TemplateDrafter, type Drafter } from "./drafts";
import { drafterUse } from "./llm-drafter";
import {
  compactPlannerInput,
  deterministicPlan,
  LlmPlanner,
  plannerLabel,
  plansAgree,
  validatePlannerOutput,
  type PlannerOutput,
  type PlannerUse,
} from "./planner";
import { languageModelConfigured } from "../reader/config";
import { HUMAN_REVIEW_QUEUE, type ActionKind, type AuditEntry, type ProposedAction, type ReviewQueue } from "./types";

const MAX_REVISIONS = 2;

type LoopState = {
  actions: ProposedAction[];
  auditLog: AuditEntry[];
  seen: Map<string, Set<string>>;
  planKeyByAction: Map<string, string>;
  revisions: Map<string, number>;
  sequence: number;
  lastNow: Date | null;
  readMessages: Set<string>;
  plannerUse: PlannerUse;
  plannerReason: string;
  plannerEvidence: string[];
  lastPlan: PlannerOutput | null;
};

export type LoopSnapshot = {
  actions: ProposedAction[];
  auditLog: AuditEntry[];
  seen: Record<string, string[]>;
  planKeyByAction: Record<string, string>;
  revisions: Record<string, number>;
  sequence: number;
  lastNow: string | null;
  readMessages: string[];
  plannerUse: PlannerUse;
  plannerReason: string;
  plannerEvidence: string[];
  lastPlan: PlannerOutput | null;
};

export type Loop = {
  step(world: World, caseId: string, now: Date): Promise<void>;
  interpret(message: string, context?: ReaderContext): Promise<ReaderResult>;
  approve(world: World, actionId: string, who: string, shownBody?: string): void;
  reject(actionId: string, who: string, reason: string): void;
  edit(actionId: string, newBody: string, newBodyAr?: string | null): void;
  actions(): ProposedAction[];
  audit(): AuditEntry[];
  planner(): { use: PlannerUse; label: string; reason: string; evidenceRefs: string[] };
  snapshot(): LoopSnapshot;
  restore(snapshot: LoopSnapshot): void;
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function parseTime(value: string | null): Date | null {
  if (value === null) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function earliest(events: Event[]): Event | null {
  const timed = events.filter((event) => parseTime(event.at) !== null);
  if (timed.length === 0) return null;
  return timed.reduce((best, event) => {
    const bestTime = parseTime(best.at) as Date;
    const eventTime = parseTime(event.at) as Date;
    return eventTime.getTime() < bestTime.getTime() ? event : best;
  });
}

function hasPreauth(caseData: Case): boolean {
  return caseData.events.some((event) => event.type === "preauth_submitted");
}

function unansweredInfoEvent(caseData: Case): Event | null {
  const submitted = earliest(caseData.events.filter((event) => event.type === "preauth_submitted"));
  const submittedTime = submitted ? parseTime(submitted.at) : null;
  if (!submittedTime) return null;
  for (const request of caseData.events) {
    if (request.type !== "info_requested") continue;
    const requestTime = parseTime(request.at);
    if (!requestTime || requestTime.getTime() < submittedTime.getTime()) continue;
    const itemId = request.detail?.itemId;
    const answered = caseData.events.some((event) => {
      if (event.type !== "document_provided") return false;
      const providedTime = parseTime(event.at);
      if (!providedTime || providedTime.getTime() < requestTime.getTime()) return false;
      if (itemId && event.detail?.itemId !== itemId) return false;
      return true;
    });
    if (!answered) return request;
  }
  return null;
}

function partyOrNull(value: string): Party | null {
  if (value === "patient" || value === "clinic" || value === "insurer" || value === "regulator") {
    return value;
  }
  return null;
}

export function createLoop(
  drafter: Drafter = new TemplateDrafter(),
  reader: MessageReader = new MockReader(),
  planner: LlmPlanner | null = languageModelConfigured() ? new LlmPlanner() : null,
): Loop {
  const state: LoopState = {
    actions: [],
    auditLog: [],
    seen: new Map(),
    planKeyByAction: new Map(),
    revisions: new Map(),
    sequence: 0,
    lastNow: null,
    readMessages: new Set(),
    plannerUse: "rules-fallback",
    plannerReason: "no pass has run yet",
    plannerEvidence: [],
    lastPlan: null,
  };

  function log(at: Date, step: string, detail: string): void {
    state.auditLog.push({ at: at.toISOString(), step, detail });
  }

  function requireNow(): Date {
    if (!state.lastNow) throw new Error("no pass has run yet");
    return state.lastNow;
  }

  function knownPlan(key: string): boolean {
    return [...state.planKeyByAction.values()].includes(key);
  }

  async function addAction(
    now: Date,
    caseData: Case,
    kind: ActionKind,
    toParty: Party | null,
    queue: ReviewQueue | null,
    planKey: string,
    reasonFindingIds: string[],
    evidence: string[],
    itemLabel: string | undefined,
    finding: Finding | undefined,
    proposedItemId: string | undefined,
    evidenceQuote?: string,
  ): Promise<void> {
    if (knownPlan(planKey)) return;
    const revisions = state.revisions.get(planKey) ?? 0;
    if (revisions >= MAX_REVISIONS) {
      log(now, "propose", `revision cap reached for ${planKey}`);
      return;
    }
    state.sequence += 1;
    const id = `${caseData.id}-action-${state.sequence}`;
    const drafted = await drafter.draft(
      { kind, caseId: caseData.id, toParty },
      { caseData, itemLabel, finding, proposedItemId, evidenceQuote },
    );
    const draftedBy = drafterUse(drafter);
    if (draftedBy === "llm") log(now, "draft", "drafter: llm");
    if (draftedBy === "template-fallback") log(now, "draft", "drafter: template-fallback");
    const addressedTo = queue === HUMAN_REVIEW_QUEUE ? "human review" : toParty;
    const action: ProposedAction = {
      id,
      caseId: caseData.id,
      kind,
      toParty,
      queue,
      draftSubject: drafted.subject,
      draftBody: drafted.body,
      draftBodyAr: drafted.bodyAr ?? null,
      reasonFindingIds,
      status: "proposed",
      evidence,
    };
    state.actions.push(action);
    state.planKeyByAction.set(id, planKey);
    log(now, "propose", `${id} ${kind} to ${addressedTo}`);
  }

  async function consultPlanner(caseData: Case, now: Date): Promise<void> {
    const oracle = deterministicPlan(caseData, now, state.actions);
    const input = compactPlannerInput(caseData, now, state.actions);
    if (!planner) {
      state.plannerUse = "rules-fallback";
      state.plannerReason = oracle.reason;
      state.plannerEvidence = oracle.evidenceRefs;
      state.lastPlan = null;
      log(now, "planner", `planner: rules (fallback); ${oracle.reason}; refs ${oracle.evidenceRefs.join(", ") || "none"}`);
      return;
    }
    try {
      const raw = await planner.plan(input);
      const checked = validatePlannerOutput(raw, input);
      if (!checked.ok) {
        state.plannerUse = "rules-fallback";
        state.plannerReason = oracle.reason;
        state.plannerEvidence = oracle.evidenceRefs;
        state.lastPlan = null;
        log(now, "planner", "planner: fallback");
        log(now, "planner", `planner: rules (fallback); ${oracle.reason}; refs ${oracle.evidenceRefs.join(", ") || "none"}`);
        return;
      }
      state.plannerUse = "model";
      state.plannerReason = checked.plan.reason;
      state.plannerEvidence = checked.plan.evidenceRefs;
      state.lastPlan = checked.plan;
      log(
        now,
        "planner",
        `planner: model; ${checked.plan.reason}; refs ${checked.plan.evidenceRefs.join(", ") || "none"}`,
      );
      if (!plansAgree(checked.plan, oracle) && !oracle.submitOnly) {
        log(now, "planner", `planner disagreed with rules: model ${checked.plan.action}, rules ${oracle.action}`);
      }
    } catch {
      state.plannerUse = "rules-fallback";
      state.plannerReason = oracle.reason;
      state.plannerEvidence = oracle.evidenceRefs;
      state.lastPlan = null;
      log(now, "planner", "planner: fallback");
    }
  }

  async function applyModelPlan(caseData: Case, now: Date): Promise<boolean> {
    const plan = state.lastPlan;
    if (!plan || state.plannerUse !== "model") return false;
    const oracle = deterministicPlan(caseData, now, state.actions);
    if (oracle.submitOnly) return false;
    if (plan.action === "wait" || plan.action === "nothing") {
      log(now, "propose", `no action: planner chose ${plan.action}`);
      return true;
    }
    const findings = checkCase(caseData, now);
    const requirements = loadRequirements();
    if (plan.action === "request_item") {
      const readiness = readinessCheck(caseData, requirements);
      const missing =
        readiness.items.find((item) => item.itemId === plan.args.item && item.status === "missing") ??
        readiness.missingByParty.clinic[0] ??
        readiness.missingByParty.patient[0];
      if (!missing) return false;
      await addAction(
        now,
        caseData,
        "request_item",
        missing.heldBy,
        null,
        `request_item:${missing.heldBy}:${missing.itemId}`,
        ["preauth_submission"],
        plan.evidenceRefs,
        missing.label,
        findings.find((finding) => finding.ruleId === "preauth_submission"),
        missing.itemId,
      );
      return true;
    }
    if (plan.action === "draft_status_ask") {
      const party = partyOrNull(plan.args.party ?? "") ?? "clinic";
      const openInfo = unansweredInfoEvent(caseData);
      const missingTime = caseData.events.find((event) => parseTime(event.at) === null);
      await addAction(
        now,
        caseData,
        "follow_up",
        party,
        null,
        missingTime ? "follow_up:clinic:missing_timestamp" : `follow_up:${party}:${plan.args.item ?? "information_request"}`,
        findings[0] ? [findings[0].ruleId] : [],
        plan.evidenceRefs,
        missingTime ? "receipt record" : (openInfo?.detail?.label ?? plan.args.item ?? "information request"),
        findings.find((finding) => finding.ruleId.startsWith("insurer_response")) ?? findings[0],
        missingTime ? "receipt_record" : (plan.args.item ?? openInfo?.detail?.itemId),
        openInfo?.evidenceRef ?? undefined,
      );
      return true;
    }
    if (plan.action === "draft_escalation") {
      const party = partyOrNull(plan.args.party ?? "") ?? "insurer";
      const breach = findings.find(
        (finding) => finding.outcome === "overdue_unverified" || finding.outcome === "late_verified",
      );
      await addAction(
        now,
        caseData,
        "escalate",
        party,
        null,
        `escalate:${party}:${breach?.ruleId ?? "clock"}`,
        breach ? [breach.ruleId] : [],
        plan.evidenceRefs,
        undefined,
        breach,
        undefined,
      );
      return true;
    }
    if (plan.action === "propose_requirement_update") {
      const request = caseData.events.find((event) => event.type === "info_requested");
      if (!request) return false;
      const proposal = proposeRequirementUpdate(caseData, request, requirements);
      if (!proposal) return false;
      await addAction(
        now,
        caseData,
        "propose_requirement_update",
        null,
        HUMAN_REVIEW_QUEUE,
        `propose_requirement_update:${HUMAN_REVIEW_QUEUE}:${proposal.newItem.itemId}`,
        [],
        plan.evidenceRefs,
        proposal.newItem.label,
        undefined,
        proposal.newItem.itemId,
      );
      return true;
    }
    return false;
  }

  async function decide(caseData: Case, now: Date): Promise<void> {
    const findings = checkCase(caseData, now);
    log(
      now,
      "findings",
      findings.map((finding) => `${finding.ruleId}=${finding.outcome}`).join(", ") || "no findings",
    );
    await consultPlanner(caseData, now);
    if (await applyModelPlan(caseData, now)) return;
    if (findings.some((finding) => finding.reason === "events are contradictory")) {
      log(now, "propose", "no action: events are contradictory");
      return;
    }
    const missingTime = caseData.events.find((event) => parseTime(event.at) === null);
    if (missingTime) {
      const finding = findings.find((item) => item.reason.includes("missing timestamp"));
      const key = "follow_up:clinic:missing_timestamp";
      if (knownPlan(key)) {
        log(now, "propose", "no action: missing-timestamp request already on the plan");
        return;
      }
        await addAction(
        now,
        caseData,
        "follow_up",
        "clinic",
        null,
        key,
        finding ? [finding.ruleId] : [],
        missingTime.evidenceRef ? [missingTime.evidenceRef] : [],
        "receipt record",
        finding,
        "receipt_record",
      );
      return;
    }

    const requirements = loadRequirements();
    const openInfo = unansweredInfoEvent(caseData);

    if (!hasPreauth(caseData)) {
      const readiness = readinessCheck(caseData, requirements);
      const missing = readiness.missingByParty.clinic[0] ?? readiness.missingByParty.patient[0];
      if (missing) {
        const key = `request_item:${missing.heldBy}:${missing.itemId}`;
        if (knownPlan(key)) {
          log(now, "propose", "no action: request already on the plan");
          return;
        }
        await addAction(
          now,
          caseData,
          "request_item",
          missing.heldBy,
          null,
          key,
          ["preauth_submission"],
          caseData.events.flatMap((event) => (event.evidenceRef ? [event.evidenceRef] : [])),
          missing.label,
          findings.find((finding) => finding.ruleId === "preauth_submission"),
          missing.itemId,
        );
        return;
      }
      if (canSubmit(readiness, hasSubmitOverride(caseData))) {
        const key = "submit_preauth:clinic";
        if (knownPlan(key)) {
          log(now, "propose", "no action: submission already on the plan");
          return;
        }
        await addAction(
          now,
          caseData,
          "submit_preauth",
          "clinic",
          null,
          key,
          ["preauth_submission"],
          caseData.events.flatMap((event) => (event.evidenceRef ? [event.evidenceRef] : [])),
          undefined,
          findings.find((finding) => finding.ruleId === "preauth_submission"),
          undefined,
        );
        return;
      }
      log(now, "propose", "no action: the file is not ready to submit");
      return;
    }

    if (openInfo) {
      const owner = nextOwner(caseData, now);
      const toParty = partyOrNull(owner.party) ?? "clinic";
      const itemId = openInfo.detail?.itemId ?? "information_request";
      const key = `follow_up:${toParty}:${itemId}`;
      if (knownPlan(key)) {
        log(now, "propose", "no action: follow-up already on the plan");
        return;
      }
      const insurerFinding = findings.find((finding) => finding.ruleId.startsWith("insurer_response"));
      await addAction(
        now,
        caseData,
        "follow_up",
        toParty,
        null,
        key,
        insurerFinding ? [insurerFinding.ruleId] : [],
        openInfo.evidenceRef ? [openInfo.evidenceRef] : [],
        openInfo.detail?.label ?? itemId,
        insurerFinding,
        itemId,
        openInfo.evidenceRef ?? undefined,
      );
      return;
    }

    const breach = findings.find(
      (finding) => finding.outcome === "overdue_unverified" || finding.outcome === "late_verified",
    );
    if (breach && partyOrNull(breach.ownerParty)) {
      const toParty = partyOrNull(breach.ownerParty) as Party;
      const key = `escalate:${toParty}:${breach.ruleId}`;
      if (knownPlan(key)) {
        log(now, "propose", "no action: escalation already on the plan");
        return;
      }
      await addAction(
        now,
        caseData,
        "escalate",
        toParty,
        null,
        key,
        [breach.ruleId],
        breach.evidenceRefs,
        undefined,
        breach,
        undefined,
      );
      return;
    }

    for (const request of caseData.events.filter((event) => event.type === "info_requested")) {
      const proposal = proposeRequirementUpdate(caseData, request, requirements);
      if (!proposal) continue;
      const key = `propose_requirement_update:${HUMAN_REVIEW_QUEUE}:${proposal.newItem.itemId}`;
      if (knownPlan(key)) {
        log(now, "propose", "no action: requirements proposal already on the plan");
        return;
      }
      await addAction(
        now,
        caseData,
        "propose_requirement_update",
        null,
        HUMAN_REVIEW_QUEUE,
        key,
        breach ? [breach.ruleId] : [],
        proposal.evidenceRef ? [proposal.evidenceRef] : [],
        proposal.newItem.label,
        undefined,
        proposal.newItem.itemId,
      );
      return;
    }

    log(now, "propose", "no action");
  }

  function itemIdFor(label: string): string {
    return label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  }

  async function readInsurerMessages(world: World, caseId: string, now: Date): Promise<string[]> {
    const notes: string[] = [];
    const caseData = world.getCase(caseId);
    const context: ReaderContext = {
      caseId,
      source: "synthetic-case",
      allowedTexts: caseSyntheticTexts({
        events: caseData.events,
        inboxBodies: world.inbox().filter((item) => item.caseId === caseId).map((item) => item.body),
      }),
    };
    for (const message of world.inbox()) {
      if (message.caseId !== caseId || message.from !== "insurer") continue;
      if (state.readMessages.has(message.id)) continue;
      state.readMessages.add(message.id);
      const result = await reader.read(message.body, context);
      if (readerUse(reader) === "blocked" || readerBlock(reader)) {
        log(now, "read", "blocked: not synthetic");
      }
      log(now, "read", `reader: ${readerUse(reader)}`);
      if (!result.ok) {
        notes.push(`${message.id} unreadable: ${result.reason}`);
        continue;
      }
      if (result.event.type === "other") {
        notes.push(`${message.id} read as other`);
        continue;
      }
      const label = result.event.requestedItemLabel;
      const arrived = message.receivedAt ? Date.parse(message.receivedAt) : Number.NaN;
      const at =
        !Number.isNaN(arrived) && arrived <= now.getTime() ? new Date(arrived).toISOString() : now.toISOString();
      world.record({
        id: `read-${message.id}`,
        caseId,
        type: result.event.type,
        actor: "insurer",
        at,
        source: "message-reader",
        evidenceRef: result.event.evidenceQuote,
        provenance: "synthetic",
        detail: {
          label,
          itemId: label ? itemIdFor(label) : undefined,
          text: message.body,
        },
      });
      notes.push(`${message.id} read as ${result.event.type}`);
    }
    return notes;
  }

  function findAction(actionId: string): ProposedAction {
    const action = state.actions.find((item) => item.id === actionId);
    if (!action) throw new Error(`unknown action ${actionId}`);
    return action;
  }

  return {
    interpret(message, context) {
      return reader.read(message, context);
    },

    async step(world, caseId, now) {
      state.lastNow = new Date(now.getTime());
      const readNotes = await readInsurerMessages(world, caseId, now);
      const caseData = world.getCase(caseId);
      const seen = state.seen.get(caseId) ?? new Set<string>();
      const fresh = caseData.events.filter((event) => !seen.has(event.id));
      for (const event of caseData.events) seen.add(event.id);
      state.seen.set(caseId, seen);
      const sensed = fresh.length === 0 ? "no new events" : `new events: ${fresh.map((event) => event.id).join(", ")}`;
      log(now, "sense", readNotes.length === 0 ? sensed : `${sensed}; ${readNotes.join("; ")}`);
      const before = state.actions.length;
      await decide(caseData, now);
      if (state.actions.length === before) {
        const last = state.auditLog[state.auditLog.length - 1];
        if (last?.step !== "propose") log(now, "propose", "no action");
      }
    },

    approve(world, actionId, who, shownBody) {
      if (typeof who !== "string" || who.trim() === "") throw new Error("approver is required");
      const action = findAction(actionId);
      if (action.status !== "proposed") throw new Error(`action ${actionId} is ${action.status}`);
      if (typeof shownBody === "string" && shownBody.trim() !== "") {
        action.draftBody = shownBody;
      }
      if (action.queue === HUMAN_REVIEW_QUEUE) {
        action.status = "accepted";
        log(requireNow(), "approve", `${who.trim()} accepted for review: ${actionId}`);
        return;
      }
      if (action.toParty === null) throw new Error(`action ${actionId} has no recipient`);
      const message: Message = {
        id: action.id,
        caseId: action.caseId,
        from: "agent",
        to: action.toParty,
        channel: "simulated",
        subject: action.draftSubject,
        body: action.draftBody,
        approvedBy: who.trim(),
      };
      world.send(message);
      action.status = "sent";
      log(requireNow(), "approve", `${who.trim()} approved ${actionId}: ${action.draftBody}`);
      log(requireNow(), "sent", `${senderLabel("agent")} sent ${actionId} to ${action.toParty}`);
    },

    reject(actionId, who, reason) {
      if (typeof who !== "string" || who.trim() === "") throw new Error("approver is required");
      const action = findAction(actionId);
      if (action.status !== "proposed") throw new Error(`action ${actionId} is ${action.status}`);
      action.status = "rejected";
      log(requireNow(), "reject", `${who.trim()} rejected ${actionId}: ${reason}`);
    },

    edit(actionId, newBody, newBodyAr) {
      const action = findAction(actionId);
      if (action.status !== "proposed") throw new Error(`action ${actionId} is ${action.status}`);
      const key = state.planKeyByAction.get(actionId);
      if (!key) throw new Error(`action ${actionId} has no plan`);
      const count = state.revisions.get(key) ?? 0;
      if (count >= MAX_REVISIONS) {
        log(requireNow(), "edit", `revision cap reached for ${actionId}`);
        return;
      }
      state.revisions.set(key, count + 1);
      action.draftBody = newBody;
      if (newBodyAr !== undefined) action.draftBodyAr = newBodyAr;
      action.status = "proposed";
      log(requireNow(), "edit", `${actionId} revised (${count + 1})`);
    },

    actions() {
      return clone(state.actions);
    },

    audit() {
      return clone(state.auditLog);
    },

    planner() {
      return {
        use: state.plannerUse,
        label: plannerLabel(state.plannerUse),
        reason: state.plannerReason,
        evidenceRefs: [...state.plannerEvidence],
      };
    },

    snapshot() {
      const seen: Record<string, string[]> = {};
      for (const [caseId, ids] of state.seen) seen[caseId] = [...ids];
      return {
        actions: clone(state.actions),
        auditLog: clone(state.auditLog),
        seen,
        planKeyByAction: Object.fromEntries(state.planKeyByAction),
        revisions: Object.fromEntries(state.revisions),
        sequence: state.sequence,
        lastNow: state.lastNow ? state.lastNow.toISOString() : null,
        readMessages: [...state.readMessages],
        plannerUse: state.plannerUse,
        plannerReason: state.plannerReason,
        plannerEvidence: [...state.plannerEvidence],
        lastPlan: state.lastPlan ? clone(state.lastPlan) : null,
      };
    },

    restore(snapshot) {
      state.actions = clone(snapshot.actions);
      state.auditLog = clone(snapshot.auditLog);
      state.seen = new Map(Object.entries(snapshot.seen).map(([caseId, ids]) => [caseId, new Set(ids)]));
      state.planKeyByAction = new Map(Object.entries(snapshot.planKeyByAction));
      state.revisions = new Map(Object.entries(snapshot.revisions));
      state.sequence = snapshot.sequence;
      state.lastNow = snapshot.lastNow ? new Date(snapshot.lastNow) : null;
      state.readMessages = new Set(snapshot.readMessages);
      state.plannerUse = snapshot.plannerUse;
      state.plannerReason = snapshot.plannerReason;
      state.plannerEvidence = [...snapshot.plannerEvidence];
      state.lastPlan = snapshot.lastPlan ? clone(snapshot.lastPlan) : null;
    },
  };
}
