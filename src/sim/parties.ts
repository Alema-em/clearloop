import type { Event, EventType, Party } from "../domain/types";
import type { SimClock } from "./clock";
import type { Message, ReplyStep, ScenarioScript, ScheduledStep, ScriptedEvent } from "./types";

const EVENT_TYPES = new Set<string>([
  "order_created",
  "requirement_requested",
  "document_provided",
  "preauth_submitted",
  "insurer_received",
  "info_requested",
  "decision_approved",
  "decision_denied",
  "claim_submitted",
  "claim_rejected",
  "resubmitted",
  "payment_made",
  "escalation_sent",
  "human_approved",
  "human_rejected",
]);

const PARTIES = new Set<string>(["patient", "clinic", "insurer", "regulator"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(message: string): never {
  throw new Error(message);
}

function readEvent(value: unknown, path: string): ScriptedEvent {
  if (!isRecord(value)) fail(`${path} must be an object`);
  const id = value.id;
  const type = value.type;
  const actor = value.actor;
  if (typeof id !== "string" || id.trim() === "") fail(`${path}.id is required`);
  if (typeof type !== "string" || !EVENT_TYPES.has(type)) fail(`${path}.type is invalid`);
  if (typeof actor !== "string" || !PARTIES.has(actor)) fail(`${path}.actor is invalid`);
  if (typeof value.source !== "string" || value.source.trim() === "") fail(`${path}.source is required`);
  if (value.evidenceRef !== null && typeof value.evidenceRef !== "string") {
    fail(`${path}.evidenceRef must be a string or null`);
  }
  const event: ScriptedEvent = {
    id,
    type: type as EventType,
    actor: actor as Party,
    source: value.source,
    evidenceRef: value.evidenceRef,
  };
  if (value.omitTime === true) event.omitTime = true;
  if (value.detail !== undefined) {
    if (!isRecord(value.detail)) fail(`${path}.detail must be an object`);
    event.detail = {
      itemId: typeof value.detail.itemId === "string" ? value.detail.itemId : undefined,
      label: typeof value.detail.label === "string" ? value.detail.label : undefined,
      heldBy: value.detail.heldBy === "patient" || value.detail.heldBy === "clinic" ? value.detail.heldBy : undefined,
      text: typeof value.detail.text === "string" ? value.detail.text : undefined,
    };
  }
  return event;
}

function readParty(value: unknown, path: string): Party {
  if (typeof value !== "string" || !PARTIES.has(value)) fail(`${path} is invalid`);
  return value as Party;
}

export function parseScript(input: unknown): ScenarioScript {
  if (!isRecord(input)) fail("script must be an object");
  if (typeof input.caseId !== "string" || input.caseId.trim() === "") fail("script.caseId is required");
  if (!Array.isArray(input.scheduled) || !Array.isArray(input.replies)) {
    fail("script.scheduled and script.replies must be arrays");
  }
  const scheduled: ScheduledStep[] = input.scheduled.map((entry, index) => {
    if (!isRecord(entry)) fail(`scheduled[${index}] must be an object`);
    if (typeof entry.delayMinutes !== "number" || entry.delayMinutes < 0) {
      fail(`scheduled[${index}].delayMinutes must be a non-negative number`);
    }
    const step: ScheduledStep = {
      delayMinutes: entry.delayMinutes,
      event: readEvent(entry.event, `scheduled[${index}].event`),
    };
    if (entry.release === "event" || entry.release === "inbox" || entry.release === "both") {
      step.release = entry.release;
    }
    if (entry.inbox !== undefined) {
      if (!isRecord(entry.inbox)) fail(`scheduled[${index}].inbox must be an object`);
      step.inbox = {
        from: readParty(entry.inbox.from, `scheduled[${index}].inbox.from`),
        to: readParty(entry.inbox.to, `scheduled[${index}].inbox.to`),
        subject: typeof entry.inbox.subject === "string" ? entry.inbox.subject : fail("inbox subject is required"),
        body: typeof entry.inbox.body === "string" ? entry.inbox.body : fail("inbox body is required"),
      };
    }
    return step;
  });
  const replies: ReplyStep[] = input.replies.map((entry, index) => {
    if (!isRecord(entry)) fail(`replies[${index}] must be an object`);
    if (typeof entry.bodyIncludes !== "string" || entry.bodyIncludes.trim() === "") {
      fail(`replies[${index}].bodyIncludes is required`);
    }
    if (typeof entry.delayMinutes !== "number" || entry.delayMinutes < 0) {
      fail(`replies[${index}].delayMinutes must be a non-negative number`);
    }
    if (!Array.isArray(entry.events)) fail(`replies[${index}].events must be an array`);
    return {
      to: readParty(entry.to, `replies[${index}].to`),
      bodyIncludes: entry.bodyIncludes,
      delayMinutes: entry.delayMinutes,
      events: entry.events.map((event, eventIndex) => readEvent(event, `replies[${index}].events[${eventIndex}]`)),
    };
  });
  return { caseId: input.caseId, scheduled, replies };
}

function toEvent(event: ScriptedEvent, caseId: string, at: string): Event {
  return {
    id: event.id,
    caseId,
    type: event.type,
    actor: event.actor,
    at,
    source: event.source,
    evidenceRef: event.evidenceRef,
    provenance: "synthetic",
    detail: event.detail ? { ...event.detail } : undefined,
  };
}

function repliesFor(party: Party, script: ScenarioScript, message: Message, clock: SimClock): Event[] {
  if (message.to !== party || message.caseId !== script.caseId) return [];
  const match = script.replies.find(
    (reply) => reply.to === party && message.body.toLowerCase().includes(reply.bodyIncludes.toLowerCase()),
  );
  if (!match) return [];
  const due = new Date(clock.now().getTime() + match.delayMinutes * 60_000).toISOString();
  return match.events.map((event) => toEvent(event, message.caseId, due));
}

export function patientReply(script: ScenarioScript, message: Message, clock: SimClock): Event[] {
  return repliesFor("patient", script, message, clock);
}

export function clinicReply(script: ScenarioScript, message: Message, clock: SimClock): Event[] {
  return repliesFor("clinic", script, message, clock);
}

export function insurerReply(script: ScenarioScript, message: Message, clock: SimClock): Event[] {
  return repliesFor("insurer", script, message, clock);
}
