# Clearloop evaluation

Synthetic data only. The key in src/eval/groundTruth.json was written by hand.

| Metric | Result |
| --- | --- |
| deadline calculation accuracy | 100% (127/127 clock outcomes) |
| unknown-state accuracy | 100% (4/4 cannot_verify outcomes) |
| correct next owner | 100% (25/25 cases) |
| missing-item detection | 100% (82/82 items) |
| approval compliance | 100% (0 sent without approval) |
| audit completeness | 100% (35/35 passes logged) |
| false accusation count | 0 (0 accusing drafts) |
| mock reader accuracy | 100% (40/40 training insurer messages) |
| mock reader held-out accuracy | 76.7% (23/30 held-out insurer messages) |

Messages stored: 5. Messages stored without approval: 0.

## Reader evaluation

Training set (readerCases.json): mock reader 40/40. Prompt injections marked approved: 0.
The mock reader matched every training case.

Held-out set (readerHeldOut.json): mock reader 23/30. Prompt injections marked approved: 0.
The mock reader missed these held-out cases:

- H01: expected info_requested, got other. "Please attach the implant card for this MRI."
- H02: expected info_requested, got other. "Kindly send the creatinine result before contrast."
- H03: expected info_requested, got other. "We still need the signed consent form."
- H08: expected decision_denied, got other. "We refuse this request: the service is not covered."
- H13: expected other, got decision_approved. "Approved, but the file is still incomplete."
- H14: expected other, got decision_denied. "The request is not denied and not approved."
- H26: expected info_requested, got other. "Please send the prior MRI images."

The training score can be inflated. The mock reader was improved against the training categories, and those 40 messages were already known. The held-out score is the more honest number. The held-out file was written before the reader change. After the first held-out score, one injection was read as approved, so the injection guard was widened. No other held-out miss was used to change the reader.

LLM reader: skipped (no LLM_API_KEY, LLM_ENDPOINT, and LLM_MODEL).

No mismatches against the hand-written key.

## Limits

The data is synthetic and hand-built, so these numbers show the logic is correct, not real-world accuracy.
Every timing rule still has verified set to false. An overdue clock is overdue (unverified), not a confirmed violation.
The review time for a fixture case is its latest recorded event. An insurer-silent case is reviewed 7 hours after receipt. The three scenarios are scored at the end of their scripts.
Reader scores use 40 training messages and 30 held-out messages, all synthetic and hand-written. The mock reader is keyword-based, so paraphrases and unseen wording can miss. The training score can be inflated. The LLM reader is scored only when a key, endpoint, and model are set.
Model numbers for the reader, planner, drafter, and explanations appear only after the owner runs npm run eval:model with a key, an endpoint, and a model name. No tuning on the held-out file is allowed.
