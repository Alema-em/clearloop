import { getRules, type Rule } from "./rules";
import type { Case, Event, Finding, Party } from "./types";

const PAST_UNVERIFIED =
  "past the limit, but this rule is not yet verified against the directive";

const PAUSE_UNKNOWN =
  "Whether an information request pauses the insurer clock is unknown, and an information request is still unanswered.";

function addToClock(start: Date, amount: number, unit: Rule["unit"]): Date {
  if (unit === "hours") {
    return new Date(start.getTime() + amount * 3_600_000);
  }
  return new Date(
    Date.UTC(
      start.getUTCFullYear(),
      start.getUTCMonth(),
      start.getUTCDate() + amount,
      start.getUTCHours(),
      start.getUTCMinutes(),
      start.getUTCSeconds(),
      start.getUTCMilliseconds(),
    ),
  );
}

function parseTime(value: string): Date | null {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function evidenceRefs(events: Event[]): string[] {
  const refs: string[] = [];
  for (const event of events) {
    if (event.evidenceRef) refs.push(event.evidenceRef);
  }
  return refs;
}

function finding(
  rule: Rule,
  outcome: Finding["outcome"],
  reason: string,
  ownerParty: Party | "unknown",
  dueAt: string | null,
  events: Event[],
): Finding {
  return {
    ruleId: rule.id,
    outcome,
    reason,
    evidenceRefs: evidenceRefs(events),
    ownerParty,
    dueAt,
  };
}

function eventsOfType(caseData: Case, type: string): Event[] {
  return caseData.events.filter((event) => event.type === type);
}

function endTypes(rule: Rule): string[] {
  return rule.clockEndAny && rule.clockEndAny.length > 0 ? rule.clockEndAny : [rule.clockEnd];
}

function ownerFor(rule: Rule): Party | "unknown" {
  if (rule.id === "preauth_submission" || rule.id === "resubmission_window") return "clinic";
  if (rule.id.startsWith("insurer_response") || rule.id.startsWith("payment") || rule.id === "written_emergency_approval") {
    return "insurer";
  }
  return "unknown";
}

function earliestTimed(events: Event[]): Event | null {
  const timed = events.filter((event) => event.at !== null && parseTime(event.at) !== null);
  if (timed.length === 0) return null;
  return timed.reduce((best, event) => {
    const bestTime = parseTime(best.at as string) as Date;
    const eventTime = parseTime(event.at as string) as Date;
    return eventTime.getTime() < bestTime.getTime() ? event : best;
  });
}

function timestampLabel(event: Event): string {
  return `${event.type} (${event.id})`;
}

function unansweredInfoRequest(caseData: Case): Event | null {
  const submissions = eventsOfType(caseData, "preauth_submitted");
  const submittedAt = earliestTimed(submissions);
  if (!submittedAt || submittedAt.at === null) return null;
  const submittedTime = parseTime(submittedAt.at);
  if (!submittedTime) return null;
  const requests = eventsOfType(caseData, "info_requested");
  for (const request of requests) {
    if (request.at === null) continue;
    const requestTime = parseTime(request.at);
    if (!requestTime || requestTime.getTime() < submittedTime.getTime()) continue;
    const itemId = request.detail?.itemId;
    const answered = caseData.events.some((event) => {
      if (event.type !== "document_provided" || event.at === null) return false;
      const providedTime = parseTime(event.at);
      if (!providedTime || providedTime.getTime() < requestTime.getTime()) return false;
      if (itemId && event.detail?.itemId && event.detail.itemId !== itemId) return false;
      if (itemId && !event.detail?.itemId) return false;
      return true;
    });
    if (!answered) return request;
  }
  return null;
}

function limitAmount(rule: Rule): number {
  if (rule.amount === null) {
    throw new Error(`rule ${rule.id} has no amount`);
  }
  return rule.amount;
}

function judgeClosed(
  rule: Rule,
  start: Date,
  end: Date,
  events: Event[],
): Finding {
  const due = addToClock(start, limitAmount(rule), rule.unit);
  const owner = ownerFor(rule);
  if (end.getTime() <= due.getTime()) {
    return finding(rule, "on_time", "within the limit", owner, due.toISOString(), events);
  }
  if (rule.verified) {
    return finding(rule, "late_verified", "past the verified limit", owner, due.toISOString(), events);
  }
  return finding(rule, "overdue_unverified", PAST_UNVERIFIED, owner, due.toISOString(), events);
}

function judgeOpen(rule: Rule, start: Date, now: Date, events: Event[]): Finding {
  const due = addToClock(start, limitAmount(rule), rule.unit);
  const owner = ownerFor(rule);
  if (now.getTime() > due.getTime()) {
    if (rule.verified) {
      return finding(rule, "late_verified", "past the verified limit", owner, due.toISOString(), events);
    }
    return finding(rule, "overdue_unverified", PAST_UNVERIFIED, owner, due.toISOString(), events);
  }
  return finding(rule, "pending", "not yet due", owner, due.toISOString(), events);
}

function evaluateClock(rule: Rule, caseData: Case, now: Date): Finding {
  const starts = eventsOfType(caseData, rule.clockStart);
  if (starts.length === 0) {
    const outcome = rule.whenStartMissing ?? "not_applicable";
    const reason =
      outcome === "cannot_verify"
        ? `missing ${rule.clockStart} event`
        : `${rule.clockStart} is not on the case, so this clock has not started`;
    return finding(rule, outcome, reason, outcome === "cannot_verify" ? "unknown" : ownerFor(rule), null, []);
  }
  const startEvent = earliestTimed(starts) ?? starts[0];
  if (startEvent.at === null || parseTime(startEvent.at) === null) {
    return finding(
      rule,
      "cannot_verify",
      `missing timestamp for ${timestampLabel(startEvent)}`,
      "unknown",
      null,
      [startEvent],
    );
  }
  const start = parseTime(startEvent.at) as Date;
  const ends = caseData.events.filter((event) => endTypes(rule).includes(event.type));
  if (ends.length > 0) {
    const timedEnd = earliestTimed(ends);
    if (!timedEnd) {
      const blank = ends[0];
      return finding(
        rule,
        "cannot_verify",
        `missing timestamp for ${timestampLabel(blank)}`,
        "unknown",
        null,
        [startEvent, blank],
      );
    }
    const end = parseTime(timedEnd.at as string) as Date;
    if (end.getTime() < start.getTime()) {
      return finding(rule, "cannot_verify", "events are contradictory", "unknown", null, [startEvent, timedEnd]);
    }
    if (rule.affectedByUnansweredInfoRequest && unansweredInfoRequest(caseData)) {
      const request = unansweredInfoRequest(caseData) as Event;
      return finding(rule, "cannot_verify", PAUSE_UNKNOWN, "clinic", null, [startEvent, request]);
    }
    return judgeClosed(rule, start, end, [startEvent, timedEnd]);
  }
  if (rule.affectedByUnansweredInfoRequest && unansweredInfoRequest(caseData)) {
    const request = unansweredInfoRequest(caseData) as Event;
    return finding(rule, "cannot_verify", PAUSE_UNKNOWN, "clinic", null, [startEvent, request]);
  }
  return judgeOpen(rule, start, now, [startEvent]);
}

function duplicateSubmission(caseData: Case): Finding | null {
  const submitted = eventsOfType(caseData, "preauth_submitted");
  if (submitted.length < 2) return null;
  return {
    ruleId: "preauth_submission",
    outcome: "cannot_verify",
    reason: "duplicate preauth_submitted events",
    evidenceRefs: evidenceRefs(submitted),
    ownerParty: "unknown",
    dueAt: null,
  };
}

export function checkCase(caseData: Case, now: Date, rules: Rule[] = getRules()): Finding[] {
  const findings: Finding[] = [];
  for (const rule of rules) {
    if (rule.kind !== "clock") continue;
    if (!rule.appliesTo.includes(caseData.serviceCategory)) continue;
    findings.push(evaluateClock(rule, caseData, now));
  }
  const duplicate = duplicateSubmission(caseData);
  if (duplicate) findings.push(duplicate);
  return findings;
}

export function hasContradictoryTimestamps(caseData: Case, now: Date, rules?: Rule[]): boolean {
  return checkCase(caseData, now, rules).some((item) => item.reason === "events are contradictory");
}

export function hasMissingTimestamp(caseData: Case): boolean {
  return caseData.events.some((event) => event.at === null || (event.at !== null && parseTime(event.at) === null));
}
