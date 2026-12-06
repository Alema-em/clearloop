Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: polish for a demo video and a live finals demo.

1. A "Demo mode" button that resets to the hero scenario start and shows a one-line caption for each step above the timeline ("Agent notices missing items", "Agent asks before sending", "Agent will not call the insurer late: unverified rule", and so on). Captions can be switched off.
2. Make the transitions calm: new timeline rows fade in, badges change without flashing. Respect prefers-reduced-motion.
3. README.md: what it is, what is simulated, how to run (npm install, npm run dev, npm test, npm run eval, npm run demo), the design in five lines, the privacy and legal statement from docs/SPEC.md, the unverified-rules note, and a short "What I would verify before real use" list (eClaimLink access, full directive text, UAE health-data law, hosting).
4. A docs/DEMO-SCRIPT.md: a 3-minute spoken walkthrough with timestamps matching the hero scenario, then 30 seconds on the regulator view, then 30 seconds on evaluation numbers.
5. Fix keyboard and contrast issues you find. Check a production build with npm run build and npm start.
6. Remove dead code and unused files. Make sure no key, secret or personal data is in the repo (search for them) and that .env.example has no real value.

Run everything. Commit. Update PROGRESS.md. Do not push.
Done when: a person who has never seen it can follow the demo from the README alone and the production build runs.
