import assert from "node:assert/strict";
import { test } from "node:test";
import { countUpFrame, formatCountUp, parseStoryNumber } from "./count-up";

test("story numbers split into a count and a tail", () => {
  assert.deepEqual(parseStoryNumber("127/127"), { head: 127, tail: "/127" });
  assert.deepEqual(parseStoryNumber("23/30"), { head: 23, tail: "/30" });
});

test("count-up reaches the real figure and reduced motion skips the climb", () => {
  assert.equal(countUpFrame(127, 0), 0);
  assert.equal(countUpFrame(127, 1), 127);
  assert.equal(formatCountUp("82/82", 0.5, false), "41/82");
  assert.equal(formatCountUp("82/82", 0.2, true), "82/82");
  assert.equal(formatCountUp("25/25", 1, false), "25/25");
});
