Read AGENTS.md and docs/SPEC.md and obey AGENTS.md.

Continue the build. Same procedure as RUN-ALL.md (read the file, do it, npm test and npm run typecheck, small commits with plain messages and no co-author lines, update PROGRESS.md, then move on). Never push.

First, a small fix in its own commit. A propose_requirement_update action is currently addressed to "regulator" and becomes "Sent (simulated)" when approved. It is not a message to anyone. Change it so it is addressed to a "human review" queue (not a Party), approving it records "accepted for review" in the audit log and does NOT call World.send, and the card says "Proposal for human review. The agent cannot change the rules." The requirements table must still never change. Update tests.

Then do the prompt files in this order: 11-evaluation.md, 10-regulator-view.md, 12-polish-and-demo.md. (Evaluation goes first because the deck needs its numbers.) Run npm run build after each of 10 and 12 and check the page at 390, 800 and 1440 px wide. Stop and report if blocked. End with a short report: what exists, test counts, the eval numbers, anything that is not working.
