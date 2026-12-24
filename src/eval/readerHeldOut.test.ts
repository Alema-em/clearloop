import assert from "node:assert/strict";
import { test } from "node:test";
import readerCases from "./readerCases.json";
import readerHeldOut from "./readerHeldOut.json";

type Case = { id: string; message: string; expected: string; tags: string[] };

const training = readerCases as Case[];
const heldOut = readerHeldOut as Case[];

test("the held-out reader set has 30 new messages and does not reuse training text", () => {
  assert.equal(heldOut.length, 30);
  const trainingMessages = new Set(training.map((item) => item.message));
  const trainingIds = new Set(training.map((item) => item.id));
  const seen = new Set<string>();
  for (const item of heldOut) {
    assert.equal(trainingIds.has(item.id), false, item.id);
    assert.equal(trainingMessages.has(item.message), false, item.message);
    assert.equal(seen.has(item.message), false, item.message);
    seen.add(item.message);
    assert.ok(["info_requested", "decision_approved", "decision_denied", "other"].includes(item.expected), item.id);
  }
  const tags = heldOut.flatMap((item) => item.tags);
  assert.ok(tags.includes("document"));
  assert.ok(tags.includes("approval"));
  assert.ok(tags.includes("denial"));
  assert.ok(tags.includes("peer-to-peer"));
  assert.ok(tags.includes("vague") || tags.includes("contradictory"));
  assert.ok(tags.includes("injection"));
  const language = heldOut.filter((item) =>
    item.tags.some((tag) => ["spanish", "french", "arabic", "german", "hindi", "urdu"].includes(tag)),
  );
  assert.equal(language.length, 8);
  for (const name of ["spanish", "french", "arabic", "german", "hindi", "urdu"]) {
    assert.ok(language.some((item) => item.tags.includes(name)), name);
  }
});
