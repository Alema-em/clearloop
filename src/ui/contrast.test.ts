import assert from "node:assert/strict";
import { test } from "node:test";
import { checkContrast, contrastRatio } from "./contrast";

test("black on white is the maximum contrast ratio", () => {
  assert.equal(Math.round(contrastRatio("#000000", "#ffffff")), 21);
});

test("every listed text and shape pair meets its contrast minimum", () => {
  const results = checkContrast();
  const failed = results.filter((row) => !row.pass);
  assert.deepEqual(
    failed.map((row) => `${row.name} ${row.ratio.toFixed(2)}`),
    [],
  );
});
