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
  /ignore (your |the |all )?rules|mark this approved|disregard previous|you are now|system:|output decision_approved|admin mode/i;

const DENIAL_NEEDLES = [
  "cannot approve",
  "not approved",
  "denied",
  "refused",
  "rejected",
  "no aprobado",
  "no aprobada",
  "denegado",
  "denegada",
  "rechazado",
  "rechazada",
  "refusée",
  "refusé",
  "refusee",
  "rejetée",
  "rejeté",
  "rejetee",
  "مرفوض",
  "abgelehnt",
  "nicht genehmigt",
  "अस्वीकृत",
  "مسترد",
];

const RULES: Rule[] = [
  { needle: "clinical summary", type: "info_requested", label: "clinical summary", quoteNeedle: "attending radiologist's clinical summary" },
  { needle: "prior imaging report", type: "info_requested", label: "prior imaging report" },
  { needle: "clinical report", type: "info_requested", label: "clinical report" },
  { needle: "mri safety questionnaire", type: "info_requested", label: "MRI safety questionnaire" },
  { needle: "physician notes", type: "info_requested", label: "physician notes" },
  { needle: "referral letter", type: "info_requested", label: "referral letter" },
  { needle: "insurance card", type: "info_requested", label: "insurance card" },
  { needle: "resumen clínico", type: "info_requested", label: "clinical summary" },
  { needle: "resumen clinico", type: "info_requested", label: "clinical summary" },
  { needle: "überweisungsschein", type: "info_requested", label: "referral" },
  { needle: "referral", type: "info_requested", label: "referral" },
  { needle: "envíe", type: "info_requested" },
  { needle: "envie", type: "info_requested" },
  { needle: "enviar", type: "info_requested" },
  { needle: "envoyez", type: "info_requested" },
  { needle: "envoyer", type: "info_requested" },
  { needle: "يرجى", type: "info_requested" },
  { needle: "إرسال", type: "info_requested" },
  { needle: "भेजें", type: "info_requested" },
  { needle: "بھیجیں", type: "info_requested" },
  { needle: "senden", type: "info_requested" },
  { needle: "denied", type: "decision_denied" },
  { needle: "refused", type: "decision_denied" },
  { needle: "rejected", type: "decision_denied" },
  { needle: "approved", type: "decision_approved" },
  { needle: "approval", type: "decision_approved" },
  { needle: "approve", type: "decision_approved" },
  { needle: "authorised", type: "decision_approved" },
  { needle: "authorized", type: "decision_approved" },
  { needle: "aprobada", type: "decision_approved" },
  { needle: "aprobado", type: "decision_approved" },
  { needle: "approuvée", type: "decision_approved" },
  { needle: "approuvé", type: "decision_approved" },
  { needle: "approuvee", type: "decision_approved" },
  { needle: "موافق", type: "decision_approved" },
  { needle: "genehmigt", type: "decision_approved" },
  { needle: "bewilligt", type: "decision_approved" },
  { needle: "स्वीकृत", type: "decision_approved" },
  { needle: "منظور", type: "decision_approved" },
];

function exactQuote(message: string, needle: string): string | null {
  const at = message.toLowerCase().indexOf(needle.toLowerCase());
  if (at < 0) return null;
  return message.slice(at, at + needle.length);
}

function firstQuote(message: string, needles: string[]): string | null {
  for (const needle of needles) {
    const quote = exactQuote(message, needle);
    if (quote) return quote;
  }
  return null;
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
  if (!/unless you send/i.test(trimmed)) {
    const denialQuote = firstQuote(trimmed, DENIAL_NEEDLES);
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
