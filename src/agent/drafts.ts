import type { Case, Finding } from "../domain/types";
import type { DraftRequest } from "./types";

export type DraftContext = {
  caseData: Case;
  itemLabel?: string;
  finding?: Finding;
  proposedItemId?: string;
  evidenceQuote?: string;
};

export interface Drafter {
  draft(action: DraftRequest, context: DraftContext): { subject: string; body: string };
}

const ACCUSATION = /violated|breach|non-compliant|noncompliant/i;

function facts(caseData: Case): string {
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
  draft(action: DraftRequest, context: DraftContext): { subject: string; body: string } {
    const { caseData } = context;
    const lead = facts(caseData);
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
