# Evaluation

Entry point for `npm run eval`. Scores deadline accuracy, unknown-state handling, next owner, missing documents, approval compliance, audit-log completeness, and false accusations against the hand-written key in groundTruth.json. Also scores the mock reader on 40 synthetic insurer messages in readerCases.json, and the LLM reader when a key, endpoint, and model are set. Writes eval-report.md and eval-report.json.
