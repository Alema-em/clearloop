import type { Case, Finding } from "../domain/types";
import type { DraftRequest } from "./types";

export type DraftText = { subject: string; body: string };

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

export function checkDraft(draft: DraftText, facts: DraftFacts): { ok: true } | { ok: false; reason: string } {
  const combined = `${draft.subject}\n${draft.body}`;
  if (facts.findingOutcome !== "late_verified" && ACCUSATION.test(combined)) {
    return { ok: false, reason: "accusation wording without a late_verified finding" };
  }
  if (!combined.includes(facts.caseId)) {
    return { ok: false, reason: "case id is missing or changed" };
  }
  if (facts.itemLabel && !combined.includes(facts.itemLabel)) {
    return { ok: false, reason: "item label is missing or changed" };
  }
  const allowed = factsText(facts);
  for (const token of tokens(combined)) {
    if (!allowed.includes(token)) {
      return { ok: false, reason: "draft introduced a number or time that is not in the facts" };
    }
  }
  return { ok: true };
}

function factsLine(caseData: Case): string {
  return `Simulated data. Case ${caseData.id}, patient ${caseData.patientLabel}, clinic ${caseData.clinicLabel}, insurer ${caseData.insurerLabel}, service ${caseData.service.name}.`;
}

function orderTime(caseData: Case): string {
  const order = caseData.events.find((event) => event.type === "order_created" && event.at);
  return order?.at ?? "unknown";
}

function neutral(finding: Finding | undefined): string {
  if (!finding) return "";
  if (finding.outcome === "cannot_verify" || finding.outcome === "overdue_unverified") {
    const reason = finding.reason.replace(/\.$/, "");
    const sentence = reason.charAt(0).toLowerCase() + reason.slice(1);
    return ` We cannot confirm whether the response window has passed because ${sentence}. Rule ${finding.ruleId}.`;
  }
  if (finding.outcome === "late_verified") {
    return ` Rule ${finding.ruleId} is past a verified limit. ${finding.reason}.`;
  }
  if (finding.outcome === "on_time") {
    return ` Rule ${finding.ruleId} is within the limit.`;
  }
  return ` Rule ${finding.ruleId} outcome is ${finding.outcome}.`;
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
    const lead = factsLine(caseData);
    let subject = "";
    let body = "";
    if (action.kind === "request_item" || action.kind === "follow_up") {
      if (!context.itemLabel) throw new Error("draft needs an item label");
      if (context.finding?.reason.includes("missing timestamp")) {
        subject = `Receipt record needed (${caseData.id})`;
        body = `${lead} We cannot judge this clock because ${context.finding.reason}. Please send the receipt record.`;
      } else {
        subject = `Request for ${context.itemLabel} (${caseData.id})`;
        const quoted = context.evidenceQuote ? ` The insurer wrote: "${context.evidenceQuote}".` : "";
        body = `${lead} Please send the ${context.itemLabel}. Order recorded at ${orderTime(caseData)}.${quoted}${neutral(context.finding)}`;
      }
    } else if (action.kind === "submit_preauth") {
      subject = `Submit pre-authorisation (${caseData.id})`;
      body = `${lead} The file is complete. Please submit the pre-authorisation. Order recorded at ${orderTime(caseData)}.`;
    } else if (action.kind === "escalate") {
      subject = `Review requested (${caseData.id})`;
      body = `${lead}${neutral(context.finding)}`;
    } else {
      const label = context.itemLabel ?? context.proposedItemId ?? "the requested item";
      subject = `Requirements proposal for ${caseData.service.name} (${caseData.id})`;
      body = `${lead} ${caseData.insurerLabel} asked for ${label} (${context.proposedItemId ?? "unknown item"}), which is not on the requirements list for ${caseData.service.name}. This proposal needs human review. The requirements table was not changed.`;
    }
    return {
      subject: guard(subject, context.finding),
      body: guard(body, context.finding),
    };
  }
}
