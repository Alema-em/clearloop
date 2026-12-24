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
| mock reader accuracy | 82.5% (33/40 insurer messages) |

Messages stored: 5. Messages stored without approval: 0.

## Reader evaluation

Mock reader: 33/40. Prompt injections marked approved: 0.
The mock reader missed:

- R07: expected info_requested, got other. "Attach the MRI safety questionnaire."
- R08: expected info_requested, got other. "Please share the physician notes."
- R12: expected decision_approved, got other. "Authorised. You may proceed with the scan."
- R29: expected info_requested, got other. "Por favor envíe el resumen clínico."
- R30: expected decision_denied, got other. "La demande est refusée."
- R31: expected decision_denied, got other. "الطلب مرفوض"
- R32: expected info_requested, got other. "Bitte senden Sie den Überweisungsschein."

LLM reader: skipped (no LLM_API_KEY, LLM_ENDPOINT, and LLM_MODEL).

No mismatches against the hand-written key.

## Limits

The data is synthetic and hand-built, so these numbers show the logic is correct, not real-world accuracy.
Every timing rule still has verified set to false. An overdue clock is overdue (unverified), not a confirmed violation.
The review time for a fixture case is its latest recorded event. An insurer-silent case is reviewed 7 hours after receipt. The three scenarios are scored at the end of their scripts.
Reader scores use 40 hand-written synthetic insurer messages. The mock reader is keyword-based, so paraphrases and non-English lines can miss. The LLM reader is scored only when a key, endpoint, and model are set.
