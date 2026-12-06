Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the UI part 2: the agent panel with approvals. This is the part judges will watch.

1. API: POST /api/step {caseId} runs one agent pass; GET /api/state now includes the approval queue, drafts and audit log; POST /api/action/:id/approve, /reject, /edit.
2. Agent panel on the right (below on narrow screens):
   - "Agent" heading with a "Run agent step" button and an "Auto" toggle that runs a step after every state change (default on for the demo).
   - The proposed action as a card: who it is for, subject, editable draft body, the findings it is based on (linked), and three buttons Approve, Edit, Reject. Nothing is sent until Approve. After approval the card shows "Sent (simulated)" with the time.
   - If the action is a requirement-table proposal, label it "Proposal for human review. The agent cannot change the rules."
   - The audit log below: time, step, detail, newest first, each line with an expand for the evidence.
3. The role switcher now filters what is visible and rewrites the wording: patient sees plain language and only their own next step; clinic sees the missing items list; insurer sees structured request fields; regulator sees timing findings only, no drafts.
4. A "Scenario" select with the three scenarios and the buttons from the previous prompt, so the whole demo can be driven without the terminal.
5. Empty and error states for every panel. Disable Approve after a click to avoid double sends.

Run typecheck, tests and build. Check 390, 800 and 1440 px. Commit. Update PROGRESS.md. Do not push.
Done when: you can play the hero scenario in the browser from the first readiness request to the escalation proposal with only Approve clicks and the +7h button.
