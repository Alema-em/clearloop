import { readLlmEnv, type LlmEnv } from "./config";

/**
 * Synthetic demo text only. Real health data must never be sent to an
 * overseas model. A live deployment would need UAE-hosted infrastructure and
 * a review of the UAE health-data law (Federal Law No. 2 of 2019).
 */

export type CompleteOptions = {
  env?: LlmEnv;
  fetchImpl?: typeof fetch;
  system: string;
  user: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stripFence(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function parseJsonText(text: string): unknown {
  return JSON.parse(stripFence(text)) as unknown;
}

function contentFromChoice(payload: Record<string, unknown>): string | null {
  const choices = payload.choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const first = choices[0];
  if (!isRecord(first)) return null;
  if (typeof first.text === "string") return first.text;
  const message = first.message;
  if (!isRecord(message)) return null;
  if (typeof message.content === "string") return message.content;
  return null;
}

/** Pull a JSON object out of a provider-agnostic chat or plain JSON response. */
export function extractModelJson(payload: unknown): unknown {
  if (typeof payload === "string") return parseJsonText(payload);
  if (!isRecord(payload)) throw new Error("model response was not an object");
  if (payload.ok === true || payload.ok === false || isRecord(payload.event) || typeof payload.subject === "string") {
    return payload;
  }
  const content = contentFromChoice(payload);
  if (content === null) throw new Error("model response had no JSON content");
  return parseJsonText(content);
}

export function tokenCountFromPayload(payload: unknown): number | null {
  if (!isRecord(payload) || !isRecord(payload.usage)) return null;
  const total = payload.usage.total_tokens;
  if (typeof total === "number" && Number.isFinite(total)) return total;
  const prompt = payload.usage.prompt_tokens;
  const completion = payload.usage.completion_tokens;
  if (typeof prompt === "number" && typeof completion === "number") return prompt + completion;
  return null;
}

export async function completeJson(options: CompleteOptions): Promise<unknown> {
  const result = await completeJsonMeta(options);
  return result.output;
}

export async function completeJsonMeta(options: CompleteOptions): Promise<{
  output: unknown;
  tokens: number | null;
  latencyMs: number;
}> {
  const configured = readLlmEnv(options.env ?? process.env);
  if (!configured) throw new Error("language model is not configured");
  const fetchImpl = options.fetchImpl ?? fetch;
  const started = Date.now();
  const response = await fetchImpl(configured.endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${configured.key}`,
    },
    body: JSON.stringify({
      model: configured.model,
      temperature: 0,
      messages: [
        { role: "system", content: options.system },
        { role: "user", content: options.user },
      ],
    }),
  });
  if (!response.ok) throw new Error("language model request failed");
  const payload: unknown = await response.json();
  return {
    output: extractModelJson(payload),
    tokens: tokenCountFromPayload(payload),
    latencyMs: Date.now() - started,
  };
}
