import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { HEADER_WIDTHS, headerOverflows } from "./header";

test("the workspace header fits the listed widths", () => {
  const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
  const workspace = readFileSync(new URL("../../app/workspace.tsx", import.meta.url), "utf8");
  assert.match(css, /\.workspace-header[\s\S]*overflow-x:\s*clip/);
  assert.match(css, /\.summary-strip[\s\S]*flex-wrap:\s*wrap/);
  assert.match(css, /@media \(max-width: 900px\)[\s\S]*\.header-end\.phone-tools/);
  assert.match(workspace, /More/);
  assert.match(workspace, /Filters/);
  for (const width of HEADER_WIDTHS) {
    assert.equal(headerOverflows(width), false, String(width));
  }
});
