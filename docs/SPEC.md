# Clearloop spec (prototype)

## One-line pitch
An agent that follows a Dubai health-insurance case across patient, clinic and insurer: it prepares
the file before the order is submitted, checks every step against the documented clocks with plain
code, tells whoever owns the next action what to do, drafts the follow-up, asks a human before
sending, and re-checks after every update. Unknown stays unknown.

## Parties
patient, clinic, insurer, regulator. All fictional: patient "Sara Demo", clinic "Palm Clinic (fictional)",
insurer "Northgate Health (fictional)" and a few more for the 25-case dataset.

## The three phases of one case
1. BEFORE: at the physician's order, the agent computes what this insurer asks for this service
   (requirements table), compares to what is on file, says who holds each missing item, drafts requests
   to patient and clinic, and submits only when the file is complete (or the human overrides).
2. DURING: the referee. Clocks are checked on every event and on every simulated clock tick.
3. AFTER: resubmission, payment clocks, and a proposal (never an automatic change) to update the
   requirements table when the insurer asked for something the table did not list.

## Hero scenario (build this first, make it flawless)
Case DX-1042, elective outpatient MRI.
1. 09:00 physician order recorded.
2. Agent readiness check: requirements for MRI at Northgate Health. Referral letter and prior report are
   missing. Referral held by clinic, insurance card copy held by patient. Agent drafts two requests,
   human approves, simulated parties reply, file complete.
3. 09:40 clinic submits pre-authorisation (within 1 hour: on_time, verified).
4. Insurer receipt event. Insurer replies with free text asking for an extra clinical report not on the
   requirements list. Message reader turns it into a structured event with an evidence quote.
5. Agent decides: next owner = clinic. It does NOT call the insurer late, because whether an information
   request pauses the insurer clock is an unverified rule, so the finding is cannot_verify with a reason.
6. Agent drafts a request to the clinic, human approves, simulated clinic uploads the report.
7. Agent re-checks, next owner = insurer, 6-hour clock starts (elective outpatient).
8. User fast-forwards 7 simulated hours. No insurer response. Finding: overdue_unverified (rule unverified)
   or late_verified only if the rule is marked verified. Agent asks the human before drafting an escalation.
9. Agent proposes adding "additional clinical report" to the requirements for this service, flagged for
   human review. It never edits the table itself.

Two short scenarios: provider submits late (late_verified, provider owner), and missing timestamp
(cannot_verify, agent refuses to judge).

## Rules (data, not code) - all start verified:false
- preauth submission: within 1 hour of physician order
- insurer response: 6 hours elective outpatient, 24 hours elective inpatient, immediate for emergency
- written emergency approval: within 24 hours (to verify)
- claims via eClaimLink only
- payment: 45 calendar days (initial claim), 30 calendar days (resubmission)
- first resubmission window: 21 calendar days (to verify the trigger)
- maximum two resubmissions
- delay fee 0.03% per day in specified cases; fines AED 10,000 / 20,000 / 50,000 by violation (informational only)
- info_request_pauses_insurer_clock: UNKNOWN (must yield cannot_verify)
Source for all: Dubai Health Insurance Claims Management Policy Directive PD-05-2025 (DHIC), effective
16 Nov 2025. The author has NOT read the full directive; every rule carries verified:false until checked.

## What is AI and what is not
- Plain deterministic code: clocks, state machine, findings, next-owner choice, readiness check.
- Language model (optional, behind an interface, mock by default): read an insurer's free-text message into a
  structured event with an evidence quote; draft the wording of requests. Output is schema-validated and the
  model never sets a deadline or a status.
- Human: approves every outgoing message, escalation and requirements-table change.

## Three kinds of compliance (never mix them)
regulatory (the directive's clocks), contractual (the policy), clinical (medical necessity).
The agent only judges regulatory timing. It says so on screen.

## Screen (one screen, desktop first)
- Header: case id, "SIMULATED DATA" badge, simulated clock with fast-forward buttons (+1h, +6h, +24h, +7d), reset.
- Role switcher: Patient | Clinic | Insurer | Regulator (same case, different view and wording).
- Whose-turn banner: owner, what they must do, clock status badge.
- Timeline: events with actor, time, source, provenance badge, evidence link.
- Findings panel: outcome badge (on time, late verified, overdue unverified, cannot verify) and the reason.
- Agent panel: proposed action card (draft text, Approve / Edit / Reject), audit log below.
- Regulator tab: table of all 25 cases with clock breaches, filters, and recurring-delay counts.

## Evaluation metrics (run with npm run eval)
deadline calculation accuracy, unknown-state accuracy (refuses to judge when evidence missing),
correct next-owner, missing-document detection, approval compliance (nothing sent unapproved),
audit-log completeness.

## Privacy and legal statement (put in README and deck)
Prototype uses synthetic data only. No live eClaimLink access, no scraping. Any real deployment would need
UAE-hosted infrastructure and legal review of the UAE health-data law (Federal Law No. 2 of 2019) and consent.
The agent does not replace the regulator, decide medical necessity or adjudicate claims.

## Reference pattern from the Trip check project (read-only reference, do not copy code)
The author's earlier project has a loop in C:\Users\Alema\OneDrive\Desktop\dubai\src\agent\loop.ts and a
revision search in revise.ts. The pattern to re-implement here from scratch:
check the current state with plain code; if something is wrong, search a small set of candidate fixes
(max two revisions); only a "verified" result may replace an approved plan; "not verified" is a real,
displayed outcome; every step is logged. If you cannot open those files, use this description.
