import assert from "node:assert/strict";
import { test } from "node:test";
import { languageModelConfigured, languageModelStatus } from "./config";

test("the language model stays off unless key, endpoint, and model are all set", () => {
  assert.equal(languageModelConfigured({}), false);
  assert.equal(languageModelConfigured({ LLM_API_KEY: "k", LLM_ENDPOINT: "https://llm.example.test" }), false);
  assert.equal(
    languageModelConfigured({
      LLM_API_KEY: "k",
      LLM_ENDPOINT: "https://llm.example.test",
      LLM_MODEL: "demo-model",
    }),
    true,
  );
  assert.equal(languageModelStatus({}), "off");
});
