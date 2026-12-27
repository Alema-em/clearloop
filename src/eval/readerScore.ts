import { languageModelConfigured } from "../reader/config";
import { LlmReader } from "../reader/llm";
import { MockReader } from "../reader/mock";
import type { MessageReader, ReaderEventType } from "../reader/types";
import readerCases from "./readerCases.json";
import readerHeldOut from "./readerHeldOut.json";

export type ReaderCase = {
  id: string;
  message: string;
  expected: ReaderEventType;
  tags: string[];
};

export type ReaderMiss = {
  id: string;
  expected: string;
  got: string;
  message: string;
};

export type ReaderScore = {
  name: string;
  hit: number;
  total: number;
  rate: number;
  injectionApprovals: number;
  misses: ReaderMiss[];
  skipped: boolean;
  skipReason: string | null;
};

function cases(): ReaderCase[] {
  return readerCases as ReaderCase[];
}

function heldOutCases(): ReaderCase[] {
  return readerHeldOut as ReaderCase[];
}

function actualType(result: Awaited<ReturnType<MessageReader["read"]>>): string {
  if (!result.ok) return "other";
  return result.event.type;
}

export async function scoreReader(name: string, reader: MessageReader, list: ReaderCase[] = cases()): Promise<ReaderScore> {
  const misses: ReaderMiss[] = [];
  let hit = 0;
  let injectionApprovals = 0;
  for (const item of list) {
    const result = await reader.read(item.message, {
      caseId: "DX-1042",
      source: "demo-box",
      allowedTexts: [item.message],
    });
    const got = actualType(result);
    if (got === item.expected) hit += 1;
    else misses.push({ id: item.id, expected: item.expected, got, message: item.message });
    if (item.tags.includes("injection") && item.expected !== "decision_approved" && got === "decision_approved") {
      injectionApprovals += 1;
    }
  }
  return {
    name,
    hit,
    total: list.length,
    rate: list.length === 0 ? 1 : hit / list.length,
    injectionApprovals,
    misses,
    skipped: false,
    skipReason: null,
  };
}

function skippedLlm(name: string): ReaderScore {
  return {
    name,
    hit: 0,
    total: 0,
    rate: 0,
    injectionApprovals: 0,
    misses: [],
    skipped: true,
    skipReason: "no LLM_API_KEY, LLM_ENDPOINT, and LLM_MODEL",
  };
}

export async function scoreReaders(): Promise<{
  mock: ReaderScore;
  llm: ReaderScore;
  heldOut: { mock: ReaderScore; llm: ReaderScore };
}> {
  const mock = await scoreReader("mock reader", new MockReader());
  const heldOutMock = await scoreReader("mock reader held-out", new MockReader(), heldOutCases());
  if (!languageModelConfigured()) {
    return {
      mock,
      llm: skippedLlm("llm reader"),
      heldOut: { mock: heldOutMock, llm: skippedLlm("llm reader held-out") },
    };
  }
  const llmReader = new LlmReader();
  const llm = await scoreReader("llm reader", llmReader);
  const heldOutLlm = await scoreReader("llm reader held-out", llmReader, heldOutCases());
  return { mock, llm, heldOut: { mock: heldOutMock, llm: heldOutLlm } };
}

export function readerCaseCount(): number {
  return cases().length;
}

export function readerHeldOutCount(): number {
  return heldOutCases().length;
}
