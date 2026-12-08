import type { FindingOutcome } from "../domain/types";

export type BadgeTone = "teal" | "amber" | "red" | "neutral";

export type Badge = {
  label: string;
  tone: BadgeTone;
};

const BADGES: Record<FindingOutcome, Badge> = {
  on_time: { label: "On time", tone: "teal" },
  late_verified: { label: "Late verified", tone: "red" },
  overdue_unverified: { label: "Overdue unverified", tone: "amber" },
  cannot_verify: { label: "Cannot verify", tone: "amber" },
  pending: { label: "Pending", tone: "neutral" },
  not_applicable: { label: "Not applicable", tone: "neutral" },
};

export function outcomeBadge(outcome: FindingOutcome): Badge {
  return BADGES[outcome];
}

const LEAD_ORDER: FindingOutcome[] = [
  "cannot_verify",
  "late_verified",
  "overdue_unverified",
  "pending",
  "on_time",
];

export function leadOutcome(outcomes: FindingOutcome[]): FindingOutcome | null {
  for (const outcome of LEAD_ORDER) {
    if (outcomes.includes(outcome)) return outcome;
  }
  return null;
}

export function partyLabel(party: string | null): string {
  if (party === "patient") return "Patient";
  if (party === "clinic") return "Clinic";
  if (party === "insurer") return "Insurer";
  if (party === "regulator") return "Regulator";
  if (party === "agent") return "Clearloop agent";
  if (party === "human_review") return "Human review";
  return "Unknown";
}
