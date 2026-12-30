import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceHours, approveAction, readState, startHero, stepCase } from "../server/session";
import { clearStore, memoryStore, readFromStore, writeToStore } from "./demo-store";

test("state survives a refresh when it is stored and read back", async () => {
  const store = memoryStore();
  let view = startHero();
  view = await stepCase(view.snapshot, view.caseId);
  const proposed = view.actions.find((action) => action.status === "proposed");
  assert.ok(proposed);
  view = approveAction(view.snapshot, proposed.id, "demo reviewer");
  view = advanceHours(view.snapshot, 1);
  writeToStore(store, view.snapshot);

  const restoredSnapshot = readFromStore(store);
  assert.ok(restoredSnapshot);
  const restored = readState(restoredSnapshot);
  assert.equal(restored.now, view.now);
  assert.equal(restored.caseId, "DX-1042");
  assert.equal(restored.actions.find((action) => action.id === proposed.id)?.status, "sent");
  assert.equal(restored.audit.some((entry) => entry.step === "approve"), true);
  assert.equal(restored.audit.some((entry) => entry.step === "sent"), true);
});

test("reset clears only one session store", async () => {
  const left = memoryStore();
  const right = memoryStore();
  const leftView = advanceHours(startHero().snapshot, 3);
  const rightView = advanceHours(startHero().snapshot, 6);
  writeToStore(left, leftView.snapshot);
  writeToStore(right, rightView.snapshot);

  clearStore(left);
  writeToStore(left, startHero().snapshot);

  const leftRestored = readFromStore(left);
  const rightRestored = readFromStore(right);
  assert.ok(leftRestored);
  assert.ok(rightRestored);
  assert.equal(readState(leftRestored).now, "2026-04-06T09:00:00.000Z");
  assert.equal(readState(rightRestored).now, "2026-04-06T15:00:00.000Z");
});

test("two stores stay independent", () => {
  const left = memoryStore();
  const right = memoryStore();
  const moved = advanceHours(startHero().snapshot, 5);
  writeToStore(left, moved.snapshot);
  writeToStore(right, startHero().snapshot);
  assert.equal(readState(readFromStore(left)!).now, "2026-04-06T14:00:00.000Z");
  assert.equal(readState(readFromStore(right)!).now, "2026-04-06T09:00:00.000Z");
});
