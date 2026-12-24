# Evaluation

Entry point for `npm run eval`. Scores deadline accuracy, unknown-state handling, next owner, missing documents, approval compliance, audit-log completeness, and false accusations against the hand-written key in groundTruth.json. Also scores the mock reader on 40 training messages in readerCases.json and 30 held-out messages in readerHeldOut.json, and the LLM reader when a key, endpoint, and model are set. The training score can be inflated. The held-out score is reported separately. Writes eval-report.md and eval-report.json.
