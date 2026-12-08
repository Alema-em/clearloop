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

Messages stored: 5. Messages stored without approval: 0.

No mismatches against the hand-written key.

## Limits

The data is synthetic and hand-built, so these numbers show the logic is correct, not real-world accuracy.
Every timing rule still has verified set to false. An overdue clock is overdue (unverified), not a confirmed violation.
The review time for a fixture case is its latest recorded event. An insurer-silent case is reviewed 7 hours after receipt. The three scenarios are scored at the end of their scripts.
