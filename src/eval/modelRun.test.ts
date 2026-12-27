import assert from "node:assert/strict";
import { test } from "node:test";
import { runModelEval } from "./modelRun";

test("model eval skips and exits cleanly when no key is set", async () => {
  const previous = {
    key: process.env.LLM_API_KEY,
    endpoint: process.env.LLM_ENDPOINT,
    model: process.env.LLM_MODEL,
  };
  delete process.env.LLM_API_KEY;
  delete process.env.LLM_ENDPOINT;
  delete process.env.LLM_MODEL;
  try {
    const result = await runModelEval();
    assert.equal(result.skipped, true);
    assert.equal(result.report, "skipped");
  } finally {
    if (previous.key !== undefined) process.env.LLM_API_KEY = previous.key;
    if (previous.endpoint !== undefined) process.env.LLM_ENDPOINT = previous.endpoint;
    if (previous.model !== undefined) process.env.LLM_MODEL = previous.model;
  }
});
