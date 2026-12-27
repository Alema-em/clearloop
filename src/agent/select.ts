import { LlmReader } from "../reader/llm";
import { MockReader } from "../reader/mock";
import { languageModelConfigured, type LlmEnv } from "../reader/config";
import type { MessageReader } from "../reader/types";
import { TemplateDrafter, type Drafter } from "./drafts";
import { LlmDrafter } from "./llm-drafter";
import { createLoop, type Loop } from "./loop";
import { LlmPlanner } from "./planner";

export function selectReader(env: LlmEnv = process.env): MessageReader {
  return languageModelConfigured(env) ? new LlmReader({ env }) : new MockReader();
}

export function selectDrafter(env: LlmEnv = process.env): Drafter {
  return languageModelConfigured(env) ? new LlmDrafter({ env }) : new TemplateDrafter();
}

export function createConfiguredLoop(env: LlmEnv = process.env): Loop {
  return createLoop(selectDrafter(env), selectReader(env), languageModelConfigured(env) ? new LlmPlanner({ env }) : null);
}
