import assert from "node:assert/strict";
import { test } from "node:test";
import { SimClock } from "./clock";

const START = new Date("2026-04-06T09:00:00.000Z");

test("the simulated clock moves only when advance is called", () => {
  const clock = new SimClock(START);
  assert.equal(clock.now().toISOString(), "2026-04-06T09:00:00.000Z");
  clock.advance(1);
  assert.equal(clock.now().toISOString(), "2026-04-06T10:00:00.000Z");
  clock.advance(0.5);
  assert.equal(clock.now().toISOString(), "2026-04-06T10:30:00.000Z");
  clock.reset();
  assert.equal(clock.now().toISOString(), "2026-04-06T09:00:00.000Z");
});

test("advance rejects a negative interval", () => {
  const clock = new SimClock(START);
  assert.throws(() => clock.advance(-1), /non-negative/);
});
