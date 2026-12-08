import { checkCase } from "./check";
import type { Case, Finding, FindingOutcome, Party } from "./types";

const WORST: FindingOutcome[] = [
  "cannot_verify",
  "late_verified",
  "overdue_unverified",
  "pending",
  "on_time",
];

const DELAYS = new Set<FindingOutcome>(["overdue_unverified", "late_verified"]);

export type RegulatorRow = {
  caseId: string;
  insurerLabel: string;
  serviceName: string;
  worstOutcome: FindingOutcome | "none";
  ownerParty: Party | "unknown" | "none";
  ruleId: string | null;
  ageHours: number | null;
};

export type DelayCount = {
  label: string;
  count: number;
};

export type RegulatorSummary = {
  now: string;
  caseCount: number;
  outcomeCounts: Record<FindingOutcome, number>;
  rows: RegulatorRow[];
  delaysByParty: DelayCount[];
  delaysByInsurer: DelayCount[];
};

function emptyCounts(): Record<FindingOutcome, number> {
  return {
    on_time: 0,
    late_verified: 0,
    overdue_unverified: 0,
    cannot_verify: 0,
    not_applicable: 0,
    pending: 0,
  };
}

function worstFinding(findings: Finding[]): Finding | null {
  for (const outcome of WORST) {
    const found = findings.find((finding) => finding.outcome === outcome);
    if (found) return found;
  }
  return null;
}

function hoursPastDue(dueAt: string | null, now: Date): number | null {
  if (!dueAt) return null;
  const due = new Date(dueAt).getTime();
  if (Number.isNaN(due)) return null;
  return Math.round(((now.getTime() - due) / 3_600_000) * 10) / 10;
}

function tally(labels: string[]): DelayCount[] {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function summariseRegulator(cases: Case[], now: Date): RegulatorSummary {
  const outcomeCounts = emptyCounts();
  const rows: RegulatorRow[] = [];
  const delayParties: string[] = [];
  const delayInsurers: string[] = [];

  for (const caseData of cases) {
    const findings = checkCase(caseData, now);
    for (const finding of findings) outcomeCounts[finding.outcome] += 1;
    const worst = worstFinding(findings);
    rows.push({
      caseId: caseData.id,
      insurerLabel: caseData.insurerLabel,
      serviceName: caseData.service.name,
      worstOutcome: worst?.outcome ?? "none",
      ownerParty: worst?.ownerParty ?? "none",
      ruleId: worst?.ruleId ?? null,
      ageHours: worst ? hoursPastDue(worst.dueAt, now) : null,
    });
    for (const finding of findings) {
      if (!DELAYS.has(finding.outcome)) continue;
      delayParties.push(finding.ownerParty);
      delayInsurers.push(caseData.insurerLabel);
    }
  }

  rows.sort((a, b) => a.caseId.localeCompare(b.caseId));
  return {
    now: now.toISOString(),
    caseCount: cases.length,
    outcomeCounts,
    rows,
    delaysByParty: tally(delayParties),
    delaysByInsurer: tally(delayInsurers),
  };
}
