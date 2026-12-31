import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  STORY_FOOTER,
  STORY_HEADLINE,
  STORY_NUMBERS,
  STORY_NUMBERS_NOTE,
  STORY_CLOCKS,
  STORY_CLOCKS_NOTE,
  STORY_RUN_LINE,
  STORY_PROMISES,
  STORY_DEMO_URL,
  STORY_REPO_URL,
  STORY_STEP_DETAILS,
  STORY_STEPS,
  STORY_SUB,
} from "./story";

test("the story page keeps the honest v3 lines", () => {
  assert.equal(STORY_HEADLINE, "Every approval is a relay.");
  assert.match(STORY_SUB, /whose turn it is/);
  assert.equal(STORY_STEPS.length, 4);
  assert.equal(STORY_STEP_DETAILS.length, 4);
  assert.match(STORY_STEP_DETAILS[3], /6 hours/);
  assert.match(STORY_STEP_DETAILS[3], /clock, not the claim/);
  assert.doesNotMatch(STORY_STEP_DETAILS.join(" "), /verified: true/);
  assert.equal(STORY_PROMISES.length, 3);
  assert.equal(STORY_PROMISES[0].title, "Plain code decides deadlines.");
  assert.equal(STORY_PROMISES[1].title, "A person approves everything.");
  assert.equal(STORY_PROMISES[2].title, "Unknown stays unknown.");
  assert.match(STORY_PROMISES[2].body, /cannot verify/);
  assert.deepEqual(
    STORY_NUMBERS.map((item) => `${item.head}/${item.of}`),
    ["127/127", "25/25", "82/82", "23/30"],
  );
  assert.equal(STORY_NUMBERS[3].weak, true);
  assert.match(STORY_NUMBERS[3].context, /Shown on purpose/);
  assert.match(STORY_NUMBERS_NOTE, /synthetic/);
  assert.equal(STORY_CLOCKS.length, 3);
  assert.match(STORY_CLOCKS[0].detail, /1 hour/);
  assert.match(STORY_CLOCKS[1].detail, /6 hours/);
  assert.match(STORY_CLOCKS[2].detail, /45 days/);
  assert.match(STORY_CLOCKS_NOTE, /unverified/);
  assert.equal(STORY_RUN_LINE, "Watch one case move from order to outcome.");
  assert.match(STORY_FOOTER, /unverified/);
  assert.doesNotMatch(STORY_FOOTER, /verified: true/);
  assert.equal(STORY_REPO_URL, "https://github.com/Alema-em/clearloop");
  assert.equal(STORY_DEMO_URL, "https://clearloop-brown.vercel.app");
});

test("honest number tiles keep a fluid figure and min-width 0", () => {
  const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.story-tile \{[^}]*min-width:\s*0/);
  assert.match(css, /\.story-tile-number \{[^}]*clamp\(/);
  assert.match(css, /\.story-number-grid \{[^}]*minmax\(0,\s*1fr\)/);
});
