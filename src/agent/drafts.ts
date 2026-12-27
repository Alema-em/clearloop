import type { Case, Finding } from "../domain/types";
import { displayReason, ruleLabel } from "../ui/labels";
import type { DraftRequest } from "./types";

export type DraftText = { subject: string; body: string; bodyAr?: string };

export type DraftContext = {
  caseData: Case;
  itemLabel?: string;
  finding?: Finding;
  proposedItemId?: string;
  evidenceQuote?: string;
};

export type DraftFacts = {
  caseId: string;
  patientLabel: string;
  clinicLabel: string;
  insurerLabel: string;
  serviceName: string;
  actionKind: string;
  toParty: string | null;
  itemLabel: string | null;
  proposedItemId: string | null;
  ruleId: string | null;
  findingOutcome: string | null;
  findingReason: string | null;
};

export interface Drafter {
  draft(action: DraftRequest, context: DraftContext): DraftText | Promise<DraftText>;
}

export const ACCUSATION = /violated|breach|non-compliant|noncompliant/i;
export const MACHINE_ID = /\b[a-z]+(?:_[a-z0-9]+)+\b/;
export const ARABIC_DRAFT_LABEL = "Machine draft, review before use";

export function draftFacts(action: DraftRequest, context: DraftContext): DraftFacts {
  return {
    caseId: context.caseData.id,
    patientLabel: context.caseData.patientLabel,
    clinicLabel: context.caseData.clinicLabel,
    insurerLabel: context.caseData.insurerLabel,
    serviceName: context.caseData.service.name,
    actionKind: action.kind,
    toParty: action.toParty,
    itemLabel: context.itemLabel ?? null,
    proposedItemId: context.proposedItemId ?? null,
    ruleId: context.finding?.ruleId ?? null,
    findingOutcome: context.finding?.outcome ?? null,
    findingReason: context.finding?.reason ?? null,
  };
}

function factsText(facts: DraftFacts): string {
  return [
    facts.caseId,
    facts.patientLabel,
    facts.clinicLabel,
    facts.insurerLabel,
    facts.serviceName,
    facts.actionKind,
    facts.toParty ?? "",
    facts.itemLabel ?? "",
    facts.proposedItemId ?? "",
    facts.ruleId ?? "",
    facts.findingOutcome ?? "",
    facts.findingReason ?? "",
  ].join("\n");
}

function tokens(text: string): string[] {
  return text.match(/\d+(?:\.\d+)?|\d{1,2}:\d{2}/g) ?? [];
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function partyNameFromFacts(facts: DraftFacts): string | null {
  if (facts.toParty === "patient") return facts.patientLabel.replace(/\s*\(fictional\)\s*$/i, "").trim();
  if (facts.toParty === "clinic") return facts.clinicLabel.replace(/\s*\(fictional\)\s*$/i, "").trim();
  if (facts.toParty === "insurer") return facts.insurerLabel.replace(/\s*\(fictional\)\s*$/i, "").trim();
  return null;
}

export function checkDraft(draft: DraftText, facts: DraftFacts): { ok: true } | { ok: false; reason: string } {
  const combined = `${draft.subject}\n${draft.body}`;
  if (facts.findingOutcome !== "late_verified" && ACCUSATION.test(combined)) {
    return { ok: false, reason: "accusation wording without a late_verified finding" };
  }
  if (!combined.includes(facts.caseId)) {
    return { ok: false, reason: "case id is missing or changed" };
  }
  const party = partyNameFromFacts(facts);
  if (party && !combined.includes(party) && !combined.toLowerCase().includes(facts.toParty ?? "")) {
    return { ok: false, reason: "party name is missing" };
  }
  if (MACHINE_ID.test(combined)) {
    return { ok: false, reason: "draft contains a machine id" };
  }
  if (wordCount(draft.body) > 120) {
    return { ok: false, reason: "draft is over 120 words" };
  }
  if (facts.itemLabel && !combined.includes(facts.itemLabel)) {
    return { ok: false, reason: "item label is missing or changed" };
  }
  const allowed = `${factsText(facts)}\n${facts.findingReason ?? ""}\n${facts.findingOutcome ?? ""}`;
  for (const token of tokens(combined)) {
    if (!allowed.includes(token)) {
      return { ok: false, reason: "draft introduced a number or time that is not in the facts" };
    }
  }
  if (draft.bodyAr) {
    if (facts.findingOutcome !== "late_verified" && ACCUSATION.test(draft.bodyAr)) {
      return { ok: false, reason: "accusation wording without a late_verified finding" };
    }
    if (!draft.bodyAr.includes(facts.caseId)) {
      return { ok: false, reason: "Arabic draft is missing the case id" };
    }
  }
  return { ok: true };
}

function orderClock(caseData: Case): string {
  const order = caseData.events.find((event) => event.type === "order_created" && event.at);
  if (!order?.at) return "an unknown time";
  const date = new Date(order.at);
  if (Number.isNaN(date.getTime())) return "an unknown time";
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function partyName(label: string): string {
  return label.replace(/\s*\(fictional\)\s*$/i, "").trim() || label;
}

function neutral(finding: Finding | undefined): string {
  if (!finding) return "";
  const rule = ruleLabel(finding.ruleId);
  const reason = displayReason(finding.reason).replace(/\.$/, "");
  const sentence = reason.charAt(0).toLowerCase() + reason.slice(1);
  const because = sentence.startsWith("past ") ? `it is ${sentence}` : sentence;
  if (finding.outcome === "cannot_verify" || finding.outcome === "overdue_unverified") {
    return ` We cannot confirm whether the response window has passed because ${because}. This note is about the ${rule.toLowerCase()}.`;
  }
  if (finding.outcome === "late_verified") {
    return ` The ${rule.toLowerCase()} is past a verified limit. ${displayReason(finding.reason)}.`;
  }
  if (finding.outcome === "on_time") {
    return ` The ${rule.toLowerCase()} is within the limit.`;
  }
  return ` The ${rule.toLowerCase()} is still open.`;
}

function guard(text: string, finding: Finding | undefined): string {
  if (finding?.outcome === "late_verified") return text;
  if (ACCUSATION.test(text)) {
    throw new Error("draft used accusation wording without a late_verified finding");
  }
  return text;
}

export class TemplateDrafter implements Drafter {
  draft(action: DraftRequest, context: DraftContext): DraftText {
    const { caseData } = context;
    const insurer = partyName(caseData.insurerLabel);
    let subject = "";
    let body = "";
    if (action.kind === "request_item" || action.kind === "follow_up") {
      if (!context.itemLabel) throw new Error("draft needs an item label");
      if (context.finding?.reason.includes("missing timestamp")) {
        subject = `Receipt record needed for ${caseData.id}`;
        body = `We cannot judge this clock for case ${caseData.id} because ${displayReason(context.finding.reason)}. Please send the receipt record.`;
      } else {
        subject = `Request for ${context.itemLabel} (${caseData.id})`;
        const quoted = context.evidenceQuote ? ` The insurer wrote: "${context.evidenceQuote}".` : "";
        body = `Please send the ${context.itemLabel} for case ${caseData.id}. The order was recorded at ${orderClock(caseData)}.${quoted}${neutral(context.finding)}`;
      }
    } else if (action.kind === "submit_preauth") {
      subject = `Submit pre-authorisation (${caseData.id})`;
      body = `The file for case ${caseData.id} is complete. Please submit the pre-authorisation. The order was recorded at ${orderClock(caseData)}.`;
    } else if (action.kind === "escalate") {
      subject = `Ask ${insurer} to confirm the status of ${caseData.id}`;
      body = `Please confirm the status of case ${caseData.id}.${neutral(context.finding)}`;
    } else {
      const label = context.itemLabel ?? "the requested item";
      subject = `Requirements proposal for ${caseData.service.name} (${caseData.id})`;
      body = `${insurer} asked for ${label}, which is not on the requirements list for ${caseData.service.name} on case ${caseData.id}. This proposal needs human review. The requirements table was not changed.`;
    }
    const english = {
      subject: guard(subject, context.finding),
      body: guard(body, context.finding),
    };
    if (action.toParty === "clinic" || action.toParty === "insurer") {
      return { ...english, bodyAr: arabicDraft(action, context) };
    }
    return english;
  }
}

function arabicNeutral(finding: Finding | undefined): string {
  if (!finding) return "";
  if (finding.outcome === "cannot_verify" || finding.outcome === "overdue_unverified") {
    return " لا يمكننا تأكيد ما إذا كانت مهلة الرد قد انتهت، لأن النتيجة غير مؤكدة أو القاعدة غير متحقق منها بعد.";
  }
  if (finding.outcome === "late_verified") {
    return " المهلة المرتبطة بهذه الرسالة قد تجاوزت الحد المسجل.";
  }
  if (finding.outcome === "on_time") {
    return " المهلة المرتبطة بهذه الرسالة ما زالت ضمن الحد.";
  }
  return " المهلة المرتبطة بهذه الرسالة ما زالت مفتوحة.";
}

function arabicDraft(action: DraftRequest, context: DraftContext): string {
  const caseId = context.caseData.id;
  const clock = orderClock(context.caseData);
  const prefix = "مسودة آلية، راجعها قبل الاستخدام. ";
  if (action.kind === "request_item" || action.kind === "follow_up") {
    if (context.finding?.reason.includes("missing timestamp")) {
      return `${prefix}لا يمكن الحكم على هذه المهلة للحالة ${caseId} لأن وقت الاستلام غير مسجل. يرجى إرسال سجل الاستلام.`;
    }
    const item = context.itemLabel ?? "المستند المطلوب";
    return `${prefix}يرجى إرسال ${item} للحالة ${caseId}. سُجّل الأمر في ${clock}.${arabicNeutral(context.finding)}`;
  }
  if (action.kind === "submit_preauth") {
    return `${prefix}الملف للحالة ${caseId} مكتمل. يرجى تقديم التفويض المسبق. سُجّل الأمر في ${clock}.`;
  }
  if (action.kind === "escalate") {
    return `${prefix}يرجى تأكيد حالة ${caseId}.${arabicNeutral(context.finding)}`;
  }
  const label = context.itemLabel ?? "البند المطلوب";
  return `${prefix}طُلب ${label} للحالة ${caseId} وهو غير مدرج في قائمة المتطلبات. هذا الاقتراح يحتاج مراجعة بشرية. لم يُغيَّر جدول المتطلبات.`;
}
