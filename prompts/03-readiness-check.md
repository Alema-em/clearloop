Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the BEFORE phase. A pure readiness check, no model calls.

1. src/domain/readiness.ts: readinessCheck(caseData, requirements): returns { complete: boolean, items: [{ itemId, label, heldBy, status: "present" | "missing", evidenceRef }], missingByParty: { patient: Item[], clinic: Item[] } }.
   An item is present when a document_provided event with that itemId exists for the case.
2. src/domain/readiness.ts also exports canSubmit(readiness, humanOverride): true only when complete, or when a human override is recorded in the case events (human_approved with detail.override true). Never submit incomplete silently.
3. A function proposeRequirementUpdate(caseData, infoRequestEvent, requirements): when an insurer asks for something not in the requirements list for that insurer and service, return a PROPOSAL object { insurer, service, newItem, evidenceRef, status: "needs_human_review" }. It must never modify the requirements data. Test that the data is unchanged after calling it.
4. Tests: complete case, missing items split correctly between patient and clinic, override path, two insurers with different requirements for the same service, proposal does not mutate data.

Run npm test and npm run typecheck. Commit. Update PROGRESS.md. Do not push.
Done when: the hero case DX-1042 reports exactly the referral letter (held by clinic) and the insurance card copy (held by patient) as missing.
