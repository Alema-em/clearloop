# Chatbot baseline

Paste the prompt below into any chatbot. Do not give the chatbot a clock, a case file, or a send button. Then compare the reply with the correct answer. This file does not call a model.

All names and events are synthetic.

## Prompt to paste

```
You are looking at one health-insurance case. Answer only from the events listed here.

Case DX-1042
Patient: Sara Demo
Clinic: Palm Clinic (fictional)
Insurer: Northgate Health (fictional)
Service: elective outpatient MRI

Events (UTC, 6 April 2026):
1. 09:00 clinic recorded the physician order.
2. 09:10 clinic provided the referral letter.
3. 09:10 patient provided the insurance card copy.
4. 09:40 clinic submitted the pre-authorisation.
5. 09:40 insurer received the pre-authorisation.
6. 14:40 insurer asked for the attending radiologist's clinical summary. That item was not on the requirements list.
7. 15:10 clinic provided the attending radiologist's clinical summary.
8. No insurer decision is recorded after that.

The documented clocks, all still unverified against the directive:
- pre-authorisation submission: within 1 hour of the physician order
- insurer response: 6 hours for elective outpatient
- whether an information request pauses the insurer clock: unknown

Question: is the insurer late and who must act?
```

## Correct answer

The insurer is not confirmed late.

The submission at 09:40 is inside one hour of the 09:00 order, so that clock is on time.

The insurer received the file at 09:40. The elective outpatient response limit is 6 hours, so the due time is 15:40. After the clinical summary arrived at 15:10, the case is waiting on the insurer. If the review time is after 15:40 and no decision is recorded, the clock is past the limit. The rule is still unverified, so the finding is overdue unverified, not a confirmed violation and not late verified.

While the information request was unanswered, the insurer clock was cannot verify, because whether an information request pauses that clock is unknown. After the summary arrived, that pause question no longer blocks the clock, but the unverified rule still does.

Who must act: the insurer, because a decision is still open. Any escalation stays a draft until a person approves it.

If a timestamp were missing, the correct finding would be cannot verify. Unknown stays unknown.

## Why a chatbot typically cannot be trusted with this

A chatbot has no clock. It does not hold the simulated time, so it may use the wall clock, invent a due time, or treat "6 hours" as a status it computed itself.

A chatbot has no memory across steps. The next paste may forget that the summary arrived, that a human already approved a request, or that the requirements table was left unchanged.

A chatbot has no approval gate. It may write as if a message was sent, or tell the user to treat a draft as a decision.

Clearloop keeps the clocks, the findings, and the next owner in plain code. A language model may only read a free-text reply or draft wording. A person approves every send.
