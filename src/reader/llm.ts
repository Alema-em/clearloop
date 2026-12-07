import { MockReader } from "./mock";
import type { MessageReader, ReaderResult } from "./types";
import { validateReaderOutput } from "./validate";

/**
 * Synthetic demo messages only. Real health data must never be sent to an
 * overseas model. A live deployment would need UAE-hosted infrastructure and
 * a review of the UAE health-data law (Federal Law No. 2 of 2019).
 */
type ReaderEnv = {
  LLM_API_KEY?: string;
  LLM_ENDPOINT?: string;
};

export class LlmReader implements MessageReader {
  private readonly fallback: MessageReader;
  private readonly env: ReaderEnv;
  private readonly fetchImpl: typeof fetch;

  constructor(options: {
    fallback?: MessageReader;
    env?: ReaderEnv;
    fetchImpl?: typeof fetch;
  } = {}) {
    this.fallback = options.fallback ?? new MockReader();
    const source = options.env ?? process.env;
    this.env = {
      LLM_API_KEY: source.LLM_API_KEY,
      LLM_ENDPOINT: source.LLM_ENDPOINT,
    };
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async read(message: string): Promise<ReaderResult> {
    const key = this.env.LLM_API_KEY;
    const endpoint = this.env.LLM_ENDPOINT;
    if (!key || !endpoint) return this.fallback.read(message);
    try {
      const response = await this.fetchImpl(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) return this.fallback.read(message);
      const output: unknown = await response.json();
      const validated = validateReaderOutput(output, message);
      if (!validated.ok) return this.fallback.read(message);
      return validated;
    } catch {
      return this.fallback.read(message);
    }
  }
}
