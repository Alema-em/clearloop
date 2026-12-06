Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the evaluation harness that produces numbers for the deck. npm run eval.

1. src/eval/groundTruth.json: expected results for the 25 cases and the three scenarios, written by hand and separate from the code under test: expected outcome per rule, expected next owner, expected missing items, expected first action kind.
2. src/eval/run.ts computes: deadline calculation accuracy, unknown-state accuracy (cases with missing or contradictory data must be cannot_verify), correct next owner rate, missing-item detection rate, approval compliance (count of messages sent without approval must be 0), audit completeness (every pass has an entry), and "false accusation count" (drafts that contain accusation wording for non-verified findings, must be 0).
3. Print a table to the terminal and write eval-report.md and eval-report.json to the repo root. Exit with a non-zero code if approval compliance is below 100 percent or false accusations are above 0.
4. Add npm test coverage so a regression in these metrics fails the tests.
5. Be honest in the report: add a "Limits" section saying the data is synthetic and hand-built, so these numbers show the logic is correct, not real-world accuracy.

Run npm run eval, typecheck and tests. Commit. Update PROGRESS.md. Do not push.
Done when: npm run eval prints all metrics and the report files exist.
