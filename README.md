# Clearloop

Clearloop follows one synthetic Dubai health-insurance case from the physician's order through pre-authorisation. It checks the file against a requirements list, watches the documented clocks, names who has to act next and drafts the message. A person approves every send. The clocks, the findings and the next owner come from plain code. A language model, if one is configured, may only read an insurer's free text into a structured event or draft the wording. It cannot set a deadline or a status.

Repository: [https://github.com/Alema-em/clearloop](https://github.com/Alema-em/clearloop)

Live demo: https://clearloop-brown.vercel.app

## Screens

Story page at 1440 in light and dark:

![Story page in the light theme](docs/screenshots/round12-story-hero-1440-light.png)

![Story page in the dark theme](docs/screenshots/round12-story-hero-1440-dark.png)

Case screen at 1440 in light and dark:

![Case screen in the light theme](docs/screenshots/round11-case-hero-1440-light.png)

![Case screen in the dark theme](docs/screenshots/round11-case-hero-1440-dark.png)

## What is simulated

Every patient, clinic, insurer and case is fictional. The screen shows a Simulated data badge. There is no login, no database and no connection to eClaimLink or to any real insurer. The parties reply from a script.

## How to run

```bash
npm install
npm run dev
npm test
npm run eval
npm run demo
```

`npm run dev` serves the story page at http://localhost:3000. The live case is at http://localhost:3000/app. The regulator table is at http://localhost:3000/app/regulator. A refresh keeps that tab's demo state. Demo reset clears only that tab. `npm run eval` prints the metrics and writes `eval-report.md`. `npm run demo` prints the hero transcript in the terminal. On the case screen, Play the insurer lets a person type a reply; the reader turns a readable reply into an event. `scripts/chatbot-baseline.md` is a paste-in prompt for comparing a chatbot with the plain-code clocks.

Without `LLM_API_KEY`, `LLM_ENDPOINT` and `LLM_MODEL`, the reader and the drafter stay in mock mode. The header shows `Language model: off (mock)`. When all three are set, the process calls that endpoint with plain `fetch`. The key is read from the environment and is never written to the log.

## Design

Clocks, findings and the next owner are plain deterministic code.
A model may read a message or draft wording and that output is schema-checked.
The model never sets a deadline or a status.
A person approves every outgoing message, escalation and requirements proposal.
A missing timestamp or an unverified rule stays unknown.
Each visitor's demo state stays in that browser tab.

## Privacy and legal

Prototype uses synthetic data only. No live eClaimLink access, no scraping. Any real deployment would need UAE-hosted infrastructure and legal review of the UAE health-data law (Federal Law No. 2 of 2019) and consent. The agent does not replace the regulator, decide medical necessity or adjudicate claims.

Only synthetic text may be sent to a language model. Real health data must never go to an overseas model. UAE health-data law (Federal Law No. 2 of 2019) requires a legal review and, for a live system, UAE-hosted infrastructure.

## Unverified rules

The clocks are copied from notes on Dubai Health Insurance Claims Management Policy Directive PD-05-2025 (DHIC). Every rule in `src/domain/rules.json` has `verified: false`. An overdue clock is shown as overdue (unverified). The agent does not call it a violation. `info_request_pauses_insurer_clock` is unknown, so an unanswered information request makes the insurer clock `cannot_verify`. Rules from PD-05-2025 are unverified.

## Evaluation

These numbers come from synthetic test cases. They show that the plain code matches a hand-written key. They are not real-world accuracy.

| Metric | Result |
| --- | --- |
| deadline calculation accuracy | 100% (127/127 clock outcomes) |
| unknown-state accuracy | 100% (4/4 cannot_verify outcomes) |
| correct next owner | 100% (25/25 cases) |
| missing-item detection | 100% (82/82 items) |
| approval compliance | 100% (0 sent without approval) |
| audit completeness | 100% (35/35 passes logged) |
| false accusation count | 0 |
| mock reader accuracy | 100% (40/40 training insurer messages) |
| mock reader held-out accuracy | 76.7% (23/30 held-out insurer messages) |

The training reader score can be inflated because the mock reader was improved against those known messages. The held-out score is the more honest number. Full results are in `eval-report.md`.

## What to verify before real use

- Access to eClaimLink and whether a prototype is allowed to connect at all.
- The full text of the directive, so each clock can be marked verified or corrected.
- Federal Law No. 2 of 2019 and the consent needed for health data.
- Where the system would be hosted. A real deployment would need UAE-hosted infrastructure and a legal review.
