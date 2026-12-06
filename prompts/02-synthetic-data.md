Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the synthetic data. Everything fictional and labelled synthetic.

1. src/data/insurers.json: five fictional insurers (names like "Northgate Health (fictional)"), five fictional clinics, and fictional patient labels such as "Patient A". No real company names anywhere.
2. src/data/requirements.json: what each fictional insurer asks for each service. Services: MRI (elective outpatient), CT scan (elective outpatient), elective knee surgery (elective inpatient), specialty drug. For each insurer and service list required items, each with: itemId, label, heldBy ("patient" | "clinic"), and source note "illustrative, modelled on publicly published pre-approval guidelines, not verified" and verified:false. Typical MRI items: referral from a licensed physician, clinical note with diagnosis code, insurance card copy, prior imaging report when applicable, policy and network confirmation. Make the insurers differ in at least two items so the agent has to look up the right one.
3. src/data/cases.json: 25 synthetic cases built from events. Include: 5 on time, 3 provider late, 4 insurer silent past the limit, 3 information request unanswered, 2 missing timestamp, 2 contradictory timestamps, 1 duplicate submission, 2 rejection then resubmission, 2 late payment, 1 emergency. Case DX-1042 must match the hero scenario in docs/SPEC.md up to the point where the order is created (later events come from the simulator).
4. src/data/load.ts with typed loaders and a validator that fails loudly on malformed data.
5. Tests: all 25 cases load and validate, ids unique, every event has provenance "synthetic", and a snapshot-style test of checkCase outcomes for five chosen cases.

Run npm test and npm run typecheck. Commit. Update PROGRESS.md. Do not push.
Done when: data validates and checkCase gives sensible outcomes for each category above.
