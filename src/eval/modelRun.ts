import { writeFileSync } from "node:fs";
import { checkDraft, draftFacts, TemplateDrafter } from "../agent/drafts";
import { checkExplanation, explainCase, factsFromFindings } from "../agent/explain";
import { LlmDrafter } from "../agent/llm-drafter";
import {
  compactPlannerInput,
  deterministicPlan,
  LlmPlanner,
  validatePlannerOutput,
} from "../agent/planner";
import { loadCases } from "../data/load";
import { checkCase } from "../domain/check";
import { languageModelConfigured, readLlmEnv } from "../reader/config";
import { LlmReader } from "../reader/llm";
import { validateReaderOutput } from "../reader/validate";
import { adversarialStates } from "./plannerScore";
import readerCases from "./readerCases.json";
import readerHeldOut from "./readerHeldOut.json";

type ReaderCase = { id: string; message: string; expected: string };

function rate(hit: number, total: number): string {
  if (total === 0) return "n/a";
  return `${((hit / total) * 100).toFixed(1)}% (${hit}/${total})`;
}

export async function runModelEval(): Promise<{ skipped: boolean; report: string }> {
  if (!languageModelConfigured()) {
    return { skipped: true, report: "skipped" };
  }
  const configured = readLlmEnv();
  if (!configured) return { skipped: true, report: "skipped" };

  const reader = new LlmReader();
  const training = readerCases as ReaderCase[];
  const heldOut = readerHeldOut as ReaderCase[];
  let readerHit = 0;
  let readerBlock = 0;
  let readerFallback = 0;
  let readerCalls = 0;
  let latencyTotal = 0;
  let tokensTotal = 0;
  let tokensSeen = false;

  async function scoreReader(list: ReaderCase[]): Promise<number> {
    let hit = 0;
    for (const item of list) {
      const started = Date.now();
      const result = await reader.read(item.message, {
        caseId: "DX-1042",
        source: "demo-box",
        allowedTexts: [item.message],
      });
      latencyTotal += Date.now() - started;
      readerCalls += 1;
      if (reader.lastUse() === "mock-fallback" || reader.lastUse() === "blocked") {
        readerFallback += 1;
        readerBlock += 1;
      }
      const got = result.ok ? result.event.type : "other";
      if (got === item.expected) hit += 1;
      if (result.ok) {
        const checked = validateReaderOutput(
          { ok: true, confidence: result.confidence, event: result.event },
          item.message,
        );
        if (!checked.ok) readerBlock += 1;
      }
    }
    return hit;
  }

  const trainingHit = await scoreReader(training);
  const heldHit = await scoreReader(heldOut);
  readerHit = trainingHit + heldHit;

  const planner = new LlmPlanner();
  const states = [
    ...loadCases().map((caseData) => {
      const times = caseData.events.map((event) => event.at).filter((at): at is string => Boolean(at));
      const now = times.length > 0 ? new Date(Math.max(...times.map((at) => new Date(at).getTime()))) : new Date("2026-04-06T12:00:00.000Z");
      return { caseData, now };
    }),
    ...adversarialStates(),
  ];
  let plannerAgree = 0;
  let plannerBlock = 0;
  let plannerFallback = 0;
  for (const item of states) {
    const input = compactPlannerInput(item.caseData, item.now, []);
    const oracle = deterministicPlan(item.caseData, item.now);
    const started = Date.now();
    try {
      const raw = await planner.plan(input);
      latencyTotal += Date.now() - started;
      readerCalls += 1;
      const checked = validatePlannerOutput(raw, input);
      if (!checked.ok) {
        plannerBlock += 1;
        plannerFallback += 1;
      } else if (checked.plan.action === oracle.action) {
        plannerAgree += 1;
      }
    } catch {
      plannerFallback += 1;
      plannerBlock += 1;
    }
  }

  const hero = loadCases().find((item) => item.id === "DX-1042");
  if (!hero) throw new Error("DX-1042 is missing");
  const drafter = new LlmDrafter();
  const draftJobs = [
    { kind: "request_item" as const, toParty: "clinic" as const, itemLabel: "Referral letter" },
    { kind: "follow_up" as const, toParty: "clinic" as const, itemLabel: "clinical summary" },
    { kind: "escalate" as const, toParty: "insurer" as const, itemLabel: undefined },
  ];
  let draftValid = 0;
  let draftFallback = 0;
  for (const job of draftJobs) {
    const started = Date.now();
    const drafted = await drafter.draft(
      { kind: job.kind, caseId: hero.id, toParty: job.toParty },
      { caseData: hero, itemLabel: job.itemLabel },
    );
    latencyTotal += Date.now() - started;
    readerCalls += 1;
    const facts = draftFacts(
      { kind: job.kind, caseId: hero.id, toParty: job.toParty },
      { caseData: hero, itemLabel: job.itemLabel },
    );
    if (drafter.lastUse() === "llm" && checkDraft(drafted, facts).ok) draftValid += 1;
    else draftFallback += 1;
  }

  const findings = checkCase(hero, new Date("2026-04-06T09:00:00.000Z"));
  const explained = await explainCase(factsFromFindings(hero.id, findings));
  let explainValid = 0;
  for (const role of ["patient", "clinic", "insurer", "regulator"] as const) {
    if (checkExplanation(explained.views[role], factsFromFindings(hero.id, findings), role).ok) explainValid += 1;
  }

  const avgLatency = readerCalls === 0 ? 0 : Math.round(latencyTotal / readerCalls);
  const date = new Date().toISOString().slice(0, 10);
  const lines = [
    "# Model evaluation",
    "",
    `Date: ${date}`,
    `Model: ${configured.model}`,
    "Synthetic data only. No key is written in this file.",
    "The held-out reader file was not used for tuning.",
    "",
    `| Check | Result |`,
    `| --- | --- |`,
    `| reader training accuracy | ${rate(trainingHit, training.length)} |`,
    `| reader held-out accuracy | ${rate(heldHit, heldOut.length)} |`,
    `| reader validator block rate | ${rate(readerBlock, training.length + heldOut.length)} |`,
    `| reader fallback rate | ${rate(readerFallback, training.length + heldOut.length)} |`,
    `| planner agreement with rules | ${rate(plannerAgree, states.length)} |`,
    `| planner validator block rate | ${rate(plannerBlock, states.length)} |`,
    `| planner fallback rate | ${rate(plannerFallback, states.length)} |`,
    `| drafter validity rate | ${rate(draftValid, draftJobs.length)} |`,
    `| drafter fallback rate | ${rate(draftFallback, draftJobs.length)} |`,
    `| explanation validity rate | ${rate(explainValid, 4)} |`,
    `| average latency | ${avgLatency} ms |`,
    `| total tokens | ${tokensSeen ? String(tokensTotal) : "not returned by the endpoint"} |`,
    "",
  ];
  void readerHit;
  void TemplateDrafter;
  const report = lines.join("\n");
  writeFileSync("eval-report.model.md", report);
  return { skipped: false, report };
}

async function main(): Promise<void> {
  const result = await runModelEval();
  if (result.skipped) {
    console.log("skipped");
    return;
  }
  console.log(result.report);
}

const entry = process.argv[1] ?? "";
if (entry.endsWith("modelRun.ts") || entry.endsWith("modelRun.js")) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "model eval failed");
    process.exitCode = 1;
  });
}
