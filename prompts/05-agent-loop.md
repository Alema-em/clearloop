Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the agent loop in src/agent. Sense, decide, act, ask, adapt. The deterministic engine decides; text generation only words the drafts.

1. src/agent/types.ts: ProposedAction { id, caseId, kind: "request_item" | "submit_preauth" | "follow_up" | "escalate" | "propose_requirement_update", toParty, draftSubject, draftBody, reasonFindingIds, status: "proposed" | "approved" | "rejected" | "sent", evidence }. AuditEntry { at, step, detail }.
2. src/agent/drafts.ts: a Drafter interface { draft(action, context): { subject, body } } with a TemplateDrafter default (plain templates, no model). Templates must quote only facts from the case (names, times, item labels, rule ids) and must never say an organisation "violated" anything unless the finding is late_verified. For cannot_verify or overdue_unverified use neutral wording such as "we cannot confirm whether the response window has passed because ...".
3. src/agent/loop.ts: step(world, caseId, now): runs one pass.
   - Sense: collect new events since the last pass.
   - Decide: run readinessCheck (before submission), checkCase and nextOwner (after). Choose at most one action per pass by priority: missing required items, then submit when ready, then follow-up to the owner of a pending item, then escalation for an overdue item.
   - Act: create a ProposedAction with a draft. Never send.
   - Ask: put it in an approval queue. approve(actionId, who) sets approved and calls world.send. reject(actionId, who, reason) logs it. edit(actionId, newBody) keeps it proposed.
   - Adapt: after any new event, run another pass. Cap revisions of the same plan at two.
   - Every pass writes AuditEntry rows (what was sensed, what findings, what was proposed, who approved).
   - Idempotent: running step twice with no new events creates no duplicate actions.
   - Only a verified finding may be described as a breach in a draft; unverified findings stay "cannot confirm".
4. Never let the loop modify requirements data: requirement changes appear only as propose_requirement_update actions that wait for a human.
5. Tests: the hero scenario driven by a test (steps, approvals, world.advance) from the readiness requests through the +7h fast-forward; idempotence; reject path; edit path; the draft text for an unverified overdue finding does not contain accusation words ("violated", "breach", "non-compliant"); audit log entries exist for every pass; no message leaves without approval.

Run npm test and npm run typecheck. Commit in small steps. Update PROGRESS.md. Do not push.
Done when: a single test plays the whole hero scenario with approvals and ends with an escalation proposal waiting for approval.
