Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: lock down the three scenarios as end-to-end tests and a small CLI so the demo can be rehearsed without UI.

1. src/sim/scenarios.ts: three named scenarios built from scripts: "hero" (DX-1042 as in the spec), "provider-late" (clinic submits 3 hours after the order: late_verified only if the rule is verified, otherwise overdue_unverified, owner clinic), "missing-timestamp" (the insurer receipt has no timestamp: cannot_verify, agent states it cannot judge and asks the clinic for the receipt record).
2. src/scenario.test.ts: run each scenario through the agent loop with scripted approvals and assert the full sequence of findings, owners, proposed actions and audit entries.
3. scripts/run-scenario.ts (run with tsx): prints a readable step-by-step transcript of one scenario to the terminal: time, event, finding badge, who is next, the proposed action, approval. Add npm script "demo": "tsx scripts/run-scenario.ts hero".
4. Fix any bug the end-to-end tests reveal in the earlier modules, keeping their tests green.

Run npm test, npm run typecheck and npm run demo. Commit. Update PROGRESS.md. Do not push.
Done when: npm run demo prints the hero scenario transcript from order to the escalation proposal, and all tests pass.
