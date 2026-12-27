import { completeJson } from "../reader/complete";
import { languageModelConfigured, type LlmEnv } from "../reader/config";
import type { Finding } from "../domain/types";

export const EXPLAIN_ROLES = ["patient", "clinic", "insurer", "regulator"] as const;
export type ExplainRole = (typeof EXPLAIN_ROLES)[number];

export type ExplainFacts = {
  caseId: string;
  findings: Array<{ ruleId: string; outcome: string; reason: string; dueAt: string | null }>;
};

export type ExplainViews = Record<ExplainRole, string>;

const ADVICE = /diagnos|prescri|you should get|coverage|medically necessary|treatment plan/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function tokens(text: string): string[] {
  return text.match(/\d+(?:\.\d+)?|\d{1,2}:\d{2}/g) ?? [];
}

function findingsText(facts: ExplainFacts): string {
  return JSON.stringify(facts);
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function checkExplanation(text: string, facts: ExplainFacts, role: ExplainRole): { ok: true } | { ok: false; reason: string } {
  const parts = sentences(text);
  if (parts.length < 3 || parts.length > 4) return { ok: false, reason: "explanation must be 3 or 4 sentences" };
  const allowed = findingsText(facts);
  for (const token of tokens(text)) {
    if (!allowed.includes(token) && !facts.caseId.includes(token)) {
      return { ok: false, reason: "explanation used a number or time that is not in the findings" };
    }
  }
  if (role === "patient" && ADVICE.test(text)) {
    return { ok: false, reason: "patient explanation must not give medical or coverage advice" };
  }
  return { ok: true };
}

function findingLine(facts: ExplainFacts): string {
  const first = facts.findings[0];
  if (!first) return "No timing finding is open yet.";
  return `The ${first.ruleId.replaceAll("_", " ")} finding is ${first.outcome.replaceAll("_", " ")}.`;
}

export function templateExplanation(role: ExplainRole, facts: ExplainFacts): string {
  const line = findingLine(facts);
  if (role === "patient") {
    return [
      `This is a practice case called ${facts.caseId}.`,
      "The screen shows who needs to do the next step.",
      line,
      "This page does not give medical advice.",
    ].join(" ");
  }
  if (role === "clinic") {
    return [
      `Case ${facts.caseId} is waiting on the next recorded step.`,
      line,
      "The clinic view lists missing items and the draft that still needs approval.",
      "Nothing is sent until a person approves it.",
    ].join(" ");
  }
  if (role === "insurer") {
    return [
      `Case ${facts.caseId} shows the insurer clock from the recorded events.`,
      line,
      "If a time is missing, the finding stays cannot verify.",
      "The draft asks for a status and does not call a confirmed breach.",
    ].join(" ");
  }
  return [
    `The regulator view for ${facts.caseId} shows timing only.`,
    line,
    "An unverified rule is not called a confirmed breach.",
    "Unknown stays unknown when a timestamp or a rule cannot be checked.",
  ].join(" ");
}

export function templateViews(facts: ExplainFacts): ExplainViews {
  return {
    patient: templateExplanation("patient", facts),
    clinic: templateExplanation("clinic", facts),
    insurer: templateExplanation("insurer", facts),
    regulator: templateExplanation("regulator", facts),
  };
}

const EXPLAIN_SYSTEM = [
  "You explain a simulated health-insurance case in plain language.",
  "Return JSON only: {\"patient\":\"...\",\"clinic\":\"...\",\"insurer\":\"...\",\"regulator\":\"...\"}.",
  "Each value is 3 or 4 sentences.",
  "Use only numbers and times that appear in the findings.",
  "Do not set a deadline, a finding, or a status.",
  "The patient view must be readable by a 12 year old and must not give medical or coverage advice.",
].join(" ");

export async function explainCase(
  facts: ExplainFacts,
  options: { env?: LlmEnv; fetchImpl?: typeof fetch } = {},
): Promise<{ views: ExplainViews; use: "model" | "template" | "template-fallback" }> {
  const fallback = templateViews(facts);
  if (!languageModelConfigured(options.env ?? process.env)) {
    return { views: fallback, use: "template" };
  }
  try {
    const output = await completeJson({
      env: options.env,
      fetchImpl: options.fetchImpl,
      system: EXPLAIN_SYSTEM,
      user: JSON.stringify(facts),
    });
    if (!isRecord(output)) return { views: fallback, use: "template-fallback" };
    const views = { ...fallback };
    for (const role of EXPLAIN_ROLES) {
      const text = output[role];
      if (typeof text !== "string" || !checkExplanation(text, facts, role).ok) {
        return { views: fallback, use: "template-fallback" };
      }
      views[role] = text;
    }
    return { views, use: "model" };
  } catch {
    return { views: fallback, use: "template-fallback" };
  }
}

export function factsFromFindings(caseId: string, findings: Finding[]): ExplainFacts {
  return {
    caseId,
    findings: findings.map((finding) => ({
      ruleId: finding.ruleId,
      outcome: finding.outcome,
      reason: finding.reason,
      dueAt: finding.dueAt,
    })),
  };
}
