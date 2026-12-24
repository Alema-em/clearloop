export type LlmEnv = {
  readonly [key: string]: string | undefined;
};

export type LanguageModelStatus = "on" | "off";

function present(value: string | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/** True only when key, endpoint, and model are all set. The key is never returned. */
export function languageModelConfigured(env: LlmEnv = process.env): boolean {
  return present(env.LLM_API_KEY) && present(env.LLM_ENDPOINT) && present(env.LLM_MODEL);
}

export function languageModelStatus(env: LlmEnv = process.env): LanguageModelStatus {
  return languageModelConfigured(env) ? "on" : "off";
}

export function readLlmEnv(env: LlmEnv = process.env): {
  key: string;
  endpoint: string;
  model: string;
} | null {
  if (!languageModelConfigured(env)) return null;
  return {
    key: env.LLM_API_KEY as string,
    endpoint: env.LLM_ENDPOINT as string,
    model: env.LLM_MODEL as string,
  };
}
