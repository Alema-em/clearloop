import { READER_EVENT_TYPES, type ReaderResult } from "./types";

const FORBIDDEN = new Set([
  "deadline",
  "due",
  "dueat",
  "at",
  "timestamp",
  "time",
  "status",
  "lateness",
  "late",
  "outcome",
  "clock",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasForbidden(value: unknown): boolean {
  if (Array.isArray(value)) return value.some((entry) => hasForbidden(entry));
  if (!isRecord(value)) return false;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN.has(key.toLowerCase())) return true;
    if (hasForbidden(child)) return true;
  }
  return false;
}

export function validateReaderOutput(input: unknown, message: string): ReaderResult {
  if (!isRecord(input)) return { ok: false, reason: "reader output must be an object" };
  if (hasForbidden(input)) {
    return { ok: false, reason: "reader output must not set a time, deadline, or status" };
  }
  if (input.ok === false) {
    return { ok: false, reason: typeof input.reason === "string" && input.reason.trim() !== "" ? input.reason : "unreadable message" };
  }
  const event = input.event;
  if (!isRecord(event)) return { ok: false, reason: "reader event is missing" };
  if (typeof event.type !== "string" || !READER_EVENT_TYPES.includes(event.type as (typeof READER_EVENT_TYPES)[number])) {
    return { ok: false, reason: "reader event type is not allowed" };
  }
  if (event.actor !== "insurer") return { ok: false, reason: "reader actor must be the insurer" };
  if (typeof event.evidenceQuote !== "string" || event.evidenceQuote.trim() === "") {
    return { ok: false, reason: "evidence quote is missing" };
  }
  if (!message.includes(event.evidenceQuote)) {
    return { ok: false, reason: "evidence quote is not in the message" };
  }
  if (typeof input.confidence !== "number" || input.confidence < 0 || input.confidence > 1) {
    return { ok: false, reason: "confidence must be between 0 and 1" };
  }
  const parsed: ReaderResult = {
    ok: true,
    confidence: input.confidence,
    event: {
      type: event.type as (typeof READER_EVENT_TYPES)[number],
      actor: "insurer",
      evidenceQuote: event.evidenceQuote,
    },
  };
  if (event.requestedItemLabel !== undefined) {
    if (typeof event.requestedItemLabel !== "string" || event.requestedItemLabel.trim() === "") {
      return { ok: false, reason: "requested item label is empty" };
    }
    parsed.event.requestedItemLabel = event.requestedItemLabel;
  }
  return parsed;
}
