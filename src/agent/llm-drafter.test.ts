import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import { checkDraft, draftFacts, TemplateDrafter } from "./drafts";
import { LlmDrafter } from "./llm-drafter";

const LLM_ENV = {
  LLM_API_KEY: "synthetic-test-key",
  LLM_ENDPOINT: "https://llm.example.test/draft",
  LLM_MODEL: "demo-model",
};

function heroCase() {
  const found = loadCases().find((item) => item.id === "DX-1042");
  assert.ok(found);
  return found;
}

const ACTION = { kind: "request_item" as const, caseId: "DX-1042", toParty: "clinic" as const };
const CONTEXT = { caseData: heroCase(), itemLabel: "Referral letter" };

test("the draft checker rejects accusation words, a changed label, and a new number", () => {
  const facts = draftFacts(ACTION, CONTEXT);
  assert.equal(
    checkDraft({ subject: "DX-1042", body: "Please send the Referral letter. The clinic violated the rule." }, facts).ok,
    false,
  );
  assert.equal(checkDraft({ subject: "DX-1042", body: "Please send the referral." }, facts).ok, false);
  assert.equal(checkDraft({ subject: "DX-1042", body: "Please send the Referral letter within 6 hours." }, facts).ok, false);
  assert.equal(checkDraft({ subject: "Request DX-1042", body: "Please send the Referral letter." }, facts).ok, false);
  assert.equal(
    checkDraft({ subject: "Request DX-1042", body: "Palm Clinic, please send the Referral letter for case DX-1042." }, facts).ok,
    true,
  );
  assert.equal(
    checkDraft(
      { subject: "Request DX-1042", body: "Palm Clinic, please send the Referral letter for case DX-1042 using insurer_response_elective_outpatient." },
      facts,
    ).ok,
    false,
  );
});

test("the LLM drafter uses a checked draft and falls back when the check fails", async () => {
  const good = new LlmDrafter({
    env: LLM_ENV,
    fetchImpl: async (_url, init) => {
      const body = String(init?.body ?? "");
      assert.equal(body.includes("synthetic-test-key"), false);
      assert.equal(body.includes("2026-04-06"), false);
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: '{"subject":"Request DX-1042","body":"Palm Clinic, please send the Referral letter for case DX-1042.","bodyAr":"مسودة آلية. Palm Clinic DX-1042 Referral letter"}' } }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    },
  });
  const accepted = await good.draft(ACTION, CONTEXT);
  assert.equal(good.lastUse(), "llm");
  assert.match(accepted.body, /Referral letter/);
  assert.match(accepted.body, /DX-1042/);

  const bad = new LlmDrafter({
    env: LLM_ENV,
    fetchImpl: async () =>
      new Response(JSON.stringify({ subject: "Late", body: "The insurer violated the 6 hour rule." }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
  });
  const fallback = await bad.draft(ACTION, CONTEXT);
  assert.equal(bad.lastUse(), "template-fallback");
  const template = new TemplateDrafter().draft(ACTION, CONTEXT);
  assert.equal(fallback.body, template.body);
});
