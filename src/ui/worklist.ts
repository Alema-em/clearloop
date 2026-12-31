import { heroFocus, heroStatusChip, type DisplayFinding } from "./display";
import { partyLabel } from "./badges";

export type WorklistRole = "clinic" | "insurer" | "regulator";

export type WorklistFilter = "needs" | "waiting" | "past" | "unknown" | "all";

export type WorklistSource = {
  caseId: string;
  serviceName: string;
  clinicLabel: string;
  insurerLabel: string;
  patientLabel: string;
  ownerParty: string;
  findings: DisplayFinding[];
  events: Array<{ type: string; at: string | null }>;
  now: string;
};

export type WorklistRow = {
  caseId: string;
  title: string;
  clinicLabel: string;
  insurerLabel: string;
  ownerParty: string;
  ownerName: string;
  chip: "On time" | "Past the window" | "Cannot verify";
  tone: "ok" | "late" | "unknown";
  timeLabel: string;
  remainingMs: number | null;
  needsAction: boolean;
  waitingOnOthers: boolean;
  pastWindow: boolean;
  cannotVerify: boolean;
};

function shortName(label: string): string {
  return label.replace(/\s*\(fictional\)\s*/i, "").trim();
}

function ownerName(party: string, source: WorklistSource): string {
  if (party === "patient") return shortName(source.patientLabel);
  if (party === "clinic") return shortName(source.clinicLabel);
  if (party === "insurer") return shortName(source.insurerLabel);
  if (party === "regulator") return "Regulator";
  return "Cannot be judged";
}

function remainingMs(nowIso: string, dueAt: string | null): number | null {
  if (!dueAt) return null;
  const now = Date.parse(nowIso);
  const due = Date.parse(dueAt);
  if (Number.isNaN(now) || Number.isNaN(due)) return null;
  return due - now;
}

export function worklistRow(source: WorklistSource, role: WorklistRole): WorklistRow {
  const focus = heroFocus({
    ownerParty: source.ownerParty,
    findings: source.findings,
    labels: source,
    now: source.now,
    events: source.events,
  });
  const chip = heroStatusChip(focus.finding);
  const party = focus.finding?.ownerParty ?? source.ownerParty;
  const pastWindow = chip.label === "Past the window";
  const cannotVerify = chip.label === "Cannot verify";
  const needsAction = role === "regulator" ? pastWindow : party === role;
  return {
    caseId: source.caseId,
    title: `${source.serviceName} at ${shortName(source.clinicLabel)}`,
    clinicLabel: source.clinicLabel,
    insurerLabel: source.insurerLabel,
    ownerParty: party,
    ownerName: ownerName(party, source),
    chip: chip.label,
    tone: chip.tone,
    timeLabel: focus.window.value,
    remainingMs: remainingMs(source.now, focus.finding?.dueAt ?? null),
    needsAction,
    waitingOnOthers: !needsAction,
    pastWindow,
    cannotVerify,
  };
}

export function sortWorklist(rows: WorklistRow[]): WorklistRow[] {
  return [...rows].sort((left, right) => {
    if (left.pastWindow !== right.pastWindow) return left.pastWindow ? -1 : 1;
    const leftRemain = left.remainingMs ?? Number.POSITIVE_INFINITY;
    const rightRemain = right.remainingMs ?? Number.POSITIVE_INFINITY;
    if (leftRemain !== rightRemain) return leftRemain - rightRemain;
    return left.caseId.localeCompare(right.caseId);
  });
}

export function filterWorklist(rows: WorklistRow[], filter: WorklistFilter, query: string): WorklistRow[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (filter === "needs" && !row.needsAction) return false;
    if (filter === "waiting" && !row.waitingOnOthers) return false;
    if (filter === "past" && !row.pastWindow) return false;
    if (filter === "unknown" && !row.cannotVerify) return false;
    if (needle === "") return true;
    return [row.caseId, row.clinicLabel, row.insurerLabel, row.title].some((value) =>
      value.toLowerCase().includes(needle),
    );
  });
}

export function worklistCounts(rows: WorklistRow[]): {
  needs: number;
  waiting: number;
  past: number;
  unknown: number;
} {
  return {
    needs: rows.filter((row) => row.needsAction).length,
    waiting: rows.filter((row) => row.waitingOnOthers).length,
    past: rows.filter((row) => row.pastWindow).length,
    unknown: rows.filter((row) => row.cannotVerify).length,
  };
}

export function firstActionCase(rows: WorklistRow[]): string | null {
  return sortWorklist(rows).find((row) => row.needsAction)?.caseId ?? sortWorklist(rows)[0]?.caseId ?? null;
}

export function selectedRowVisible(visible: WorklistRow[], selectedId: string | null): boolean {
  if (!selectedId) return false;
  return visible.some((row) => row.caseId === selectedId);
}

export function nextUpCase(rows: WorklistRow[], currentId: string | null): string | null {
  const needing = sortWorklist(rows).filter((row) => row.needsAction);
  if (needing.length === 0) return null;
  if (!currentId) return needing[0]?.caseId ?? null;
  const index = needing.findIndex((row) => row.caseId === currentId);
  if (index === -1) return needing[0]?.caseId ?? null;
  return needing[(index + 1) % needing.length]?.caseId ?? null;
}

export function partyDotClass(party: string): string {
  if (party === "patient" || party === "clinic" || party === "insurer" || party === "regulator") {
    return `party-${party}`;
  }
  return "party-unknown";
}

export function rolePartyLabel(party: string): string {
  return partyLabel(party);
}
