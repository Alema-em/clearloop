import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LOOP_PAUSE_S,
  LOOP_TRAVEL_S,
  NODE_SIZE,
  RELAY_PARTIES,
  easeInOutCubic,
  loopCurveT,
  nearestNode,
  nodeDistance,
  nodePosition,
  posterPercents,
  storyCurveT,
  storyStepIndex,
} from "./relay";

test("the four relay nodes sit on an even ring and do not overlap", () => {
  assert.equal(RELAY_PARTIES.length, 4);
  const gap = nodeDistance(0, 1);
  assert.ok(gap > NODE_SIZE * 1.6, `nodes are too close: ${gap}`);
  for (let index = 0; index < 4; index += 1) {
    assert.ok(Math.abs(nodeDistance(index, index + 1) - gap) < 1e-9);
  }
  const top = nodePosition(0);
  const right = nodePosition(1);
  const bottom = nodePosition(2);
  const left = nodePosition(3);
  assert.ok(top.y > 0);
  assert.ok(right.x > 0);
  assert.ok(bottom.y < 0);
  assert.ok(left.x < 0);
});

test("story progress moves the baton to the matching node", () => {
  assert.equal(storyStepIndex(0), 0);
  assert.equal(storyStepIndex(0.24), 0);
  assert.equal(storyStepIndex(0.25), 1);
  assert.equal(storyStepIndex(0.5), 2);
  assert.equal(storyStepIndex(0.99), 3);
  assert.equal(storyCurveT(0), 0);
  assert.ok(Math.abs(storyCurveT(0.25) - 0.25) < 1e-9);
  assert.ok(Math.abs(storyCurveT(0.5) - 0.5) < 1e-9);
  assert.equal(storyCurveT(1), 0.75);
  assert.equal(nearestNode(storyCurveT(0)), 0);
  assert.equal(nearestNode(storyCurveT(0.25)), 1);
  assert.equal(nearestNode(storyCurveT(0.5)), 2);
  assert.equal(nearestNode(storyCurveT(1)), 3);
});

test("the hero loop pauses on each node and eases between them", () => {
  assert.equal(loopCurveT(0), 0);
  assert.equal(loopCurveT(LOOP_PAUSE_S * 0.5), 0);
  const mid = loopCurveT(LOOP_PAUSE_S + LOOP_TRAVEL_S * 0.5);
  assert.ok(mid > 0 && mid < 0.25);
  assert.equal(loopCurveT(LOOP_PAUSE_S + LOOP_TRAVEL_S), 0.25);
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(1), 1);
  assert.ok(easeInOutCubic(0.5) === 0.5);
});

test("poster positions follow the same ring as the scene", () => {
  const top = posterPercents(0);
  const right = posterPercents(1);
  assert.ok(top.top < 50);
  assert.ok(right.left > 50);
  assert.ok(Math.abs(top.left - 50) < 0.01);
});
