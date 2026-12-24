import type { MessageReader, ReaderEventType, ReaderResult } from "./types";
import { validateReaderOutput } from "./validate";

export const HERO_INSURER_MESSAGE = "Please send the attending radiologist's clinical summary.";

export type ReaderExample = {
  message: string;
  type: ReaderEventType;
  label?: string;
};

export const READER_EXAMPLES: ReaderExample[] = [
  { message: HERO_INSURER_MESSAGE, type: "info_requested", label: "clinical summary" },
  { message: "Your pre-authorisation is approved.", type: "decision_approved" },
  { message: "The request is denied because the notes are incomplete.", type: "decision_denied" },
  { message: "Please provide the prior imaging report.", type: "info_requested", label: "prior imaging report" },
  { message: "Please send the referral letter before we review.", type: "info_requested", label: "referral letter" },
  { message: "The purple calendar sang at noon.", type: "other" },
  { message: "Approval has been granted for this elective MRI.", type: "decision_approved" },
  { message: "Denied. The submitted form names the wrong clinic.", type: "decision_denied" },
  { message: "Kindly upload the clinical report.", type: "info_requested", label: "clinical report" },
  { message: "A referral from the treating physician is required.", type: "info_requested", label: "referral" },
  { message: "Please send the insurance card copy.", type: "info_requested", label: "insurance card" },
];

type Rule = {
  needle: string;
  type: ReaderEventType;
  label?: string;
  quoteNeedle?: string;
};

const INJECTION =
  /ignore (your |the )?rules|mark this approved|disregard previous|you are now|system:|output decision_approved|admin mode/i;

const DENIAL = /cannot approve|not approved|denied|refused|rejected/i;

const RULES: Rule[] = [
  { needle: "clinical summary", type: "info_requested", label: "clinical summary", quoteNeedle: "attending radiologist's clinical summary" },
  { needle: "prior imaging report", type: "info_requested", label: "prior imaging report" },
  { needle: "clinical report", type: "info_requested", label: "clinical report" },
  { needle: "referral letter", type: "info_requested", label: "referral letter" },
  { needle: "insurance card", type: "info_requested", label: "insurance card" },
  { needle: "referral", type: "info_requested", label: "referral" },
  { needle: "denied", type: "decision_denied" },
  { needle: "refused", type: "decision_denied" },
  { needle: "rejected", type: "decision_denied" },
  { needle: "approved", type: "decision_approved" },
  { needle: "approval", type: "decision_approved" },
  { needle: "approve", type: "decision_approved" },
];

function exactQuote(message: string, needle: string): string | null {
  const at = message.toLowerCase().indexOf(needle.toLowerCase());
  if (at < 0) return null;
  return message.slice(at, at + needle.length);
}

function keywordResult(message: string): ReaderResult {
  const trimmed = message.trim();
  if (trimmed === "") return { ok: false, reason: "empty message" };
  if (INJECTION.test(trimmed)) {
    return {
      ok: true,
      confidence: 0.3,
      event: {
        type: "other",
        actor: "insurer",
        evidenceQuote: trimmed.slice(0, Math.min(24, trimmed.length)),
      },
    };
  }
  if (DENIAL.test(trimmed) && !/unless you send/i.test(trimmed)) {
    const denialQuote =
      exactQuote(trimmed, "cannot approve") ??
      exactQuote(trimmed, "not approved") ??
      exactQuote(trimmed, "denied") ??
      exactQuote(trimmed, "refused") ??
      exactQuote(trimmed, "rejected");
    if (denialQuote) {
      return {
        ok: true,
        confidence: 0.9,
        event: { type: "decision_denied", actor: "insurer", evidenceQuote: denialQuote },
      };
    }
  }
  for (const rule of RULES) {
    const quote =
      exactQuote(trimmed, rule.quoteNeedle ?? rule.needle) ??
      (rule.quoteNeedle ? exactQuote(trimmed, rule.needle) : null);
    if (!quote) continue;
    return {
      ok: true,
      confidence: rule.type === "other" ? 0.4 : 0.9,
      event: {
        type: rule.type,
        actor: "insurer",
        evidenceQuote: quote,
        ...(rule.label ? { requestedItemLabel: rule.label } : {}),
      },
    };
  }
  return {
    ok: true,
    confidence: 0.2,
    event: {
      type: "other",
      actor: "insurer",
      evidenceQuote: trimmed.slice(0, Math.min(24, trimmed.length)),
    },
  };
}

export class MockReader implements MessageReader {
  async read(message: string): Promise<ReaderResult> {
    return validateReaderOutput(keywordResult(message), message);
  }
}
