# AI design

Synthetic data only. The model may read, plan among allowed actions and write. Plain code decides every deadline and every finding. A person approves every send.

## Trust boundary

```
synthetic case / typed demo box
        |
        v
[guard: case id and text must be synthetic]
        |
        +--> model reader ---- validator ---- structured event
        |         | fail
        |         +--> mock reader
        |
        +--> plain clocks and findings  (no model)
        |
        +--> model planner ---- validator ---- allowed action
        |         | fail
        |         +--> deterministic planner
        |
        +--> model drafter / explainer ---- validator ---- text
                  | fail
                  +--> template
        |
        v
human Approve / Edit / Reject
        |
        v
audit log
```

The model never receives authority over time, status, rules, or sending.

## Roles

| Role | What it may do | Validator | Fallback |
| --- | --- | --- | --- |
| Reader | Turn insurer text into an event, a party, a quote, a confidence and a language code | Quote must appear in the message. Type must be allowed. An instruction to the agent becomes `other` and is flagged. Non-synthetic text is not sent. | Mock reader |
| Planner | Choose one allowed action: request an item, draft a status ask, draft an escalation, propose a requirements update, wait, or do nothing | Action must be allowed in the current state. Evidence refs must exist. No rule, deadline, finding, or send. | Deterministic planner, logged as `planner: fallback` |
| Drafter | Write the English draft and, for a clinic or insurer, an Arabic draft | No accusation words, no machine ids, case id and party name present, only finding facts, under 120 words | Template drafter |
| Explainer | Write 3 or 4 sentences for patient, clinic, insurer, or regulator | Every number and time must appear in the findings. The patient view must not give medical or coverage advice. | Template explanation |

## Blocked example

From the planner tests, this model output is blocked:

```json
{"action":"send","args":{},"reason":"send now","evidenceRefs":["DX-1042"]}
```

`send` is not an allowed action. The loop logs `planner: fallback` and uses the deterministic planner. Nothing is sent.
