Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the simulator, so the agent has a world to act in. Deterministic and scripted, no randomness unless seeded.

1. src/sim/clock.ts: a SimClock with now(), advance(hours), reset(). All agent and rules code takes `now` as a parameter, never reads the real time.
2. src/sim/parties.ts: scripted behaviour for the fictional patient, clinic and insurer. Each is a function (incomingMessage, state, clock) => events[]. The scripts are data in src/sim/scripts/*.json so scenarios can differ. The hero script for DX-1042: patient provides the card copy after a request; clinic provides the referral letter after a request; clinic submits pre-authorisation 40 minutes after the order; insurer records receipt, then replies after 5 hours with the free text "Please send the attending radiologist's clinical summary." (an item not on the requirements list); clinic provides the report after approval; insurer then stays silent.
3. src/sim/world.ts: World holds the case store, the clock, the outbox (messages the agent has been approved to send) and the inbox. send(message) delivers an approved message to the scripted party, which may produce events at a future simulated time. advance(hours) moves the clock and releases due events into the case.
4. Messages are plain objects { id, caseId, from, to, channel: "simulated", subject, body, approvedBy }.
5. A message without approvedBy must be rejected by World.send with an error. This is the approval safety rule.
6. Tests: fast-forwarding releases scripted events at the right simulated time, unapproved sends are rejected, the hero script produces the expected event sequence, reset restores the start state.

Run npm test and npm run typecheck. Commit. Update PROGRESS.md. Do not push.
Done when: you can run a test that plays the hero script end to end through World.
