import assert from "node:assert/strict";
import { test } from "node:test";
import { formatHoursPastDue } from "./hours";

test("hours past due never shows a negative number", () => {
  assert.equal(formatHoursPastDue(-1), "not yet due");
  assert.equal(formatHoursPastDue(-0.5), "not yet due");
  assert.equal(formatHoursPastDue(0), "0 h");
  assert.equal(formatHoursPastDue(2), "2 h");
  assert.equal(formatHoursPastDue(1.5), "1.5 h");
  assert.equal(formatHoursPastDue(null), "not timed");
});
