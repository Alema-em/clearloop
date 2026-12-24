import { getRules } from "../domain/rules";
import { loadCases } from "../data/load";
import heroScriptJson from "../sim/scripts/dx-1042.json";

function hourMinute(iso: string | null): string {
  if (!iso) return "time missing";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "time missing";
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export type EventLabel = {
  title: string;
  shortTitle: string;
  source: string;
};

export const RULE_LABELS: Record<string, string> = {
  preauth_submission: "Pre-authorisation submission rule",
  insurer_response_elective_outpatient: "Insurer response rule (elective outpatient)",
  insurer_response_elective_inpatient: "Insurer response rule (elective inpatient)",
  insurer_response_emergency: "Insurer response rule (emergency)",
  written_emergency_approval: "Written emergency approval rule",
  payment_initial: "Payment rule, initial claim",
  payment_resubmission: "Payment rule, resubmission",
  resubmission_window: "Resubmission window rule",
  claims_eclaimlink_only: "Claims channel rule",
  max_two_resubmissions: "Resubmission count rule",
  delay_fee_and_fines: "Delay fee and fines rule",
  info_request_pauses_insurer_clock: "Information request pause rule",
};

export const EVENT_LABELS: Record<string, EventLabel> = {
  order_created: { title: "Physician order recorded", shortTitle: "Order placed", source: "physician order" },
  requirement_requested: { title: "Requirement requested", shortTitle: "Item needed", source: "requirements check" },
  document_provided: { title: "Document provided", shortTitle: "Document sent", source: "document on file" },
  preauth_submitted: { title: "Pre-authorisation submitted", shortTitle: "Submitted", source: "pre-authorisation" },
  insurer_received: { title: "Insurer received the request", shortTitle: "Insurer got it", source: "insurer receipt" },
  info_requested: { title: "Insurer asked for more information", shortTitle: "Asked for summary", source: "insurer message" },
  decision_approved: { title: "Insurer approved", shortTitle: "Approved", source: "insurer decision" },
  decision_denied: { title: "Insurer denied", shortTitle: "Denied", source: "insurer decision" },
  claim_submitted: { title: "Claim submitted", shortTitle: "Claim sent", source: "claim submission" },
  claim_rejected: { title: "Claim rejected", shortTitle: "Claim rejected", source: "claim rejection" },
  resubmitted: { title: "Claim resubmitted", shortTitle: "Resubmitted", source: "claim resubmission" },
  payment_made: { title: "Payment recorded", shortTitle: "Paid", source: "payment record" },
  escalation_sent: { title: "Escalation sent", shortTitle: "Escalated", source: "escalation" },
  human_approved: { title: "Human approved", shortTitle: "Approved", source: "human approval" },
  human_rejected: { title: "Human rejected", shortTitle: "Rejected", source: "human rejection" },
};

export const SOURCE_LABELS: Record<string, string> = {
  "synthetic-fixture": "case file",
  "sim-script": "simulated script",
  "message-reader": "insurer message",
};

const ITEM_LABELS: Record<string, string> = {
  referral_letter: "referral letter",
  insurance_card_copy: "insurance card copy",
  clinical_summary: "clinical summary",
  radiologist_clinical_summary: "radiologist clinical summary",
  receipt_record: "receipt record",
};

const EVIDENCE_TAILS: Record<string, string> = {
  order: "physician order",
  preauth: "pre-authorisation",
  receipt: "insurer receipt",
  card: "insurance card copy",
  referral: "referral letter",
  summary: "clinical summary",
  info: "insurer message",
  decision: "insurer decision",
  claim: "claim submission",
  rejected: "claim rejection",
  resub: "claim resubmission",
  payment: "payment record",
  "other-doc": "document on file",
  "preauth-1": "first pre-authorisation",
  "preauth-2": "second pre-authorisation",
};

export function ruleLabel(ruleId: string): string {
  return RULE_LABELS[ruleId] ?? "Timing rule";
}

export function eventKindLabel(type: string): string {
  return EVENT_LABELS[type]?.title ?? "Case event";
}

export function eventShortTitle(type: string, detailLabel?: string | null): string {
  if (type === "document_provided" && detailLabel) {
    if (detailLabel === "Insurance card copy") return "Card copy";
    if (detailLabel === "Referral letter") return "Referral letter";
    if (/clinical summary/i.test(detailLabel)) return "Summary sent";
    return EVENT_LABELS.document_provided.shortTitle;
  }
  if (type === "info_requested") return "Asked for summary";
  return EVENT_LABELS[type]?.shortTitle ?? "Event";
}

export function sourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? "case record";
}

export function isMachineRef(value: string): boolean {
  return /^(sim|fixture):/.test(value) || /^[a-z0-9]+(?:_[a-z0-9]+)+$/.test(value);
}

export function evidenceChipLabel(
  ref: string,
  event?: { type: string; at: string | null; source: string } | null,
): string {
  if (!isMachineRef(ref) && !ref.startsWith("sim:") && !ref.startsWith("fixture:")) {
    return ref.startsWith("\"") ? ref : `"${ref}"`;
  }
  if (event) return sourceChipLabel(event);
  const tail = ref.split(":").pop() ?? "";
  const named = EVIDENCE_TAILS[tail] ?? "case record";
  return `Source: ${named}`;
}

export function sourceChipLabel(event: {
  type: string;
  at: string | null;
  source: string;
  evidenceRef?: string | null;
}): string {
  if (event.evidenceRef && !event.evidenceRef.startsWith("sim:") && !event.evidenceRef.startsWith("fixture:")) {
    return `"${event.evidenceRef}"`;
  }
  const named = EVENT_LABELS[event.type]?.source ?? sourceLabel(event.source);
  if (event.type === "info_requested" && event.at) {
    return `Source: insurer message at ${hourMinute(event.at)}`;
  }
  if (event.at) return `Source: ${named} at ${hourMinute(event.at)}`;
  return `Source: ${named}`;
}

export function displayReason(text: string): string {
  let next = text;
  const replacements: Array<[string, string]> = [
    ...Object.entries(RULE_LABELS),
    ...Object.entries(EVENT_LABELS).map(([id, label]) => [id, label.source] as [string, string]),
    ...Object.entries(ITEM_LABELS),
    ["synthetic-fixture", SOURCE_LABELS["synthetic-fixture"]],
    ["sim-script", SOURCE_LABELS["sim-script"]],
    ["message-reader", SOURCE_LABELS["message-reader"]],
  ] as Array<[string, string]>;
  replacements.sort((a, b) => b[0].length - a[0].length);
  for (const [id, label] of replacements) {
    next = next.replaceAll(id, label);
  }
  next = next.replace(/\b(?:sim|fixture):[A-Za-z0-9:-]+/g, "the case record");
  next = next.replace(/ \(([a-z0-9:-]+)\)/gi, "");
  return next;
}

export function usedDisplayIds(): {
  ruleIds: string[];
  eventKinds: string[];
  sourceIds: string[];
} {
  const cases = loadCases();
  const eventKinds = new Set<string>();
  const sourceIds = new Set<string>();
  for (const item of cases) {
    for (const event of item.events) {
      eventKinds.add(event.type);
      sourceIds.add(event.source);
    }
  }
  const script = heroScriptJson as {
    scheduled: Array<{ event: { type: string; source: string } }>;
    replies: Array<{ events: Array<{ type: string; source: string }> }>;
  };
  for (const step of script.scheduled) {
    eventKinds.add(step.event.type);
    sourceIds.add(step.event.source);
  }
  for (const reply of script.replies) {
    for (const event of reply.events) {
      eventKinds.add(event.type);
      sourceIds.add(event.source);
    }
  }
  sourceIds.add("message-reader");
  eventKinds.add("info_requested");
  return {
    ruleIds: getRules().map((rule) => rule.id),
    eventKinds: [...eventKinds],
    sourceIds: [...sourceIds],
  };
}
