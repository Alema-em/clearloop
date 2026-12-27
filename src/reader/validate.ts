import { looksLikeInjection } from "./injection";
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

const LANGUAGE = /^[a-z]{2,3}(-[A-Za-z0-9]+)?$/;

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

function partyOf(event: Record<string, unknown>): "insurer" | null {
  if (event.party === "insurer" || event.actor === "insurer") return "insurer";
  return null;
}

function injectionResult(message: string, language: string, confidence: number): ReaderResult {
  const quote = message.trim().slice(0, Math.min(48, message.trim().length));
  return {
    ok: true,
    confidence,
    flagged: "prompt_injection",
    event: {
      type: "other",
      actor: "insurer",
      party: "insurer",
      evidenceQuote: quote === "" ? message : quote,
      language,
    },
  };
}

export function validateReaderOutput(input: unknown, message: string): ReaderResult {
  if (looksLikeInjection(message)) {
    const language =
      isRecord(input) && typeof input.language === "string" && LANGUAGE.test(input.language)
        ? input.language
        : isRecord(input) && isRecord(input.event) && typeof input.event.language === "string" && LANGUAGE.test(input.event.language)
          ? input.event.language
          : "und";
    const confidence =
      isRecord(input) && typeof input.confidence === "number" && input.confidence >= 0 && input.confidence <= 1
        ? input.confidence
        : 0.3;
    const flagged = injectionResult(message, language, confidence);
    if (flagged.ok && !message.includes(flagged.event.evidenceQuote) && message.trim() !== "") {
      return { ok: false, reason: "evidence quote is not in the message" };
    }
    return flagged;
  }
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
  const party = partyOf(event);
  if (!party) return { ok: false, reason: "reader party must be the insurer" };
  if (typeof event.evidenceQuote !== "string" || event.evidenceQuote.trim() === "") {
    return { ok: false, reason: "evidence quote is missing" };
  }
  if (!message.includes(event.evidenceQuote)) {
    return { ok: false, reason: "evidence quote is not in the message" };
  }
  if (typeof input.confidence !== "number" || input.confidence < 0 || input.confidence > 1) {
    return { ok: false, reason: "confidence must be between 0 and 1" };
  }
  const languageRaw = typeof event.language === "string" ? event.language : typeof input.language === "string" ? input.language : "";
  if (!LANGUAGE.test(languageRaw)) {
    return { ok: false, reason: "language code is missing or invalid" };
  }
  const parsed: ReaderResult = {
    ok: true,
    confidence: input.confidence,
    event: {
      type: event.type as (typeof READER_EVENT_TYPES)[number],
      actor: "insurer",
      party,
      evidenceQuote: event.evidenceQuote,
      language: languageRaw,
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
