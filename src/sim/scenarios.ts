import { createLoop } from "../agent/loop";
import type { AuditEntry } from "../agent/types";
import { loadCases } from "../data/load";
import { checkCase } from "../domain/check";
import { nextOwner } from "../domain/owner";
import type { Case, Event, Party } from "../domain/types";
import heroScriptJson from "./scripts/dx-1042.json";
import { parseScript } from "./parties";
import type { Message, ScenarioScript } from "./types";
import { World } from "./world";

export const SCENARIO_NAMES = ["hero", "provider-late", "missing-timestamp"] as const;
export type ScenarioName = (typeof SCENARIO_NAMES)[number];

const START = "2026-04-06T09:00:00.000Z";

export type TranscriptFinding = {
  ruleId: string;
  outcome: string;
  owner: string;
  reason: string;
};

export type TranscriptRow = {
  at: string;
  events: string[];
  findings: TranscriptFinding[];
  owner: string;
  ownerReason: string;
  action: {
    kind: string;
    to: string;
    subject: string;
    body: string;
    status: string;
  } | null;
  approval: string;
  outbox: number;
};

export type ScenarioRun = {
  rows: TranscriptRow[];
  audit: AuditEntry[];
  outbox: Message[];
};

export function isScenarioName(value: string): value is ScenarioName {
  return (SCENARIO_NAMES as readonly string[]).includes(value);
}

function syntheticEvent(
  id: string,
  caseId: string,
  type: Event["type"],
  actor: Party,
  at: string | null,
  detail?: Event["detail"],
): Event {
  return {
    id,
    caseId,
    type,
    actor,
    at,
    source: "sim-script",
    evidenceRef: `sim:${id}`,
    provenance: "synthetic",
    detail,
  };
}

function loadHero(): { world: World; caseId: string } {
  const hero = loadCases().find((item) => item.id === "DX-1042");
  if (!hero) throw new Error("DX-1042 is missing");
  return { world: new World(hero, parseScript(heroScriptJson), new Date(START)), caseId: "DX-1042" };
}

function providerLate(): { world: World; caseId: string } {
  const caseId = "PL-3001";
  const caseData: Case = {
    id: caseId,
    patientLabel: "Patient Late",
    clinicLabel: "Palm Clinic (fictional)",
    insurerLabel: "Northgate Health (fictional)",
    service: { code: "MRI", name: "MRI" },
    serviceCategory: "elective_outpatient",
    scenario: "provider-late",
    events: [
      syntheticEvent("pl-order", caseId, "order_created", "clinic", START),
      syntheticEvent("pl-referral", caseId, "document_provided", "clinic", START, {
        itemId: "referral_letter",
        label: "Referral letter",
      }),
      syntheticEvent("pl-card", caseId, "document_provided", "patient", START, {
        itemId: "insurance_card_copy",
        label: "Insurance card copy",
      }),
    ],
  };
  const script: ScenarioScript = {
    caseId,
    scheduled: [
      {
        delayMinutes: 180,
        release: "event",
        event: {
          id: "pl-preauth",
          type: "preauth_submitted",
          actor: "clinic",
          source: "sim-script",
          evidenceRef: "sim:PL-3001:preauth",
        },
      },
    ],
    replies: [],
  };
  return { world: new World(caseData, script, new Date(START)), caseId };
}

function missingTimestamp(): { world: World; caseId: string } {
  const caseId = "MS-3001";
  const caseData: Case = {
    id: caseId,
    patientLabel: "Patient Missing",
    clinicLabel: "Palm Clinic (fictional)",
    insurerLabel: "Northgate Health (fictional)",
    service: { code: "MRI", name: "MRI" },
    serviceCategory: "elective_outpatient",
    scenario: "missing-timestamp",
    events: [
      syntheticEvent("ms-order", caseId, "order_created", "clinic", START),
      syntheticEvent("ms-preauth", caseId, "preauth_submitted", "clinic", "2026-04-06T09:40:00.000Z"),
    ],
  };
  const script: ScenarioScript = {
    caseId,
    scheduled: [
      {
        delayMinutes: 0,
        release: "event",
        event: {
          id: "ms-receipt",
          type: "insurer_received",
          actor: "insurer",
          source: "sim-script",
          evidenceRef: "sim:MS-3001:receipt",
          omitTime: true,
        },
      },
    ],
    replies: [],
  };
  return { world: new World(caseData, script, new Date(START)), caseId };
}

export function loadScenario(name: ScenarioName): { world: World; caseId: string } {
  if (name === "hero") return loadHero();
  if (name === "provider-late") return providerLate();
  return missingTimestamp();
}

async function capture(
  world: World,
  loop: ReturnType<typeof createLoop>,
  caseId: string,
  approval: "approve" | "hold",
): Promise<TranscriptRow> {
  const before = loop.actions().length;
  await loop.step(world, caseId, world.now());
  const created = loop.actions().slice(before)[0] ?? null;
  const caseData = world.getCase(caseId);
  const owner = nextOwner(caseData, world.now());
  const findings = checkCase(caseData, world.now()).map((finding) => ({
    ruleId: finding.ruleId,
    outcome: finding.outcome,
    owner: finding.ownerParty,
    reason: finding.reason,
  }));
  const events = caseData.events.map((event) => event.type);
  let approvalNote = created ? "waiting for approval" : "no action proposed";
  if (created && approval === "approve") {
    loop.approve(world, created.id, "Amina Reviewer");
    approvalNote = `Amina Reviewer approved ${created.id}`;
  }
  const stored = created ? loop.actions().find((item) => item.id === created.id) : null;
  return {
    at: world.now().toISOString(),
    events,
    findings,
    owner: owner.party,
    ownerReason: owner.reason,
    action: stored
      ? {
          kind: stored.kind,
          to: stored.queue === "human_review" ? "human review" : (stored.toParty ?? "unknown"),
          subject: stored.draftSubject,
          body: stored.draftBody,
          status: stored.status,
        }
      : null,
    approval: approvalNote,
    outbox: world.outbox().length,
  };
}

export async function runScenario(name: ScenarioName): Promise<ScenarioRun> {
  const { world, caseId } = loadScenario(name);
  const loop = createLoop();
  const rows: TranscriptRow[] = [];
  const pass = async (approval: "approve" | "hold") => {
    rows.push(await capture(world, loop, caseId, approval));
  };

  if (name === "hero") {
    await pass("approve");
    await pass("approve");
    await pass("approve");
    world.advance(0.5);
    world.advance(0.5);
    await pass("hold");
    let guard = 0;
    while (!world.inbox().some((message) => message.body.includes("clinical summary"))) {
      world.advance(0.5);
      guard += 1;
      if (guard > 24) throw new Error("insurer free text did not arrive");
    }
    await pass("approve");
    world.advance(10 / 60);
    await pass("hold");
    world.advance(7);
    await pass("hold");
  } else if (name === "provider-late") {
    await pass("approve");
    world.advance(3);
    await pass("hold");
  } else {
    world.advance(0);
    await pass("hold");
  }

  return { rows, audit: loop.audit(), outbox: world.outbox() };
}

export function formatTranscript(name: ScenarioName, rows: TranscriptRow[]): string {
  const lines = [`Clearloop scenario: ${name}`, "Simulated data. Fictional parties.", ""];
  for (const row of rows) {
    lines.push(`Time ${row.at}`);
    lines.push(`Events: ${row.events.join(", ")}`);
    if (row.findings.length === 0) lines.push("Findings: none");
    for (const finding of row.findings) {
      lines.push(`Finding: ${finding.outcome} · ${finding.ruleId} · owner ${finding.owner} · ${finding.reason}`);
    }
    lines.push(`Next: ${row.owner} — ${row.ownerReason}`);
    if (!row.action) lines.push("Proposed action: none");
    else {
      lines.push(`Proposed action: ${row.action.kind} to ${row.action.to} (${row.action.status})`);
      lines.push(`Subject: ${row.action.subject}`);
      lines.push(row.action.body);
    }
    lines.push(`Approval: ${row.approval}`);
    lines.push("");
  }
  return lines.join("\n");
}
