import assert from "node:assert/strict";
import { test } from "node:test";
import { CASE_PATH, REGULATOR_PATH, STORY_PATH, casePath } from "./routes";

test("the live app lives under /app and the story stays at /", () => {
  assert.equal(STORY_PATH, "/");
  assert.equal(CASE_PATH, "/app");
  assert.equal(REGULATOR_PATH, "/app/regulator");
  assert.equal(casePath(), "/app");
  assert.equal(casePath("DX-1042"), "/app?case=DX-1042");
});
