# Clearloop pitch outline

Five minutes. Ten slides. Synthetic data only.

## Slide 1. The problem

Headline: One MRI case is split across a clinic, an insurer, a patient and a regulator.

Bullets:
- The clinic holds the order and the missing papers.
- The insurer holds the clock and the free-text reply.
- The patient and the regulator each see only a piece of the same case.

Visual: hero start screen at 09:00, then `docs/screenshots/hero-1440-start.png` if that file is still the start view. Otherwise use the live 09:00 screen after Demo reset.

Speaker notes: A delayed pre-authorisation is hard to follow because no one party holds the whole file. The clinic, the insurer, the patient and the regulator each keep a different record. Clearloop is built to follow that one case from the order to the overdue window.

## Slide 2. What Clearloop does

Headline: Clearloop prepares the file, watches the clocks and drafts the next message.

Bullets:
- Before: it lists the missing referral and card and asks the holder.
- During: it records the insurer ask and starts the response clock.
- After: it proposes a requirements change and waits for a person.

Visual: live case screen. Show the missing-items moment, then the 16:00 escalation. Use `docs/screenshots/hero-1440-escalation.png`.

Speaker notes: Before the submit, the agent checks the file against the insurer list. During the wait, it reads the insurer message and keeps the clock in view. After a new ask, it can propose a table change and it never edits that table itself.

## Slide 3. Live demo

Headline: Play the whole story and stop at the unsent escalation.

Bullets:
- Demo reset returns the hero case to 09:00.
- Play the whole story walks the script with a pause between steps.
- The last draft asks Northgate Health to confirm DX-1042 and stays unsent.

Visual: live app. Click Demo reset, then Play the whole story. End on the 16:00 board with Approve still waiting.

Speaker notes: The demo uses fictional parties only. The story runs from the 09:00 order to the 16:00 overdue window. The escalation is drafted and it is not sent until a person approves it.

## Slide 4. How it works

Headline: The model may read, plan among allowed actions and write. Plain code keeps every clock.

Bullets:
- What the model does: reads insurer text, plans among allowed actions and writes drafts or explanations.
- What the model never does: it never sets a deadline, a finding or a send.
- Deadlines, findings and the next owner still come from deterministic code.

Visual: agent panel on the 16:00 screen, with Based on chips, the planner line and the audit log. Use `docs/screenshots/round9-hero-1440-arabic.png` if that file is present, otherwise `docs/screenshots/hero-1440-escalation.png`.

Speaker notes: The language model never sets a deadline, a finding or a send. If a model output fails its check, the mock reader, the rules planner or the template is used. Every step is written to the audit log.

## Slide 5. Why it is safe

Headline: Synthetic data, an approval gate, checked model output and unknown stays unknown.

Bullets:
- Every name on screen is fictional and marked SIMULATED DATA.
- Nothing is sent without a person and an audit row.
- The model never sets a deadline, a finding or a send.
- An unverified overdue clock is not called a confirmed breach.

Visual: header SIMULATED DATA badge, the Rule evidence disclosure, and the preview banner if it is on. Use `docs/screenshots/round9-hero-1440-evidence.png` and `docs/screenshots/round9-hero-1440-preview.png`.

Speaker notes: The prototype has no real patient file and no insurer connection. The model may read, plan and write. It never sets a deadline, a finding or a send. A real deployment would need UAE hosting and a legal review.

## Slide 6. How it is evaluated

Headline: The hand-written key matches the clocks. The held-out reader score is the honest one.

Bullets:
- Deadline accuracy 127/127. Next owner 25/25. Missing items 82/82.
- Approval compliance is 100 percent. False accusations: 0.
- Mock reader training score 40/40. Held-out score 23/30.

Visual: `eval-report.md` on screen, with the training and held-out lines both visible.

Speaker notes: The clock numbers show that the plain code matches the hand-written key on synthetic cases. The training reader score can be inflated because the mock reader was improved against those 40 messages. The held-out score is 23 out of 30 and the data is still synthetic.

## Slide 7. Today and later

Headline: The prototype follows one fictional case on one screen.

Bullets:
- Today: hero case, 25-case regulator table, mock reader, approval gate.
- Today: rules stay unverified and the data stays synthetic.
- Later: directive check, real insurer lists and a hosted demo.

Visual: regulator table. Use `docs/screenshots/regulator-1440.png`.

Speaker notes: What exists today is a working demo with tests and an evaluation report. It does not connect to eClaimLink or to a real clinic. The next work is verification and a public host.

## Slide 8. Dubai rules roadmap

Headline: Every clock is still marked unverified until the directive is read.

Bullets:
- Read PD-05-2025 and set verified only after that check.
- Replace the sample insurer lists with real published requirements.
- Keep unknown rules as cannot verify until they are confirmed.

Visual: Timing findings with "Rule not yet verified" on the 16:00 screen.

Speaker notes: The current limits come from notes on the Dubai claims directive. The author has not marked any rule verified. The roadmap is to read the directive, check each clock and then update the table.

## Slide 9. The ask

Headline: Clearloop needs a directive check, a public demo host and a Youth category review.

Bullets:
- Time with someone who can read the directive.
- A public demo with the language model left off.
- Feedback on whether the 16:00 moment is clear in five minutes.

Visual: live 16:00 escalation, then the regulator table.

Speaker notes: The ask is practical. The clocks need a human check against the directive. The public demo should run with no model key. The last need is a clear five-minute telling of the case.

## Slide 10. Why the Youth category

Headline: This is a student prototype that keeps the hard judgements in plain code.

Bullets:
- The Youth category fits a first working agent with honest limits.
- The demo shows the approval gate and the unverified clock.
- The next step is verification and a public host.

Visual: title card with CLEARLOOP and SIMULATED DATA, then the 16:00 screen.

Speaker notes: The project is a youth prototype for the Dubai Create AI Agents Championship. It shows an agent that follows one case and asks before it sends. The limits are written down so a reviewer can see what is still open.
