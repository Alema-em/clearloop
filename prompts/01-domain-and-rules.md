Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the domain model and the deterministic rules engine. No UI, no model calls.

1. src/domain/types.ts:
   - Party = "patient" | "clinic" | "insurer" | "regulator".
   - EventType includes: order_created, requirement_requested, document_provided, preauth_submitted, insurer_received, info_requested, decision_approved, decision_denied, claim_submitted, claim_rejected, resubmitted, payment_made, escalation_sent, human_approved, human_rejected.
   - Event: id, caseId, type, actor (Party), at (ISO string or null when missing), source (string), evidenceRef (string or null), provenance "synthetic", detail (optional object).
   - Case: id, patientLabel, clinicLabel, insurerLabel, service (code and name), serviceCategory ("elective_outpatient" | "elective_inpatient" | "emergency"), events Event[].
   - FindingOutcome = "on_time" | "late_verified" | "overdue_unverified" | "cannot_verify" | "not_applicable" | "pending".
   - Finding: ruleId, outcome, reason (plain English), evidenceRefs string[], ownerParty (who must act or who was late), dueAt (ISO or null).
2. src/domain/rules.json: the rules listed in docs/SPEC.md. Each has id, description, amount, unit ("hours" | "days"), clockStart (event type), clockEnd (event type), appliesTo (service categories), source, verified:false. Add the rule info_request_pauses_insurer_clock with value "unknown".
3. src/domain/rules.ts: load and validate rules.json with a small hand-written validator (no extra dependency). Export getRule(id).
4. src/domain/check.ts: pure function checkCase(caseData, now: Date): Finding[].
   - Compute each applicable clock from the events. Calendar days for day-based rules.
   - If the start or end timestamp is missing or null, return cannot_verify with a reason naming exactly what is missing.
   - If the end event exists: on_time if within limit, otherwise late_verified only when the rule is verified, otherwise "overdue_unverified" with reason "past the limit, but this rule is not yet verified against the directive".
   - If the end event does not exist and now is past due: overdue_unverified or late_verified by the same verified rule. Not yet due: pending with dueAt.
   - If an info_requested event exists after preauth_submitted and no document_provided event answers it, the insurer response clock result is cannot_verify with reason that whether an information request pauses the clock is unknown.
   - Contradictory timestamps (end before start): cannot_verify with reason "events are contradictory".
5. src/domain/owner.ts: nextOwner(caseData, now): { party | "unknown", reason }. Examples: order created and no submission: clinic. Info requested and not answered: clinic. Submitted and awaiting decision: insurer. Missing required items before submission: whoever holds each item. Contradictory data: unknown.
6. Tests with node:test covering EVERY outcome, hour boundaries at exactly 1h, 6h and 24h (equal to the limit is on time), missing timestamps, contradictory timestamps, the unknown pause rule, calendar-day arithmetic across month ends, and that late_verified is impossible while a rule is unverified.

Run npm test and npm run typecheck. Commit in small steps. Update PROGRESS.md. Do not push.
Done when: all tests pass and checkCase never returns late_verified while verified is false.
