import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import groundTruth from "../eval/groundTruth.json";
import { datasetAsOf } from "./case-clock";

test("each dataset case has a display clock that matches the evaluation review time", () => {
  const cases = loadCases();
  assert.equal(cases.length, 25);
  for (const caseData of cases) {
    const key = groundTruth.cases.find((item) => item.id === caseData.id);
    assert.ok(key, caseData.id);
    assert.equal(datasetAsOf(caseData).toISOString(), key.asOf, caseData.id);
  }
});
