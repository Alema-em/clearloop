Read AGENTS.md and docs/SPEC.md and obey AGENTS.md.

Continue the build. Work through prompt files 06, 07, 08, 09 in order using exactly the same procedure as RUN-ALL.md (read the file, do it, run npm test and npm run typecheck, commit in small steps, update PROGRESS.md, then move on). Also run npm run build after 08 and 09. Stop and report if blocked. Never push. End with a short report.

Before 06, make one small fix. Today messages the agent sends to the clinic use from "regulator" because Message.from has to be a Party. Add a sender "agent" to the message type (not a Party, not an actor in any case event), use it for every agent-originated message, update the sim scripts and tests to match on recipient and body only, and show "Clearloop agent" as the sender wherever messages appear. Commit it as its own step.
