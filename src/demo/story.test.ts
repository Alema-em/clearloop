import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceHours, loadNamedScenario, playHeroStory, readState, resetDemo } from "../server/session";
import { DEMO_START, HERO_STORY } from "./story";

test("demo reset always returns the hero case to 09:00 in under a second", () => {
  const late = advanceHours(loadNamedScenario("provider-late").snapshot, 7);
  const started = Date.now();
  const view = resetDemo();
  const elapsed = Date.now() - started;
  assert.equal(view.caseId, "DX-1042");
  assert.equal(view.scenario, "hero");
  assert.equal(view.now, DEMO_START);
  assert.equal(view.actions.length, 0);
  assert.equal(late.now, "2026-04-06T16:00:00.000Z");
  assert.ok(elapsed < 1000, `reset took ${elapsed}ms`);
});

test("the story script plays the hero case through the session API and stops at the unsent escalation", async () => {
  assert.equal(HERO_STORY.length, 12);
  const view = await playHeroStory();
  assert.equal(view.caseId, "DX-1042");
  assert.equal(view.now, "2026-04-06T16:00:00.000Z");
  assert.equal(view.events.find((event) => event.type === "info_requested")?.at, "2026-04-06T14:40:00.000Z");
  assert.equal(
    view.events.find((event) => event.detailLabel === "Attending radiologist's clinical summary")?.at,
    "2026-04-06T15:10:00.000Z",
  );
  const escalation = view.actions.find((action) => action.status === "proposed");
  assert.ok(escalation);
  assert.equal(escalation.kind, "escalate");
  assert.equal(escalation.toParty, "insurer");
  assert.match(escalation.subject, /Ask Northgate Health to confirm the status of DX-1042/);
  assert.equal(
    view.actions.some((action) => action.kind === "escalate" && action.status === "sent"),
    false,
  );
  assert.ok(view.findings.some((finding) => finding.outcome === "overdue_unverified"));
  assert.equal(view.findings.some((finding) => finding.outcome === "late_verified"), false);
  const restored = readState(view.snapshot);
  assert.equal(restored.now, view.now);
  assert.equal(restored.actions.find((action) => action.status === "proposed")?.id, escalation.id);
});
