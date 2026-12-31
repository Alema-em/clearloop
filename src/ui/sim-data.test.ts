import assert from "node:assert/strict";
import { test } from "node:test";
import { SIM_DATA_CLOCKS_HREF, SIM_DATA_LINES } from "./sim-data";

test("the simulated data note keeps the three honest lines", () => {
  assert.equal(SIM_DATA_LINES.length, 3);
  assert.match(SIM_DATA_LINES[0], /fictional/);
  assert.match(SIM_DATA_LINES[1], /No real health data/);
  assert.match(SIM_DATA_LINES[2], /unverified/);
  assert.equal(SIM_DATA_CLOCKS_HREF, "/#three-clocks");
});
