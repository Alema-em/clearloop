import type { FindingOutcome } from "../domain/types";
import { outcomeBadge, partyLabel } from "./badges";
import { displayReason, eventKindLabel, eventShortTitle, ruleLabel } from "./labels";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export type DisplayFinding = {
  ruleId: string;
  outcome: FindingOutcome;
  reason: string;
  ownerParty: string;
  unverified: boolean;
  dueAt: string | null;
};

export type DisplayEvent = {
  id: string;
  type: string;
  actor: string;
  at: string | null;
  evidenceRef: string | null;
  detailLabel: string | null;
};

const CLOCK_LIMITS: Record<string, string> = {
  preauth_submission: "1 h",
  insurer_response_elective_outpatient: "6 h",
  insurer_response_elective_inpatient: "24 h",
  insurer_response_emergency: "Immediate",
  written_emergency_approval: "24 h",
  payment_initial: "45 days",
  payment_resubmission: "30 days",
  resubmission_window: "21 days",
};

const CLOCK_NAMES: Record<string, string> = {
  preauth_submission: "Pre-authorisation submission",
  insurer_response_elective_outpatient: "Insurer response",
  insurer_response_elective_inpatient: "Insurer response",
  insurer_response_emergency: "Insurer response",
  written_emergency_approval: "Written emergency approval",
  payment_initial: "Payment, initial claim",
  payment_resubmission: "Payment, resubmission",
  resubmission_window: "Resubmission window",
};

const EVENT_TITLES: Record<string, string> = {
  order_created: "Physician order recorded",
  requirement_requested: "Requirement requested",
  document_provided: "Document provided",
  preauth_submitted: "Pre-authorisation submitted",
  insurer_received: "Insurer received the request",
  info_requested: "Insurer asked for more information",
  decision_approved: "Insurer approved",
  decision_denied: "Insurer denied",
  claim_submitted: "Claim submitted",
  claim_rejected: "Claim rejected",
  resubmitted: "Claim resubmitted",
  payment_made: "Payment recorded",
  escalation_sent: "Escalation sent",
  human_approved: "Human approved",
  human_rejected: "Human rejected",
};

function parseIso(iso: string | null): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function shortPartyName(label: string): string {
  return label.replace(/\s*\(fictional\)\s*$/i, "").trim() || label;
}

export function formatClockStamp(iso: string): string {
  const date = parseIso(iso);
  if (!date) return "time missing";
  const weekday = WEEKDAYS[date.getUTCDay()].slice(0, 3).toUpperCase();
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = MONTHS[date.getUTCMonth()].toUpperCase();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const seconds = String(date.getUTCSeconds()).padStart(2, "0");
  return `${weekday} ${day} ${month} ${hours}:${minutes}:${seconds}`;
}

export function formatHeroClock(iso: string): string {
  const date = parseIso(iso);
  if (!date) return "time missing";
  const weekday = WEEKDAYS[date.getUTCDay()].slice(0, 3);
  const day = date.getUTCDate();
  const month = MONTHS[date.getUTCMonth()];
  return `${weekday} ${day} ${month}, ${formatHourMinute(iso)}`;
}

export function formatHourMinute(iso: string | null): string {
  const date = parseIso(iso);
  if (!date) return "time missing";
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function formatAsOf(iso: string): string {
  return `As of ${formatHeroClock(iso)} (simulated)`;
}

export type DurationDisplay = {
  text: string;
  amount: string;
  words: string;
};

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** Signed milliseconds: positive is time left, negative is time over. */
export function formatDuration(ms: number): DurationDisplay {
  const overdue = ms < 0;
  const abs = Math.abs(ms);
  const direction = overdue ? "over" : "left";
  if (abs < 60_000) {
    return { text: `less than a minute ${direction}`, amount: "", words: `less than a minute ${direction}` };
  }
  const totalMinutes = Math.round(abs / 60_000);
  const totalHours = Math.floor(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  let amount: string;
  if (days > 99) {
    const weeks = Math.floor(days / 7);
    amount = plural(weeks, "week", "weeks");
  } else if (days >= 1) {
    amount = plural(days, "day", "days");
  } else if (totalHours >= 1) {
    const minutes = totalMinutes % 60;
    amount = minutes === 0 ? `${totalHours} h` : `${totalHours} h ${minutes} min`;
  } else {
    amount = `${totalMinutes} min`;
  }
  return { text: `${amount} ${direction}`, amount, words: direction };
}

export function chipAgreesWithNumber(
  chip: "On time" | "Past the window" | "Cannot verify",
  value: string,
): boolean {
  if (chip === "Cannot verify") return value === "Unknown";
  if (chip === "Past the window") return /\bover\b/.test(value);
  return !/\bover\b/.test(value) && value !== "Unknown";
}

export function formatDayLine(iso: string): string {
  const date = parseIso(iso);
  if (!date) return "Simulated date missing";
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS_LONG[date.getUTCMonth()]}, simulated`;
}

export function formatWhen(iso: string | null): string {
  const date = parseIso(iso);
  if (!date) return "time missing";
  const day = String(date.getUTCDate()).padStart(2, "0");
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${day} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}, ${hours}:${minutes} UTC`;
}

export function clockLimitLabel(ruleId: string): string {
  return CLOCK_LIMITS[ruleId] ?? "See rule";
}

export function clockName(ruleId: string): string {
  return CLOCK_NAMES[ruleId] ?? ruleLabel(ruleId);
}

export function eventTitle(event: DisplayEvent): string {
  if (event.detailLabel) {
    if (event.type === "document_provided") return event.detailLabel;
    if (event.type === "info_requested") return `Asked for ${event.detailLabel}`;
    if (event.type === "requirement_requested") return event.detailLabel;
  }
  return EVENT_TITLES[event.type] ?? eventKindLabel(event.type);
}

export function eventBoardTitle(event: DisplayEvent, short: boolean): string {
  if (!short) return eventTitle(event);
  return eventShortTitle(event.type, event.detailLabel);
}

export function eventDetailLine(event: DisplayEvent): string {
  const actor = partyLabel(event.actor);
  if (!event.at) return `${actor}. Time missing.`;
  return `${actor} · ${formatHourMinute(event.at)}`;
}

export function displayOwnerReason(reason: string): string {
  return displayReason(reason);
}

export function displayFindingReason(reason: string): string {
  return displayReason(reason);
}

const KEY_EVENT_TYPES = new Set([
  "order_created",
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
]);

export function isKeyTimelineEvent(type: string): boolean {
  return KEY_EVENT_TYPES.has(type);
}

export function heroStatusChip(
  finding: DisplayFinding | null,
): { label: "On time" | "Past the window" | "Cannot verify"; tone: "ok" | "late" | "unknown" } {
  if (!finding || finding.outcome === "cannot_verify" || finding.dueAt === null) {
    return { label: "Cannot verify", tone: "unknown" };
  }
  if (finding.outcome === "late_verified" || finding.outcome === "overdue_unverified") {
    return { label: "Past the window", tone: "late" };
  }
  if (finding.outcome === "on_time" || finding.outcome === "pending") {
    return { label: "On time", tone: "ok" };
  }
  return { label: "Cannot verify", tone: "unknown" };
}

export function ownerHeadline(
  ownerParty: string,
  labels: { patientLabel: string; clinicLabel: string; insurerLabel: string },
): { kicker: string; name: string } {
  if (ownerParty === "patient") return { kicker: "Waiting on", name: shortPartyName(labels.patientLabel) };
  if (ownerParty === "clinic") return { kicker: "Waiting on", name: shortPartyName(labels.clinicLabel) };
  if (ownerParty === "insurer") return { kicker: "Waiting on", name: shortPartyName(labels.insurerLabel) };
  if (ownerParty === "regulator") return { kicker: "Waiting on", name: "Regulator" };
  return { kicker: "Next owner", name: "Cannot be judged" };
}

export function heroExplanation(input: {
  ownerParty: string;
  ownerReason: string;
  findings: DisplayFinding[];
  labels: { patientLabel: string; clinicLabel: string; insurerLabel: string };
  missing?: Array<{ label: string; heldBy: string }>;
  now?: string;
}): string {
  const lead = heroFinding(input.ownerParty, input.findings);
  const missing = input.missing ?? [];
  if (missing.length > 0) {
    const listed = missing
      .map((item) => `${item.label} held by the ${item.heldBy}`)
      .join("; ");
    return `Still missing: ${listed}.`;
  }
  if (!lead) return sentence(displayReason(input.ownerReason));
  if (lead.outcome === "overdue_unverified") {
    const past = minutesPastDue(input.now, lead.dueAt);
    const lateBy = past === null ? "Past the limit" : `${past} ${past === 1 ? "minute" : "minutes"} past the ${formatHourMinute(lead.dueAt)} limit`;
    return `${lateBy}. This rule is not yet verified against the directive, so the agent does not call this a confirmed breach.`;
  }
  if (lead.outcome === "cannot_verify") {
    return sentence(displayReason(lead.reason));
  }
  if (lead.outcome === "late_verified") {
    return sentence(displayReason(lead.reason));
  }
  return sentence(displayReason(input.ownerReason));
}

function minutesPastDue(nowIso: string | undefined, dueIso: string | null): number | null {
  if (!nowIso || !dueIso) return null;
  const now = parseIso(nowIso);
  const due = parseIso(dueIso);
  if (!now || !due) return null;
  const minutes = Math.round((now.getTime() - due.getTime()) / 60_000);
  return minutes > 0 ? minutes : null;
}

function sentence(text: string): string {
  const trimmed = text.trim();
  if (trimmed === "") return "";
  const capped = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capped) ? capped : `${capped}.`;
}

const LEAD_ORDER: FindingOutcome[] = [
  "cannot_verify",
  "late_verified",
  "overdue_unverified",
  "pending",
  "on_time",
];

export function leadFinding(findings: DisplayFinding[]): DisplayFinding | null {
  for (const outcome of LEAD_ORDER) {
    const found = findings.find((finding) => finding.outcome === outcome);
    if (found) return found;
  }
  return findings.find((finding) => finding.outcome !== "not_applicable") ?? null;
}

function isOverdue(finding: DisplayFinding): boolean {
  return finding.outcome === "late_verified" || finding.outcome === "overdue_unverified";
}

function dueTime(finding: DisplayFinding): number {
  if (!finding.dueAt) return Number.POSITIVE_INFINITY;
  const parsed = Date.parse(finding.dueAt);
  return Number.isNaN(parsed) ? Number.POSITIVE_INFINITY : parsed;
}

/** The overdue clock that is furthest past its limit. A verified late clock wins a tie. */
export function worstOverdueFinding(findings: DisplayFinding[]): DisplayFinding | null {
  const overdue = findings.filter(isOverdue);
  if (overdue.length === 0) return null;
  return [...overdue].sort((left, right) => {
    if (left.outcome !== right.outcome) {
      if (left.outcome === "late_verified") return -1;
      if (right.outcome === "late_verified") return 1;
    }
    return dueTime(left) - dueTime(right);
  })[0];
}

/**
 * The finding the hero headline and the window box both use.
 * Prefer the baton owner's clock. If a worse overdue clock belongs to someone else,
 * that clock and its party take the hero.
 */
export function heroFinding(ownerParty: string, findings: DisplayFinding[]): DisplayFinding | null {
  const overdue = worstOverdueFinding(findings);
  if (overdue && overdue.ownerParty !== ownerParty) return overdue;
  const owned = findings.filter((finding) => finding.ownerParty === ownerParty && finding.outcome !== "not_applicable");
  if (owned.length > 0) return leadFinding(owned);
  return leadFinding(findings);
}

export type HeroFocus = {
  finding: DisplayFinding | null;
  headline: { kicker: string; name: string };
  window: WindowReadout;
};

export function windowStartFor(
  ruleId: string,
  events: Array<{ type: string; at: string | null }>,
): string | null {
  const first = (type: string) => events.find((event) => event.type === type && event.at)?.at ?? null;
  if (ruleId === "preauth_submission") return first("order_created");
  if (ruleId.startsWith("insurer_response") || ruleId === "written_emergency_approval") {
    return first("insurer_received");
  }
  if (ruleId === "payment_initial") return first("claim_submitted");
  if (ruleId === "payment_resubmission") return first("resubmitted");
  if (ruleId === "resubmission_window") return first("claim_rejected");
  return null;
}

export function heroFocus(input: {
  ownerParty: string;
  findings: DisplayFinding[];
  labels: { patientLabel: string; clinicLabel: string; insurerLabel: string };
  now: string;
  events?: Array<{ type: string; at: string | null }>;
}): HeroFocus {
  const finding = heroFinding(input.ownerParty, input.findings);
  const party = finding?.ownerParty ?? input.ownerParty;
  const start = finding ? windowStartFor(finding.ruleId, input.events ?? []) : null;
  return {
    finding,
    headline: ownerHeadline(party, input.labels),
    window: windowReadoutFor(input.now, finding, start),
  };
}

export type WindowReadout = {
  label: string;
  value: string;
  detail: string;
  tone: "past" | "remain" | "unknown" | "ok";
};

export function windowReadout(nowIso: string, findings: DisplayFinding[], windowStart?: string | null): WindowReadout {
  return windowReadoutFor(nowIso, leadFinding(findings), windowStart);
}

export function windowReadoutFor(
  nowIso: string,
  lead: DisplayFinding | null,
  windowStart?: string | null,
): WindowReadout {
  if (!lead) {
    return {
      label: "Window",
      value: "—",
      detail: "No clock is open.",
      tone: "unknown",
    };
  }
  if (lead.outcome === "cannot_verify" || lead.dueAt === null) {
    return {
      label: "Window",
      value: "Unknown",
      detail: displayReason(lead.reason),
      tone: "unknown",
    };
  }
  const now = parseIso(nowIso);
  const due = parseIso(lead.dueAt);
  if (!now || !due) {
    return {
      label: "Window",
      value: "Unknown",
      detail: "A due time is missing, so the offset cannot be shown.",
      tone: "unknown",
    };
  }
  const deltaMs = now.getTime() - due.getTime();
  const limit = clockLimitLabel(lead.ruleId);
  const detail = `${limit} window, due at ${formatHourMinute(lead.dueAt)}`;
  if (lead.outcome === "late_verified" || lead.outcome === "overdue_unverified" || deltaMs > 0) {
    if (lead.outcome === "on_time") {
      return {
        label: "On time",
        value: "On time",
        detail,
        tone: "ok",
      };
    }
    return {
      label: lead.outcome === "late_verified" ? "Past window" : "Past window, unverified",
      value: formatDuration(-(deltaMs > 0 ? deltaMs : 1)).text,
      detail,
      tone: "past",
    };
  }
  if (lead.outcome === "on_time") {
    return {
      label: "On time",
      value: formatDuration(Math.max(0, -deltaMs)).text,
      detail,
      tone: "ok",
    };
  }
  return {
    label: "Time remaining",
    value: formatDuration(-deltaMs).text,
    detail,
    tone: "remain",
  };
}

export function formatOffset(ms: number): string {
  const totalMinutes = Math.max(0, Math.round(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}:${String(minutes).padStart(2, "0")}`;
}

export function statusWord(outcome: FindingOutcome | "unknown"): string {
  if (outcome === "unknown") return "Unknown";
  if (outcome === "pending") return "Not yet due";
  return outcomeBadge(outcome).label;
}

export function statusShape(outcome: FindingOutcome | "unknown"): "circle" | "triangle" | "dashed" | "square" | "late" {
  if (outcome === "on_time") return "circle";
  if (outcome === "overdue_unverified") return "triangle";
  if (outcome === "cannot_verify" || outcome === "unknown") return "dashed";
  if (outcome === "late_verified") return "late";
  return "square";
}

export type BoardRange = {
  startMs: number;
  endMs: number;
};

export function boardRange(nowIso: string, events: DisplayEvent[], findings: DisplayFinding[]): BoardRange {
  const times: number[] = [];
  const now = parseIso(nowIso);
  for (const event of events) {
    const at = parseIso(event.at);
    if (at) times.push(at.getTime());
  }
  for (const finding of findings) {
    const due = parseIso(finding.dueAt);
    if (due) times.push(due.getTime());
  }
  if (now) {
    if (times.length === 0) times.push(now.getTime());
    else {
      const minCase = Math.min(...times);
      const maxCase = Math.max(...times);
      if (now.getTime() >= minCase - 12 * 3_600_000 && now.getTime() <= maxCase + 12 * 3_600_000) {
        times.push(now.getTime());
      }
    }
  }
  if (times.length === 0) {
    const fallback = Date.UTC(2026, 3, 6, 9, 0, 0);
    return { startMs: fallback, endMs: fallback + 8 * 3_600_000 };
  }
  const min = Math.min(...times) - 30 * 60_000;
  const max = Math.max(...times) + 30 * 60_000;
  const start = new Date(min);
  start.setUTCMinutes(0, 0, 0);
  let endMs = new Date(max).getTime();
  const end = new Date(endMs);
  if (end.getUTCMinutes() !== 0 || end.getUTCSeconds() !== 0 || end.getUTCMilliseconds() !== 0) {
    end.setUTCHours(end.getUTCHours() + 1, 0, 0, 0);
    endMs = end.getTime();
  }
  const minSpan = 8 * 3_600_000;
  if (endMs - start.getTime() < minSpan) endMs = start.getTime() + minSpan;
  return { startMs: start.getTime(), endMs };
}

export function hourTicks(range: BoardRange, narrow = false): number[] {
  const ticks: number[] = [];
  const spanHours = (range.endMs - range.startMs) / 3_600_000;
  let step = spanHours > 24 * 7 ? 24 : spanHours > 48 ? 12 : spanHours > 36 ? 6 : spanHours > 16 ? 2 : 1;
  if (narrow && step === 1) step = 2;
  for (let time = range.startMs; time <= range.endMs; time += step * 3_600_000) {
    ticks.push(time);
  }
  if (ticks[ticks.length - 1] !== range.endMs) ticks.push(range.endMs);
  return ticks;
}

export function visibleRulerTicks(ticks: number[], range: BoardRange, plotWidth: number): number[] {
  if (ticks.length <= 2) return ticks;
  const width = Math.max(plotWidth, 1);
  const span = range.endMs - range.startMs;
  const px = (time: number) => (span <= 0 ? 0 : ((time - range.startMs) / span) * width);
  const shown: number[] = [];
  for (const tick of ticks) {
    const last = shown[shown.length - 1];
    if (last !== undefined && px(tick) - px(last) < 64) continue;
    shown.push(tick);
  }
  const end = ticks[ticks.length - 1];
  if (shown[shown.length - 1] !== end) {
    const last = shown[shown.length - 1];
    if (last !== undefined && px(end) - px(last) < 64) shown[shown.length - 1] = end;
    else shown.push(end);
  }
  return shown;
}

export function positionInRange(timeMs: number, range: BoardRange): number {
  const span = range.endMs - range.startMs;
  if (span <= 0) return 0;
  return Math.min(100, Math.max(0, ((timeMs - range.startMs) / span) * 100));
}

export function primaryProposedAction<T extends { status: string; kind: string }>(actions: T[]): T | null {
  const proposed = actions.filter((action) => action.status === "proposed");
  return proposed.find((action) => action.kind === "escalate") ?? proposed[0] ?? null;
}

export function regulatorHeadline(input: {
  caseCount: number;
  overdueUnverified: number;
  lateVerified: number;
  cannotVerify: number;
}): string {
  const past = input.overdueUnverified + input.lateVerified;
  const breach =
    input.lateVerified === 0
      ? "None is a confirmed breach."
      : `${input.lateVerified} ${input.lateVerified === 1 ? "is" : "are"} late verified.`;
  return `${past} of ${input.caseCount} cases are past a window. ${breach}`;
}
