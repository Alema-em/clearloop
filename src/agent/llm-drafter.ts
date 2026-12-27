import { completeJson } from "../reader/complete";
import { languageModelConfigured, type LlmEnv } from "../reader/config";
import {
  checkDraft,
  draftFacts,
  TemplateDrafter,
  type DraftContext,
  type Drafter,
  type DraftText,
} from "./drafts";
import type { DraftRequest } from "./types";

/**
 * Synthetic demo facts only. Real health data must never be sent to an
 * overseas model. A live deployment would need UAE-hosted infrastructure and
 * a review of the UAE health-data law (Federal Law No. 2 of 2019).
 */

export type DrafterUse = "llm" | "template" | "template-fallback";

const DRAFTER_SYSTEM = [
  "You write the wording of a simulated follow-up for a fictional health-insurance demo.",
  "You receive only the facts of the case. Return JSON only: {\"subject\":\"...\",\"body\":\"...\"}.",
  "Copy the case id and every item label unchanged.",
  "Do not invent numbers, times, deadlines, or statuses.",
  "Do not compute a deadline or decide who is late.",
  "Do not use the words violated, breach, non-compliant, or noncompliant unless findingOutcome is late_verified.",
  "If the finding is cannot_verify or overdue_unverified, say the window cannot be confirmed and quote the reason.",
  "Keep the text short and factual, as a person would write it. Do not use rule ids, source ids, or underscores. Do not start with a simulated-data preface.",
  "Stay under 120 words. Include the case id and the party name.",
  "If toParty is clinic or insurer, also return bodyAr, an Arabic draft of the same facts.",
  'Return JSON only: {"subject":"...","body":"...","bodyAr":"optional Arabic draft"}.',
].join(" ");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseDraft(output: unknown): DraftText | null {
  if (!isRecord(output)) return null;
  if (typeof output.subject !== "string" || output.subject.trim() === "") return null;
  if (typeof output.body !== "string" || output.body.trim() === "") return null;
  const parsed: DraftText = { subject: output.subject, body: output.body };
  if (typeof output.bodyAr === "string" && output.bodyAr.trim() !== "") parsed.bodyAr = output.bodyAr;
  return parsed;
}

export class LlmDrafter implements Drafter {
  private readonly fallback: Drafter;
  private readonly env: LlmEnv;
  private readonly fetchImpl: typeof fetch;
  private used: DrafterUse = "template";

  constructor(options: {
    fallback?: Drafter;
    env?: LlmEnv;
    fetchImpl?: typeof fetch;
  } = {}) {
    this.fallback = options.fallback ?? new TemplateDrafter();
    const source = options.env ?? process.env;
    this.env = {
      LLM_API_KEY: source.LLM_API_KEY,
      LLM_ENDPOINT: source.LLM_ENDPOINT,
      LLM_MODEL: source.LLM_MODEL,
    };
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  lastUse(): DrafterUse {
    return this.used;
  }

  async draft(action: DraftRequest, context: DraftContext): Promise<DraftText> {
    const facts = draftFacts(action, context);
    if (!languageModelConfigured(this.env)) {
      this.used = "template";
      return this.fallback.draft(action, context);
    }
    try {
      const output = await completeJson({
        env: this.env,
        fetchImpl: this.fetchImpl,
        system: DRAFTER_SYSTEM,
        user: JSON.stringify(facts),
      });
      const parsed = parseDraft(output);
      if (!parsed || !checkDraft(parsed, facts).ok) {
        this.used = "template-fallback";
        return this.fallback.draft(action, context);
      }
      this.used = "llm";
      return parsed;
    } catch {
      this.used = "template-fallback";
      return this.fallback.draft(action, context);
    }
  }
}

export function drafterUse(drafter: Drafter): DrafterUse {
  if (drafter instanceof LlmDrafter) return drafter.lastUse();
  return "template";
}
