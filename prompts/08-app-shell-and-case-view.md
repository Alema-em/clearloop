Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the one-screen UI, part 1: shell and read-only case view. Desktop first, but nothing may overflow at 390px wide.

Design direction: calm and trustworthy, like a good clinic or banking app. Light theme, off-white background, deep teal accent, one warning amber and one alert red used sparingly, plenty of whitespace, 16px base text, system font stack. No stock icons that look clinical-cliche. No gradients on text. Cards with 1px borders and 12px radius.

1. A server module that holds one World in memory (module-level singleton) and exposes route handlers under app/api/: GET /api/state, POST /api/advance {hours}, POST /api/reset, POST /api/scenario {name}. Keep it simple and synchronous.
2. app/page.tsx renders one screen:
   - Header: "Clearloop", case id, a visible "SIMULATED DATA" badge, the simulated time, buttons +1h, +6h, +24h, +7d and Reset.
   - Role switcher: Patient, Clinic, Insurer, Regulator. For now it only changes the heading wording ("What this means for the patient").
   - Whose-turn banner: owner party, what they must do, and a clock status badge (on time, late verified, overdue unverified, cannot verify, pending).
   - Timeline: each event with actor, time (or "time missing" in amber), source, a provenance badge "synthetic", and the evidence reference.
   - Findings panel listing each finding with the badge, rule id, plain-English reason, and a small "rule not yet verified" tag when relevant.
   - A short fixed note: "This agent checks documented timing only. It does not judge coverage or medical necessity."
3. Accessible: labels, focus rings, keyboard operable buttons, colour never the only signal (badges have text). Respect prefers-reduced-motion.
4. Component tests are optional; at minimum add tests for the pure helper functions that map outcomes to badge text and colours.

Run npm run typecheck, npm test and npm run build. Start the dev server and check the page at 390, 800 and 1440 px wide. Fix any overflow. Commit. Update PROGRESS.md. Do not push.
Done when: loading the page shows the hero case at the start state, and Advance moves the timeline.
