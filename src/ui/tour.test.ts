import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { advanceHours, loadNamedScenario, startHero } from "../server/session";
import {
  TOUR_STEPS,
  backTourStep,
  beginTour,
  closeTour,
  nextTourStep,
  pauseTour,
  playTour,
  sandboxFingerprint,
  startTourSandbox,
  tourDelayMs,
  visitorAfterTour,
} from "./tour";

const APP_SOURCES = [
  "../../app/workspace.tsx",
  "../../app/case-screen.tsx",
  "../../app/lane-board.tsx",
  "../../app/agent-panel.tsx",
]
  .map((path) => readFileSync(new URL(path, import.meta.url), "utf8"))
  .join("\n");

test("every tour step target exists in the rendered app", () => {
  assert.equal(TOUR_STEPS.length, 9);
  for (const step of TOUR_STEPS) {
    assert.match(APP_SOURCES, new RegExp(`data-demo="${step.target}"`));
  }
});

test("the tour ends in the visitor's original state", () => {
  const visitor = startHero().snapshot;
  const started = beginTour(visitor, "sandbox-1");
  const closed = closeTour(started);
  assert.equal(closed.state.open, false);
  assert.equal(visitorAfterTour(visitor, closed.visitor), true);
});

test("pausing stops the timer", () => {
  const started = beginTour(null, "sandbox-1");
  assert.equal(typeof tourDelayMs(started, false), "number");
  assert.equal(tourDelayMs(pauseTour(started), false), null);
  assert.equal(typeof tourDelayMs(playTour(pauseTour(started)), false), "number");
  assert.equal(tourDelayMs(started, true), null);
});

test("Back and Next work", () => {
  const started = beginTour(null, "sandbox-1");
  const next = nextTourStep(started);
  assert.equal(next.index, 1);
  assert.equal(backTourStep(next).index, 0);
  assert.equal(backTourStep(started).index, 0);
});

test("Escape closes the tour", () => {
  const started = beginTour(startHero().snapshot, "sandbox-1");
  const closed = closeTour(started);
  assert.equal(closed.state.open, false);
  assert.equal(closed.visitor?.caseId, "DX-1042");
});

test("two tours in a row start from the same sandbox state", async () => {
  const first = await startTourSandbox();
  const second = await startTourSandbox();
  assert.equal(sandboxFingerprint(first), sandboxFingerprint(second));
  assert.equal(first.caseId, "DX-1042");
  assert.equal(first.now, "2026-04-06T09:00:00.000Z");
  assert.equal(first.actions.some((action) => action.status === "proposed"), true);
});

test("the unknown tour step uses a cannot verify case", () => {
  const opened = loadNamedScenario("missing-timestamp");
  const view = advanceHours(opened.snapshot, 1);
  assert.equal(view.findings.some((finding) => finding.outcome === "cannot_verify"), true);
});
