# Clearloop: rules for any coding agent working in this repo

Clearloop is a prototype agent for the Dubai Create AI Agents Championship (Youth category).
It follows one health-insurance case (pre-authorisation and claim) between a patient, a clinic,
an insurer and the regulator, and acts on it. Read docs/SPEC.md before doing anything.

## Hard rules
1. Never add an AI co-author or attribution line (no "Co-Authored-By", no "Generated with") to any commit or PR description.
2. Never push, merge, add a remote, or create a PR without being told to in the current message.
3. Never ask for, print, store or commit API keys or secrets. Read keys only from environment variables. Keep .env* out of git.
4. All data is synthetic. No real patient, clinic or insurer data. Fictional names only, never real insurer names. Label synthetic data as synthetic everywhere it is shown.
5. Deadlines and compliance findings come from plain deterministic code. A language model must never compute a deadline, set a status, or decide who is late.
6. Unknown stays unknown. A missing timestamp or an unverified rule produces "cannot_verify" or "overdue_unverified", never an accusation.
7. The agent never sends anything outside the system without an explicit human approval step. Every action is written to the audit log.
8. Do not copy code from any repository. Write it fresh. Keep dependencies minimal and tell me before adding one.
9. Do not touch any folder outside this repo.
10. Commit in small steps with plain messages. Run tests and the typecheck before every commit.

## Stack
Next.js (App Router) + React + TypeScript. Tests with node:test run through tsx. No database: JSON files plus in-memory state. No auth.

## Working style
- Small pure functions. Domain code lives in src/domain, agent code in src/agent, simulator in src/sim, UI in app/.
- Every domain function has tests. The tests are the spec.
- After each task, update PROGRESS.md: what was done, what was skipped, what is unclear. Be honest about anything not working.
