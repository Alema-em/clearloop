# Demo script

Spoken walkthrough for the hero case, then the regulator table, then the evaluation numbers. Simulated clock times are UTC on 6 April 2026. Leave Auto on. About four minutes.

## 0:00 — Open the case (20 seconds)

Click Demo mode. The clock returns to 09:00 and the caption reads "Agent notices missing items and asks before sending."

Say: This is Sara Demo, Palm Clinic, Northgate Health, an elective MRI. All of it is synthetic. The agent has compared the file with what this insurer asks for and found two gaps: the referral letter, held by the clinic, and the insurance card copy, held by the patient. Nothing has been sent.

## 0:20 — Approve the two requests (40 seconds)

Click Approve on the referral request, then Approve on the card request.

Say: Each draft waits. Approve is the only way a message leaves. The simulated clinic and patient answer at once, and the file is complete. The next card asks the clinic to submit the pre-authorisation. Approve that too. The submission itself is still in the future, at 09:40.

## 1:00 — On time, then an extra request (50 seconds)

Click +6h. The clock moves to 15:00.

Say: The clinic submitted at 09:40, inside one hour, so that clock is on time. At 14:40 the insurer wrote back and asked for the radiologist's clinical summary. That item is not on the requirements list. The caption now says the agent will not call the insurer late, because whether an information request pauses the insurer clock is an unverified rule. The finding is cannot verify. The next owner is the clinic.

## 1:50 — Ask the clinic for the summary (40 seconds)

Click Approve on the follow-up.

Say: The request goes to the clinic. The simulated clinic sends the summary ten minutes later, at 15:10. The insurer's six hours from 09:40 run until 15:40, and the clock is still 15:00, so the insurer is not overdue.

## 2:30 — Past the unverified limit (30 seconds)

Click +1h. The clock moves to 16:00.

Say: The summary is on file at 15:10. One hour later there is still no insurer decision. The six-hour mark has passed, and the rule is still unverified, so the finding is overdue unverified. The agent drafts an escalation and stops. It stays proposed until a person approves it. A proposal to add the clinical summary to the requirements can also wait for human review. Approving that proposal does not change the table and does not send a message. Captions can be switched off with the Captions button.

## 3:00 — Regulator view (30 seconds)

Open Regulator.

Say: These are the same 25 synthetic cases at this clock. Late verified is zero, because no rule has been checked against the directive. Overdue cases are labelled overdue unverified. The bars count which party owns those open delays. The note on the page says the counts are not violations, and there is no real data. Click a case id to open that file. The clock does not jump back.

## 3:30 — Evaluation (30 seconds)

Say: `npm run eval` scores the logic against a key that was written by hand. Deadline accuracy is 127 out of 127. Unknown-state accuracy is 4 out of 4: a missing or contradictory timestamp stays cannot verify. Next owner is 25 out of 25. Missing items are 82 out of 82. Approval compliance is 100 percent: zero messages stored without an approver. Every pass has an audit row, 35 out of 35. False accusations are zero. The report says these numbers show the logic on synthetic data. They are not a measure of real-world accuracy.
