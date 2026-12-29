# Progress

Updated by the coding agent after every task. Newest first.

## 2026-12-29 — Round 12 part 4: verification and report

Done:
- `npm test` 157/157, typecheck, and `npm run build` passed.
- Saved Round 12 screenshots for the story hero and four scroll steps at 390, 768, and 1440 in light and dark, a mid-animation baton frame, and the case hero at 390 and 768.
- Scrolled the whole story at 390 and 1440. The four steps changed in order. The canvas stayed painted after the first load.
- Phone number tiles were clipping at 390. The two-column grid now uses `minmax(0, 1fr)`, and the tiles stay on screen.
- Wrote `docs/ROUND12-REPORT.md` with bundle sizes, including the 244.5 KB gzip 3D chunk.
- Data scan found no `"verified": true`. Secret scan found no key. No commit message contains Co-Authored-By.

Skipped:
- A mid-range phone was not measured.
- Nothing was pushed.

## 2026-12-29 — Round 12 part 3: headers, ticks, clusters, unused CSS

Done:
- Case, regulator, and story headers stay on one row at 360, 390, and 768. "Simulated data" stays in the header on wide screens and as a tag under the header on narrow screens.
- Narrow boards show every second hour tick. At 768 the hero ruler reads 09:00, 11:00, 13:00, 15:00, 17:00. At 1440 it still shows every hour.
- Markers at the same clock time in one lane become one marker with a count, even when they would sit more than 16 px apart.
- Unused CSS from earlier rounds is gone from `globals.css`. Status shapes, party colours, and drawer sides stay, because those class names are built in code.
- `npm test` 157/157, typecheck, and `npm run build` passed.

Skipped:
- Screenshots, the Round 12 report, and the final scans are the next part.

## 2026-12-29 — Round 12 part 2b: Motion on the story page

Done:
- Added pinned `motion` 15.0.3. Story reveals, staggered promises and tiles, and the number count-up use LazyMotion with `domAnimation` and `m` components. Reduced motion makes those changes instant.
- Putting Motion on `/app` added 41.2 KB gzip, over the 20 KB limit. Motion now loads only on `/`. The app keeps its CSS drawer and number transitions.
- `/` first-load JS is 216.3 KB gzip, up from 177.0 KB. `/app` stays 189.6 KB gzip.
- `npm test` 155/155, typecheck, and `npm run build` passed.

Skipped:
- App drawers and the hero number still use the earlier CSS motion.

## 2026-12-29 — Round 12 part 2: story page polish

Done:
- Desktop display type goes up to 96 px with tighter tracking. The hero has a theme-aware glow and more space.
- Number tiles count up, and reduced motion shows the final figures at once.
- The footer keeps "Simulated data. Rules from PD-05-2025 are unverified." The repository line is gone. `STORY_REPO_URL` is an empty constant ready to fill in.
- `npm test` 155/155, typecheck, and `npm run build` passed.

Skipped:
- Motion, the app headers, and the timeline fixes are later parts.

## 2026-12-29 — Round 12 part 1: cinematic 3D hero

Done:
- The story scene fills the hero edge to edge. The boxed frame is gone. Headline text sits over a soft gradient.
- Four larger rounded nodes sit on a ring facing the camera, with labels, a procedural environment, and contact glows. The baton is a glowing capsule with a short trail.
- Scroll pins the scene. Each step moves the baton and brightens a node. On a phone the scene sits full width above the step text and does not cover it.
- The poster matches the ring. The canvas fades in when ready. Reduced motion keeps a still frame. Pixel ratio stays capped at 2, and the scene pauses offscreen.
- `npm test` 153/153, typecheck, and `npm run build` passed.

Skipped:
- Story page type, count-up, footer, Motion, and the round 11 header and timeline issues are later parts.

## 2026-12-29 — Round 11 part 6: verification and report

Done:
- `npm test` 149/149, typecheck, and `npm run build` passed.
- Saved Round 11 screenshots for the story page, case screen, and regulator view at 390, 768, and 1440 in light and dark, plus the Arabic draft on a phone.
- Pointed `docs/DESIGN.md` at v3 and wrote `docs/ROUND11-REPORT.md` with bundle sizes and open problems.
- Data scan found no `"verified": true`. Secret scan found no key. No commit message contains Co-Authored-By.

Skipped:
- Phone and tablet headers still wrap onto two rows.
- At 768 the 09:00 and 10:00 timeline labels overlap.
- The 3D chunk is 912.9 KB uncompressed. A mid-range phone was not measured.

## 2026-12-29 — Round 11 part 5: motion and polish

Done:
- Drawers ease in over 200 ms. The hero number ticks when it changes. The baton marker slides when the owner or clock moves. Reduced motion turns these into instant changes.
- Late chips, late numbers, and alerts sit on the surface colour so small late text meets AA in the light theme. Contrast tests still pass.
- Escape closes the Demo drawer, the Details drawer, and the case menu. Focus returns to the button that opened the drawer. The first tab stop shows a visible ring.
- Phone touch targets are at least 44 px on the case screen and the regulator view, including the wordmark, case links, and Auto.
- `npm test` 149/149, typecheck, and `npm run build` passed.

Skipped:
- Old unused CSS from earlier rounds is still in `globals.css`.
- Phone headers still wrap onto two rows.

## 2026-12-29 — Round 11 part 4: story page

Done:
- `/` is the story page with the honest v3 lines, four steps, three promises, and the four synthetic test numbers.
- The 3D relay uses pinned `three`, `@react-three/fiber`, and `@react-three/drei`. The scene loads only on `/`, with `ssr: false`, a poster fallback, DPR cap 2, offscreen pause, damping, and a simpler phone scene.
- Scroll drives the baton in the pinned story. The canvas stays beside the steps on a wide screen and sticks above the steps on a narrower one. The first view shows the headline and "See the live case" before the 3D is ready.
- Checked 390, 768, and 1440 in both themes, plus reduced motion. No horizontal overflow. `npm test` 149/149, typecheck, and `npm run build` passed.

Skipped:
- There is no public git remote, so the footer says the source stays in this repository.
- Phone and tablet headers still wrap onto two rows.

## 2026-12-29 — Round 11 part 3: regulator view

Done:
- `/app/regulator` uses the same header and hero pattern as the case screen.
- The desktop table has five columns: Case, Insurer, Status, Owner, Past due. Each row has one status chip. A case id opens `/app?case=...`.
- Phones show cards instead of the table. No overflow at 390 or 1440.
- `npm test` 148/148, typecheck, and `npm run build` passed.

Skipped:
- Delay bars and the old count tiles were left off so the page stays calm.

## 2026-12-29 — Round 11 part 2: case screen

Done:
- Rebuilt `/app` with a slim header, hero card, quiet timeline, agent card, and a closed Details drawer with four tabs.
- Demo controls, scenario, clock jumps, preview, captions, and Play the insurer sit in a Demo drawer. Escape closes it and focus stays inside. The preview banner stays on the page while preview is on.
- The language-model chip and planner line sit in the Details footer.
- The hero headline, status chip, and window line still come from the same finding. The 25-case test still passes.
- At 1440 by 900 the first view shows the header, hero card, and the top of the timeline. No horizontal overflow at 360, 390, 768, 1024, 1440, or 1920.
- `npm test` 148/148, typecheck, and `npm run build` passed.

Skipped:
- The regulator view is still the previous layout. That is Part 3.
- Phone header wraps onto two rows so Simulated data and Demo stay on screen.

## 2026-12-29 — Round 11 part 1: fonts, tokens, theme, routes

Done:
- Self-hosted Geist and Geist Mono through the `geist` package. Inter, JetBrains Mono, and the old font files are gone.
- Added v3 colour, type, spacing, and radius tokens for light and dark. Old tokens were removed.
- Added a theme toggle with an accessible name. The default follows the system. The choice is saved in localStorage inside try and catch. An inline script sets the theme before first paint.
- Moved the case screen to `/app` and the regulator view to `/app/regulator`. `/` is a short placeholder until the story page. Links and current docs point at the new routes. Nothing redirects silently.
- Contrast pairs now use the v3 colours in both themes.

Skipped:
- The case screen and regulator view still use the previous layout. Parts 2 and 3 rebuild those screens.
- The story page 3D scene is Part 4.

## 2026-12-27 — Round 10: toolbar, hero consistency, Arabic draft

Done:
- The 1440 toolbar is one slim row. Replay demo, Play the whole story, Demo reset, Captions, Reset and the preview toggle sit in a Demo menu. The menu is a popover with focus handling and Escape to close. On a phone it opens as a bottom sheet. The language-model chip stays on the right. The preview banner stays visible while preview is on.
- The hero headline and the past-window box use the same finding. If the worst overdue finding belongs to a different party than the baton, the headline names that party and shows its window. Preview on the provider-late case reads "Waiting on Palm Clinic" with "+6:00" and "Window 1 h from 09:00, due 10:00".
- Added a unit test over all 25 cases and a preview-mode test.
- Explain this case has its own row under the hero sentence. File complete does not run into it at 390, 768 or 1440.
- The Arabic draft keeps the case id and English names as left-to-right runs. Edit opens the English source, and saving regenerates the Arabic draft.
- Took Round 10 screenshots at 1440 by 900 and 390 of the hero escalation, the provider-late preview, and the Arabic draft. Looked at each image. Added a Round 10 note to `docs/OVERNIGHT-REPORT.md`.
- `npm test` 140/140, typecheck, and `npm run build` passed.

Skipped:
- Jumping 7 hours on the provider-late case can leave the earlier submit draft waiting. That was not part of this polish round.
- Morning documents still share 09:00.
- Nothing was pushed. No rule was set to verified.

## 2026-12-27 — Round 9 part 7: docs and screenshots

Done:
- Updated `docs/PITCH.md` slides 4 and 5, and `docs/ANSWERS.md` "How the AI is used" (94 words, no comma before and). Added `docs/AI-DESIGN.md`.
- Took Round 9 screenshots at 1440 by 900 and 390 of rule evidence, the preview banner, and the Arabic draft. Looked at every image.
- Preview now uses the preview findings for the headline and the window readout, so the banner and the late path agree. The Arabic toggle and the machine-draft label are readable on the dark draft box. The template Arabic draft is Arabic text with the case id, not a wrapped English sentence.
- Added a Round 9 section to `docs/OVERNIGHT-REPORT.md`.
- `npm test` 136/136, typecheck, and `npm run build` passed.

Skipped:
- No model key was set, so there are still no model scores.
- Morning documents still share 09:00. The 1440 page is still about 2.23 screens.
- Nothing was pushed.

## 2026-12-27 — Round 9 part 6: model evaluation command

Done:
- Added `npm run eval:model`. With no key it prints `skipped` and exits 0. With a key it would score the reader, planner, drafter, and explanations, then write `eval-report.model.md` with the date and model name and no key.
- `eval-report.md` and `docs/LIMITS.md` now say the model numbers appear only after that command is run, and that the held-out file must not be used for tuning.
- `npm test` 134/134, typecheck, and `npm run build` passed. `npm run eval:model` printed skipped.

Skipped:
- No model key was set, so no model scores were written.
- Part 7 of RUN-ALL-9 is still open.

## 2026-12-27 — Round 9 part 5: role explanations

Done:
- Added Explain this case with patient, clinic, insurer, and regulator views. Each view is 3 or 4 sentences from the findings. A number or time that is not in the findings is rejected. The patient view stays simple and does not give medical or coverage advice.
- With no key, the template explanations are used.
- `npm test` 133/133, typecheck, and `npm run build` passed.

Skipped:
- Parts 6 and 7 of RUN-ALL-9 are still open.

## 2026-12-27 — Round 9 part 4: drafter checks and Arabic

Done:
- Model drafts must keep the case id and party name, avoid accusation words and machine ids, use only facts from the findings, and stay under 120 words. A failed check falls back to the template.
- Clinic and insurer drafts have a View in Arabic toggle with a right-to-left layout. The Arabic text is labelled "Machine draft, review before use". Approve sends and logs the text that is on screen.
- `npm test` 130/130, typecheck, and `npm run build` passed.

Skipped:
- Parts 5 to 7 of RUN-ALL-9 are still open.
- The Arabic template currently wraps the English draft. A live model can replace that with a full Arabic draft when a key is set.

## 2026-12-27 — Round 9 part 3: planner loop

Done:
- Added `src/agent/planner.ts`. The model may choose only a closed list of actions. A bad plan falls back to the deterministic planner and is logged as `planner: fallback`. Disagreement with the rules is logged. The planner cannot send, change a rule, or set a deadline.
- The planner eval covers the 25 cases and 15 adversarial states. With no key it uses a scripted fake model and says so.
- The agent panel footer shows `Planner: model` or `Planner: rules (fallback)`. The audit log stores the planner reason and evidence refs.
- `npm test` 129/129, typecheck, and `npm run build` passed.

Skipped:
- Parts 4 to 7 of RUN-ALL-9 are still open.

## 2026-12-27 — Round 9 part 2: reader schema and synthetic guard

Done:
- The reader schema now asks for event type, party, evidence quote, confidence, and a language code. The quote must appear in the message. A prompt injection becomes type other and is flagged.
- The language-model reader refuses to call the model unless the case id is synthetic and the text comes from the synthetic case or the typed demo box. A blocked call is logged as "blocked: not synthetic" and the mock reader is used.
- `npm test` 124/124, typecheck, and `npm run build` passed.

Skipped:
- Parts 3 to 7 of RUN-ALL-9 are still open.

## 2026-12-27 — Round 9 part 1: rule evidence and preview

Done:
- Each rule in `src/domain/rules.json` now has `evidenceLevel` and `sources` from `docs/DIRECTIVE-CHECK.md`. Every rule stays `verified: false`. Amounts were not changed. The information-request pause stays unknown.
- Timing findings show a Rule evidence disclosure with the limit, the evidence level in plain words, the sources, and the line that the limit has not been checked against the directive text.
- The Demo menu has "Preview: assume rules verified". It starts off and is not stored. When it is on, a banner says the preview is not real verification, and a late clock is labelled "Late (preview)".
- `npm test` 120/120, typecheck, and `npm run build` passed.

Skipped:
- Parts 2 to 7 of RUN-ALL-9 are still open.

## 2026-12-25 — Round 8 screenshots and prompts

Done:
- Committed `prompts/RUN-ALL-6.md`, `RUN-ALL-7.md`, `RUN-ALL-8.md` and `RUN-ALL-OVERNIGHT.md`.
- Took Round 8 screenshots from production on port 3002 for the hero escalation and the regulator view at 1440 by 900, 390 and 768. Looked at each one. The 390 headline and Captions button stay on screen. The insurer baton is separate from the blue window bar.
- Added a Round 8 section to `docs/OVERNIGHT-REPORT.md`.
- `npm test` 112/112, typecheck, and `npm run build` passed.

Skipped:
- Morning documents still share 09:00.
- The 1440 hero page is 2010px, about 30px over 2.2 screens of 900px.

## 2026-12-25 — Shorter case screen

Done:
- Timing findings already sat under the agent panel. The agent panel is no longer sticky, so the findings heading stays visible when that block is scrolled into view.
- What happened shows the newest 5 events by default. Show all still opens the rest.
- The draft box grows to the full escalation text. The 1440 hero page is 2010px, about 2.23 screens of 900px. The 2.2 target was 1980px. The leftover is the full draft, the 44px chips, and the findings note.
- Looked at the 1440 top and the detail block. Five events, the full draft, and Timing findings are all readable.
- `npm test` 112/112, typecheck, and `npm run build` passed.

Skipped:
- The page is still about 30px taller than 2.2 screens of 900px.

## 2026-12-25 — Insurer baton offset from the window bar

Done:
- On the desktop board the amber insurer path and wait dot sit 4px above the blue window bar.
- On the phone board a 4px shift still looked muddy, so the path sits 8px to the left of the bar. Looked at the 1440 and 390 boards. Both the blue bar and the amber path are visible.
- `npm test` 112/112, typecheck, and `npm run build` passed.

Skipped:
- `Due 15:40` still sits close to `Waiting for insurer` on the desktop board. The words stay readable.

## 2026-12-25 — Production screenshots and the dev badge

Done:
- `docs/DEMO-VIDEO.md` now says screenshots and recordings must come from `npm run build` then `npm start`.
- `next.config.ts` sets `devIndicators: false`. On the dev server at port 3003 the indicator node is in the page with width and height 0, and the 1440 screenshot shows the lane labels with no badge over them.
- `npm test` 112/112, typecheck, and `npm run build` passed.

Skipped:
- None for this step.

## 2026-12-25 — Phone clipping at 360, 390 and 768

Done:
- The regulator headline wraps and uses `clamp` so it stays inside 360 and 390. The note under it wraps too.
- The case toolbar wraps. Captions, Reset, Run agent step, Auto and the language-model line stay on screen at 360 and 390.
- Count tiles wrap "Overdue unverified" instead of clipping it.
- The What happened list no longer grows past the phone width. Clock buttons wrap, and the phone clock row is no longer sticky, so it does not cover the agent title.
- Checked the case screen and the regulator view at 360, 390 and 768 in production on port 3002. Looked at the screenshots. No remaining horizontal clip on those widths.
- `npm test` 112/112, typecheck, and `npm run build` passed.

Skipped:
- Morning board labels at 09:00 still sit close together. That was left from earlier rounds.

## 2026-12-25 — Self-hosted fonts

Done:
- Added `@fontsource/inter` and `@fontsource/jetbrains-mono`, then copied the latin woff2 files for the weights already in use into `app/fonts`.
- `app/layout.tsx` now loads Inter and JetBrains Mono with `next/font/local`. The Google Fonts import is gone.
- `npm test` 112/112, typecheck, and `npm run build` passed. The build also passed with HTTP and HTTPS proxies pointed at a closed local port. The built CSS has no `fonts.googleapis.com` or `fonts.gstatic.com` URLs. The eight local woff2 files are in `.next/static/media`.

Skipped:
- Italic files were not copied. The screens do not use italic.

## 2026-12-24 — Overnight report and screenshots

Done:
- Wrote `docs/OVERNIGHT-REPORT.md` with every part, test counts, training 40/40 next to held-out 23/30, skipped items, visual issues, and five checks for tomorrow.
- Saved overnight screenshots for the hero escalation and the regulator view at 1440 by 900 with a full page, plus 390, 768 and 1920. Looked at every one.
- `npm test` 112/112.

Skipped:
- The 1920 files were taken with headless Chrome because the in-app browser pane cropped that width.
- The 390 regulator headline still clips. That is listed in the overnight report.

## 2026-12-24 — Hosting readiness

Done:
- Added `/api/health`. It returns ok, synthetic, and whether the language model is on. No key is included.
- Wrote `docs/DEPLOY.md` for Vercel or a small VPS from the owner's own account. The three LLM variables are named, with advice to leave them unset for the public demo.
- A clean clone inside `tmp/clean-clone` installed, built, and started. `/api/health` returned languageModel off. `/`, `/regulator`, and `/api/state` returned the hero case at 09:00.
- Nothing was deployed or pushed.

Skipped:
- The clone sat inside this repo, so Next.js warned that a parent package-lock was ignored. The build and start still succeeded.

## 2026-12-24 — Pitch, demo video, answers, and limits

Done:
- Wrote `docs/PITCH.md` as a 10-slide five-minute outline with the eval-report numbers and the held-out caveat.
- Wrote `docs/DEMO-VIDEO.md` as a 3-minute shot list that uses Play the whole story, plus a recording checklist.
- Wrote `docs/ANSWERS.md`. Each answer is under 150 words and has no comma before and.
- Wrote `docs/LIMITS.md` with what would close each gap.

Skipped:
- The pitch still points at older start and regulator screenshots until the overnight set is retaken.

## 2026-12-24 — Accessibility, contrast, and reduced motion

Done:
- Checked the case screen at 1440 and 390. Board markers are focusable and their aria-labels give time, party, and title.
- The 390 event list under the board now uses the same labels.
- A keyboard walk reached Approve with a visible amber outline, and Enter approved the first draft. The story then reached the 16:00 escalation still waiting.
- Clock, proposal, and play status use aria-live.
- Contrast script: one failure, future labels at 4.11:1. Opacity is now 55 percent and every listed pair passes.
- Reduced motion turns off the board transitions and smooth scrolling.
- Results are in `docs/OVERNIGHT-REPORT.md`.

Skipped:
- Later story approvals were activated with Enter after focusing Approve. The first approval was a full Tab walk.

## 2026-12-24 — Demo reset and Play the whole story

Done:
- Demo reset always reopens the hero case at 09:00. A warm reset on the dev server took 28 to 35 ms. The first request after the new route compiled took 957 ms.
- Play the whole story resets the hero case, then advances the scripted steps with a 1.5 second pause and stops at the unsent escalation.
- The story script is shared by the button and an end-to-end test. The test plays the story through the session API and checks 16:00, 14:40, 15:10, and the waiting escalation.
- A refresh in the middle of the story restored the open case. An incomplete state falls back to Demo reset instead of crashing.
- In the browser, Demo reset returned to 09:00, Play the whole story stopped at 16:00 with Approve still waiting, and a mid-story refresh kept the restored case.
- `npm test` 110/110 and typecheck passed.

Skipped:
- The older Reset button still resets the current scenario, not always the hero case.

## 2026-12-24 — Held-out reader evaluation

Done:
- Part 1 skipped. RUN-ALL-7 is committed through the final screenshot commit. The leftover 2.7-screen page and the 09:00 morning document times were already recorded and were not redone.
- Added `src/eval/readerHeldOut.json` with 30 new synthetic insurer messages before any reader change. None of those messages reuse the training text.
- Improved MockReader for MRI safety questionnaire, physician notes, authorised and authorized, and common approve, deny, and request words in Spanish, French, Arabic, German, Hindi, and Urdu.
- Training mock score: 40/40. This number can be inflated because the reader was improved against the known training set.
- First held-out mock score: 22/30. One held-out injection was read as approved. The injection guard was then widened for "ignore all rules". No other held-out miss was used to change the reader.
- Held-out mock score after that safety fix: 23/30. Prompt injections marked approved: 0.
- `npm test` 107/107, typecheck, eval, and build passed.

Skipped:
- Held-out misses H01, H02, H03, H08, H13, H14, and H26 were left as they are. The reader was not tuned on the held-out file after scoring.

## 2026-12-24 — Final hero escalation screenshots

Done:
- Looked at the hero escalation screen at 1440 by 900 (viewport and full page), 390, 768, and 1920.
- "Due 15:40" sits above the insurer lane, right aligned, and no longer covers "Asked for summary" or "Waiting for insurer".
- At 768 the 14:40 insurer label sits below its marker so it clears the waiting label. "No action required" moved to the left of the regulator lane so the NOW line does not cut it.
- On the phone board, "Due 15:40" sits in the regulator column and no longer covers "Asked for summary". The case line wraps instead of clipping the insurer name.
- The board shows 14:40 for the insurer ask and 15:10 for the summary. The clock is 16:00 and the escalation stays unsent.
- After scrolling the 1440 screen, Approve stayed visible in the sticky panel.
- Screenshots: `docs/screenshots/hero-1440-escalation.png`, `hero-1440-escalation-full.png`, `hero-390-escalation.png`, `hero-768-escalation.png`, `hero-1920-escalation.png`.
- `npm test` 104/104, typecheck, and `npm run build` passed.

Could not check:
- The Next.js development badge covers the lower-left corner of the dev-server screenshots. Production screenshots were not taken.
- Cluster names on hover and focus were not opened in the browser.
- The 390 full-page image is too small to read every thread row. The phone board itself was checked in a viewport screenshot.
- A real phone was not used.

Still open:
- At 1440 the case screen is 2406px tall, about 2.7 screens of 900px. The 2.2-screen target was not reached.
- Missing items and the first two documents still land at 09:00.

## 2026-12-24 — Hero times for the insurer ask and the summary

Done:
- The scripted insurer message still arrives at 14:40. The reader now records that arrival time, so the board and thread show 14:40 even when the demo clock is already 15:00.
- The clinic summary reply waits 10 minutes. If the follow-up is approved at 15:00, the summary lands at 15:10.
- Order 09:00, submission 09:40, due 15:40, and the 16:00 escalation clock were already correct.
- Tests that encoded the old 15:00 ask or the immediate summary were updated. `npm test` 104/104 and typecheck passed.

Skipped:
- Missing items are still found at 09:00, and the referral and card still arrive at approval time. A 5 or 20 minute reply delay would move the morning clock off 09:00, and the +6h / +1h demo path would then miss 15:00 and 16:00.

## 2026-12-24 — Short board labels and a clear due tick

Done:
- Board labels use the short titles from the label map, with no ellipsis. The full title stays in the tooltip and in the thread.
- Cluster markers still show a count badge, and hover or focus lists the event names.
- "Due 15:40" sits above the due tick, right aligned, and no longer covers the NOW tag, the baton, or the 15:00 insurer label.
- `npm test` 104/104 and typecheck passed.

## 2026-12-24 — Shorter case screen

Done:
- Play the insurer is a closed drawer titled "Demo: play the insurer", with the same three example buttons.
- The Missing items card is hidden when the file is complete, and the hero shows a green "File complete" mark.
- Thread rows are compact. The newest 7 events show first, with "Show all (N)".
- Timing findings hide clocks that are not applicable until "Show all clocks".
- At 1440 by 900 the case screen measured 2458px, about 2.7 screens. The 2.2-screen target was not reached. The board, the agent panel, and the findings block still take most of the height.
- `npm test` 104/104 and typecheck passed.

Skipped:
- Board labels and hero times are later steps.

## 2026-12-24 — Cleaner agent panel

Done:
- The escalation title is "Ask Northgate Health to confirm the status of DX-1042".
- Run agent step and Auto sit in the top toolbar. The amber panel now holds the label, title, Based on chips, draft, Approve, Edit, Reject, and the footer sentence.
- Previously sent items appear as thread rows in What happened. They remain in the audit log.
- At 1280px and wider the panel sticks 16px from the top, and Approve stayed visible while scrolling the 1440px case screen.
- `npm test` 104/104 and typecheck passed.

Skipped:
- Page length, board labels, and hero times are later steps.

## 2026-12-24 — Human labels instead of machine ids

Done:
- Added one display-label map for rule ids, event kinds, and source ids, with a test that every id used by the hero case and the 25 cases has a label.
- Chips, thread evidence, finding reasons, the regulator rule column, and drafts now use those labels. Raw ids stay in the audit log and a Details disclosure.
- The insurer draft reads as a short human note. It no longer starts with the simulated-data preface and it no longer names a rule id. The simulated notice stays in the header chip and a new footer.
- `npm test` 104/104 and typecheck passed.

Skipped:
- Board short titles, the agent panel layout, page length, and hero times are later steps.

Unclear:
- None for this step.

## 2026-12-24 — Final board screenshots

Done:
- Replaced the hero escalation screenshots at 1440 by 900 (viewport and full page), 390, 768, and 1920, and looked at each image.
- At 1440 by 900 the hero headline, the past-window number, and the start of the board are visible without scrolling. The ruler shows 09:00. The baton is a 3px path ending in the amber NOW dot with "Waiting for insurer".
- At 390 the hero and the start of the amber agent panel are on the first screen. Approve and "Also waiting: proposal for human review" are on the second. The vertical board shows short titles at 14px.
- `npm test` 102/102, typecheck, and `npm run build` passed.

Could not do:
- The browser's native 200% zoom control was not available. Two substitutes were used. A 720px-wide viewport, which is what a 1440px window becomes at 200% zoom, switched to the stacked layout under 768px and had no horizontal overflow. CSS `zoom: 2` on a 1440px viewport also had no horizontal overflow, but that is not the same as the browser zoom control.

Still to improve:
- Desktop labels are capped at 170px, so longer titles end in an ellipsis.
- The Due 15:40 tick still sits on the 15:00 insurer label and the NOW line. On the phone board that due label is hard to read.
- Phone titles are shortened, for example "Card copy" and "Submitted". The full titles stay in the list under the board.
- At 390 the case line is cut with an ellipsis so it stays on one line.
- On the phone board the 09:00 markers sit a little below the 09:00 tick because of the vertical inset.

## 2026-12-24 — Phone board titles

Done:
- Under 768px the vertical board shows a short title next to each marker at 14px, with the time above it.
- The amber agent panel still sits directly after the hero, before the board. On a 390px screen the hero and the start of the agent panel are on the first screen, and the Approve button is on the second.
- Checked 1440, 390, 768, 1920, and 360. Screenshots replaced in docs/screenshots.
- `npm test` 102/102 and typecheck passed.

Still to improve:
- Phone titles are shortened, for example "Card copy" and "Submitted". The full titles stay in the list under the board.
- The Due 15:40 tick still sits near the 15:00 insurer label and the NOW line.
- At 360 the case line is cut with an ellipsis so it stays on one line.

## 2026-12-24 — Escalation before the requirements proposal

Done:
- When an escalation and a requirements proposal are both waiting, the amber panel shows the escalation first. The proposal sits below it, collapsed, labelled "Also waiting: proposal for human review".
- The hero line names the escalation: "The agent proposes: Review requested (DX-1042)."
- Checked 1440, 390, 768 and 1920. Screenshots replaced in docs/screenshots.
- `npm test` 102/102 and typecheck passed.

Still to improve:
- On a phone the vertical board still hides marker titles.
- The Due 15:40 tick still sits on the 15:00 insurer label.

## 2026-12-24 — Hero copy and past-window box

Done:
- The hero explanation no longer repeats the headline. At 16:00 it says the case is 20 minutes past the 15:40 limit, and that the agent does not call this a confirmed breach because the rule is unverified.
- The past-window box fits its content and reads "Window 6 h from 09:40, due 15:40" under +0:20.
- The display tests now match that copy. Domain, rule and API tests were left unchanged.
- Checked 1440, 390, 768 and 1920. Screenshots replaced in docs/screenshots.
- `npm test` 101/101 and typecheck passed.

Still to improve:
- The hero line still names the requirements proposal while the escalation is also waiting.
- The Due 15:40 tick still sits on the 15:00 insurer label.

## 2026-12-24 — Slim toolbar

Done:
- View as, Scenario, Replay demo, Captions, Reset and the language-model line sit in one slim toolbar row.
- The case line stays on one line.
- At 1440 by 900 the hero headline, the +0:20 past-window number and the start of the board are visible without scrolling.
- Checked 1440, 390, 768 and 1920. Screenshots replaced in docs/screenshots.
- `npm test` 100/100 and typecheck passed.

Still to improve:
- The hero explanation still repeats "Waiting on Northgate Health".
- The past-window box is still taller than its content.
- The Due 15:40 tick still sits on the 15:00 insurer label.

## 2026-12-24 — Baton path

Done:
- The baton is a 3px amber line with rounded joins. It steps to the next lane at the current event, then runs along that lane, so it no longer draws a box around empty space on the patient and clinic lanes.
- The path sits behind the labels and ends in the ringed amber NOW dot with the words "Waiting for insurer".
- Checked the hero escalation board at 1440, 390, 768 and 1920. Screenshots replaced in docs/screenshots.
- `npm test` 100/100 and typecheck passed.

Still to improve:
- The Due 15:40 tick still sits on the 15:00 insurer label.
- The top of the page is still too tall for the hero, the past-window number and the board to share a 1440 by 900 screen.

## 2026-12-24 — Hour ruler shows 09:00

Done:
- The lane label column is 96px. The first hour tick sits on the left edge of the plotting area, and 09:00 is visible.
- Every hour tick from 09:00 to 17:00 stays on the ruler. The NOW tag sits below the ruler so it no longer covers 16:00.
- Checked the hero escalation board at 1440, 390, 768 and 1920. Screenshots replaced in docs/screenshots.
- `npm test` 100/100 and typecheck passed.

Still to improve:
- The baton still draws a box on the patient and clinic lanes.
- The Due 15:40 tick still sits on the 15:00 insurer label.
- On a phone the 09:00 markers sit a little below the 09:00 tick because the vertical board insets the ends.

## 2026-12-24 — Board label collisions

Done:
- A deterministic layout function sorts events in each lane, caps labels at 170px, keeps them on one line, moves a colliding label below the marker, and merges markers closer than 16px into one cluster with a count badge.
- Clustered events stay listed in the thread. Hover and focus open a popover with the full list.
- Labels have a lane-colour background and 4px padding, and they sit above the baton path.
- Hero escalation screenshots at 1440, 390, 768 and 1920 are in docs/screenshots.
- `npm test` 100/100 and typecheck passed.

Skipped:
- The hour ruler, baton path, toolbar height, hero copy, proposal order and phone titles are the next fixes in this pass.
- 200 percent zoom was not checked in this step.

Still to improve:
- Long titles are cut with an ellipsis at 170px. The full title is on the marker button and in the thread.
- 09:00 is still hidden on the hour ruler. The baton still draws a box on the patient and clinic lanes.
- At 768 the 17:00 tick sits on the NOW tag. The Due 15:40 tick sits on the 15:00 insurer label.

## 2026-12-24 — Timeline board design pass

Done:
- The case screen and the regulator view now follow docs/DESIGN.md v2.2, v2.1 and v2: dark board, amber baton path, Inter and JetBrains Mono, square corners, no cream paper and no serif.
- The case view now includes each finding's `dueAt` and each event's detail label so the board can show the checker due time without recomputing a clock.
- Hero at 16:00 reads "Waiting on Northgate Health", "+0:20", and "Past window, unverified". An unanswered information request still shows Unknown. The agent panel stays amber, and nothing is sent until Approve.
- Checked the case screen and the regulator view at 360, 390, 768, 1024, 1440 and 1920 px. None of those widths overflowed. Screenshots are in docs/screenshots.
- `npm test` 96/96, typecheck, and `npm run build` passed.

Skipped:
- No PNG exports were in docs/design, so the screens were built from DESIGN.md.
- The rejected v1 cream, serif and monogram-baton ideas were not used.
- Browser zoom at 200 percent was not checked.

Still to improve:
- Clinic labels at 09:00 and 09:40 still sit close together on the board.
- On a phone the vertical board shows times more clearly than titles; the event list under the board carries the titles.
- After the summary arrives, a requirements proposal and an escalation can both be waiting. The screen shows both cards.
- nextOwner still names the clinic while only the patient-held card is missing, because the hero case has no requirement_requested events. The hero sentence now also lists the readiness gaps.

## 2026-12-24 — Build and viewport check

Done:
- `npm run build` succeeded.
- The case screen and the regulator view were checked at 390, 800, and 1440 px. Neither page overflowed. The header says `Language model: off (mock)`.
- Play the insurer: the report example became an `info_requested` event. "The purple calendar sang at noon." showed "The reader could not understand that message. Nothing was changed." and added no event. Reset restored the hero case.
- DX-1042 at 09:00 shows "not yet due". Cases whose events sit after the shared clock still show overdue unverified with "not yet due", because the due time is in the future.

## 2026-12-24 — Chatbot baseline

Done:
- `scripts/chatbot-baseline.md` holds a paste-in prompt with the DX-1042 event list and the question "is the insurer late and who must act", the correct answer, and why a chatbot typically cannot be trusted with it: no clock, no memory across steps, no approval gate. No model was called.

## 2026-12-24 — Reader evaluation

Done:
- `src/eval/readerCases.json` has 40 synthetic insurer messages: clear, vague, rude, multi-request, non-English fragments, and prompt injections.
- `npm run eval` scores the mock reader on all 40. The LLM reader is scored only when LLM_API_KEY, LLM_ENDPOINT, and LLM_MODEL are set. This run had no key, so the LLM reader was skipped.
- Mock reader: 33/40. Prompt injections marked approved: 0. Misses: R07 MRI safety questionnaire, R08 physician notes, R12 "Authorised", R29 Spanish, R30 French, R31 Arabic, R32 German. The mock reader is keyword-based and does not read those wordings.
- The mock reader now treats injection phrasing as `other`, and it reads "cannot approve" as a denial rather than an approval.

## 2026-12-24 — Play the insurer

Done:
- The case screen has a Play the insurer box: a text area, three example buttons (asks for a report, approves, denies with a reason), and Submit insurer reply.
- A readable reply is placed in the inbox, the reader turns it into an event, and the agent runs a step. If the reader returns a failure or `other`, the screen says the message could not be understood and the case does not change.

## 2026-12-24 — Language model reader and drafter

Done:
- LlmReader calls a configured endpoint with plain fetch when LLM_API_KEY, LLM_ENDPOINT, and LLM_MODEL are all set. The output must match the existing schema, the quote must be an exact substring, and times or statuses are rejected. Any failure falls back to the mock reader. The audit log records `reader: llm`, `reader: mock`, or `reader: mock-fallback`.
- LlmDrafter receives only case facts (labels, item names, rule id, finding outcome and reason). A checker rejects accusation words unless the finding is late_verified, a missing or changed item label or case id, and any new number or time. A failed check uses TemplateDrafter and logs `drafter: template-fallback`.
- Startup chooses the reader and drafter from the environment. The header shows `Language model: on` or `Language model: off (mock)`. With no key, the repo still runs in mock mode.
- README and the reader notes say only synthetic text may be sent, and real health data must never go to an overseas model.

## 2026-12-24 — Hours past due

Done:
- The regulator table shows "not yet due" when hours past due would be negative. A missing due time still shows "not timed". Zero and positive hours still show as hours.
- `formatHoursPastDue` is covered by a test. The domain summary still stores the raw hour difference, including a negative value for a clock that has not reached its limit.

## 2026-12-08 — Demo polish

Done:
- Demo mode resets to the hero case at 09:00 and shows a one-line caption above the case. Captions toggles that line off and on. New timeline rows fade in, and badges change colour with a short transition. prefers-reduced-motion turns both off.
- README covers what the prototype is, the simulated data, how to run it, the design in five lines, the privacy and legal statement, the unverified-rules note, and what to check before any real use. docs/DEMO-SCRIPT.md is the four-minute spoken walkthrough, including the regulator view and the evaluation numbers.
- Secondary text is darker so it stays readable on the page background. Removed an unused clock helper and an unused service-code export. .env.example is still only a commented placeholder. No keys or personal data in the repo.
- Checked Demo mode, Captions, and Approve in the browser. The case screen does not overflow at 800 or 390 px.

## 2026-12-08 — Regulator view

Done:
- GET /api/regulator summarises all 25 synthetic cases at the shared simulated clock: finding counts, a row per case (worst outcome, owner, rule, hours past due), and delay counts by party and by insurer.
- /regulator shows the tiles, the party bar list, the insurer counts, and a table that sorts and filters. The honesty line is on the page. A case id opens that fixture on the main screen without moving the clock.
- Unverified rules do not produce a late verified count. Checked in the browser at 1440, 800, and 390 px. The page does not overflow. +1h moved DX-1042 from 6 h past due to 7 h. The pending filter left the three insurer-silent cases.

Notes:
- Tiles count cases by their worst outcome. The party bars count every overdue finding, so those two numbers do not match when one case has more than one overdue clock.
- Hours past due is the current simulated time minus that clock's due time. A case whose events sit in the future shows a negative age.

## 2026-12-08 — Evaluation

Done:
- `npm run eval` scores the 25 cases and the three scenarios against a hand-written key. Deadline accuracy 127/127, unknown-state 4/4, next owner 25/25, missing items 82/82, approval compliance 100% (0 sent without approval, 5 stored), audit 35/35 passes, false accusations 0.
- The report is eval-report.md and eval-report.json. The Limits section says the data is synthetic and hand-built, so the numbers show the logic is correct, not real-world accuracy.
- A case is reviewed at its latest recorded time. An insurer-silent case is reviewed 7 hours after receipt. Open payment clocks on the resubmission cases are still pending at that time.

## 2026-12-08 — Requirement proposals stay on the human review queue

Done:
- A propose_requirement_update action is addressed to the human review queue. That queue is not a party. Approving it writes "accepted for review" on the audit log and does not call World.send. The card still says the agent cannot change the rules. The requirements table is unchanged.

## 2026-12-08 — Agent panel

Done:
- POST /api/step runs one pass. GET /api/state now includes the approval queue, the drafts, the audit log, and the missing-items list. POST /api/action/:id/approve, /reject, and /edit update that queue.
- The agent panel sits on the right and drops below the case on a narrow screen. Auto is on, so a step runs after a clock change, a reset, a scenario change, or an approval. Approve is disabled while a request is in flight. Nothing is marked sent until Approve. A sent card shows "Sent (simulated)" and the simulated time.
- A requirements proposal is labelled "Proposal for human review. The agent cannot change the rules."
- The clinic view lists missing items. The insurer view shows the draft as recipient, subject, and request. The patient view is one plain next step. The regulator view is the timeline and the timing findings, with no draft.
- The scenario menu lists the hero case, a late submission, and a missing timestamp. The clock buttons include +7h.
- In the browser, Approve on the referral request, the card request, and the submission, then +7h, then Approve on the clinical-summary follow-up, leaves an escalation to the insurer still proposed. The draft says the window cannot be confirmed. Checked at 1440, 800, and 390 px with no overflow.

Notes:
- Jumping seven hours from 09:00 releases the insurer's message and passes the six-hour mark together, so the next card after the summary arrives is the escalation. The requirements proposal is the card you get if you step while that clock is still inside six hours.
- The approver recorded in the audit is "demo reviewer". There is still no login.
- A page reload does not run another step when a draft is already waiting.

## 2026-12-08 — Case screen

Done:
- One in-memory world, reached through GET /api/state, POST /api/advance, POST /api/reset, and POST /api/scenario. The page shows the hero case: Clearloop, DX-1042, a SIMULATED DATA badge, the simulated clock, and +1h, +6h, +24h, +7d, and Reset.
- The role switcher only changes the heading. The banner names the owner and the clock. The timeline lists actor, time or "time missing", source, a synthetic badge, and the evidence reference. Findings show the badge, rule id, reason, and "rule not yet verified" when that clock's rule is unverified and the clock has started.
- Badge text comes from src/ui/badges.ts. Colour is never the only signal. Focus rings and prefers-reduced-motion are in the stylesheet.
- Checked in the browser at 1440, 800, and 390 px. Nothing overflows. +1h moved the timeline from the order to the 09:40 submission and receipt. Reset returned to 09:00. A receipt with no timestamp renders "time missing" in amber.

Notes:
- The role switcher does not filter the timeline yet. That is the next prompt.
- There is no +7h button yet. The screen has the four jumps the shell prompt lists.
- The in-memory world resets when the server process restarts.

## 2026-12-08 — Scenarios

Done:
- Three scenarios: hero (DX-1042), provider-late (submission at 3 hours, overdue_unverified, owner clinic), and missing-timestamp (insurer receipt has no time, cannot_verify).
- src/scenario.test.ts plays each one through the loop with scripted approvals and checks findings, owners, actions, and audit rows.
- `npm run demo` prints the hero transcript from the order to the escalation proposal, which stays unsent.
- A missing timestamp now produces a follow-up that says the clock cannot be judged and asks the clinic for the receipt record. It does not accuse anyone.

Notes:
- provider-late is overdue_unverified because the submission rule is still unverified. late_verified is not produced.
- The requirements proposal is still the pass before the 7-hour jump. The transcript ends on the escalation.

## 2026-12-08 — Message reader

Done:
- MessageReader returns a structured event or a failure. Allowed types are info_requested, decision_approved, decision_denied, and other. The validator rejects a quote that is not in the message, an unknown type, and any time, deadline, or status field.
- MockReader is the default. It reads the hero sentence as an information request for "clinical summary", plus ten more examples. The evidence quote is an exact substring.
- LlmReader calls a plain fetch only when LLM_API_KEY and LLM_ENDPOINT are both set. It validates the output and falls back to the mock on any failure. No key or endpoint is hard-coded. The file says real health data must not go to an overseas model.
- The hero script now delivers the insurer sentence as inbox text. The loop's sense step reads it and records the event, with the quote stored as evidenceRef. The hero test follows that path through to the escalation.

Notes:
- The loop stamps the read event with the simulated now. The reader itself still has no clock.
- The clinic script answers a body that mentions "radiologist". The follow-up quotes the insurer's words, which contain that phrase, and the document id is clinical_summary so it closes the request the reader created.

## 2026-12-08 — Agent sender

Done:
- Message.from accepts the parties or "agent". "agent" is not a Party and is never written as an event actor.
- Every message the loop sends uses from "agent". senderLabel renders that as "Clearloop agent".
- Scripted replies still match on recipient and body only. A message from the agent still collects the referral letter.

## 2026-12-08 — Agent loop

Done:
- One pass senses new events, runs checkCase and the readiness check, and proposes at most one action. Priority is missing documents, then submit, then a follow-up for an unanswered information request, then escalation when a clock is overdue, then a requirements proposal.
- approve is the only path that calls World.send. reject and a failed approval leave the outbox empty. edit keeps the action proposed. A third edit of the same draft is refused.
- Template drafts quote the case labels, the item, and the rule id. cannot_verify and overdue_unverified use "we cannot confirm whether the response window has passed because ...". The drafts do not say violated, breach, or non-compliant.
- The hero test collects the referral and the card, asks the clinic to submit, waits for the scripted 09:40 submission and the later information request, asks the clinic for the radiologist summary, proposes a requirements-table change without editing the table, fast-forwards 7 hours, and stops with an escalation still proposed.
- Each pass writes sense, findings, and propose audit rows. Approval, rejection, and edits are logged too. A second step with no new events does not add another action.

Notes:
- The requirements proposal is raised on the pass after the summary arrives, while the insurer clock is still inside six hours. The escalation is the next pass, after the 7-hour fast-forward. One action per pass, so they are not the same card.
- After send, the stored status is sent. The audit row is the approval record.
- Outgoing messages use the sender "agent", shown as "Clearloop agent". See the note above.
- A missing timestamp or contradictory events produce no action.
- No model is called. TemplateDrafter is the default.

## 2026-12-08 — Simulator

Done:
- SimClock moves only through advance and reset. Callers pass `now` in; nothing reads the wall clock.
- Patient, clinic, and insurer replies are functions of the message and the script. The hero script is data in src/sim/scripts/dx-1042.json.
- World keeps the case, the clock, the outbox, and the inbox. send rejects a message with no approvedBy. advance releases events whose simulated time has arrived. reset restores the start state.
- The hero script: the patient returns the card copy when asked, the clinic returns the referral when asked, pre-authorisation and insurer receipt land 40 minutes after the order, the insurer asks at 14:40 for the radiologist's clinical summary (not on the requirements list), the clinic returns that summary when asked, and the insurer then stays silent.

Notes:
- Party functions are (script, message, clock), with the script standing in for that party's behaviour. Scenarios differ by JSON file.
- The scheduled submission is tied to the clock, not to whether the file is complete. The hero test asks for the missing documents before that 40-minute mark.
- Inbox messages from the script have approvedBy null. They are incoming. Outgoing send still requires an approver.

## 2026-12-07 — Readiness

Done:
- readinessCheck compares document_provided events with the requirements row for the case's insurer and service. Missing items are split into patient and clinic.
- canSubmit is true only when the file is complete, or when the caller passes a human override. hasSubmitOverride is true only for a human_approved event with detail.override true.
- proposeRequirementUpdate returns a needs_human_review proposal and does not change the requirements array. An item already on the list returns null.
- DX-1042 is missing exactly the referral letter (clinic) and the insurance card copy (patient).

## 2026-12-07 — Synthetic data

Done:
- Five fictional insurers, five fictional clinics, and patient labels including Sara Demo and Patient A onward. Insurer and clinic labels include "(fictional)".
- Requirements for MRI, CT scan, elective knee surgery, and specialty drug. Every item is verified false and carries the illustrative source note. Northgate Health MRI asks only for a referral letter (clinic) and an insurance card copy (patient). Cedar Plan MRI adds a clinical note and a prior imaging report, so the lists differ by two items.
- 25 cases. DX-1042 is Sara Demo at Palm Clinic, Northgate Health, MRI, with only the 09:00 order. The other cases cover on-time, provider-late, insurer-silent, unanswered information requests, missing timestamps, contradictory timestamps, a duplicate submission, rejection then resubmission, late payment, and one emergency.
- Loaders throw on malformed data. Every event provenance is synthetic. checkCase on the set never returns late_verified.

Notes:
- The category list in the prompt adds up to 25 and also asks for DX-1042 with only the order. The hero is the 25th case, so insurer-silent cases are 3 rather than 4. On-time cases are 5. The silent path is the same clock the unit tests already cover past 6 hours.
- Provider-late cases are overdue_unverified, not late_verified, because the submission rule is still unverified.

## 2026-12-07 — Domain rules

Done:
- Case, event, and finding types in src/domain/types.ts.
- src/domain/rules.json holds the directive clocks. Every rule has verified false. info_request_pauses_insurer_clock has value "unknown".
- checkCase computes each clock. Exactly on the limit is on time. One millisecond past an unverified limit is overdue_unverified, with the reason "past the limit, but this rule is not yet verified against the directive".
- A missing or unreadable timestamp is cannot_verify and the reason names the event. An end time before the start is cannot_verify with reason "events are contradictory".
- An unanswered information request after pre-authorisation makes the insurer response clock cannot_verify. A later document for that item lets the clock run from insurer receipt.
- Calendar-day limits use the UTC calendar. 31 January plus 45 days is 17 March. 31 January plus 30 days is 2 March.
- nextOwner: clinic when the order has no submission or an information request is open; the party who holds a missing requested item; insurer while a decision or payment is open; unknown when timestamps contradict or are missing.
- late_verified is returned only if a caller passes a rule with verified true. The shipped file never does.

Skipped:
- Claims via eClaimLink, the two-resubmission cap, and the delay-fee / fine figures are in the rules file as informational records. checkCase does not turn them into clock findings.

Notes:
- The hero wording says the 6-hour clock "starts" after the extra report arrives. This checker starts that clock at insurer_received. While the information request is unanswered the result is cannot_verify, so it does not call the insurer late. After a further 7 hours with no decision the result is still overdue_unverified.
- A provider submission after the hour is overdue_unverified while the rule stays unverified. late_verified is the same fact only after verified is set to true.
- If the patient and the clinic both hold missing items, nextOwner returns clinic and names both holders in the reason.

## 2026-12-07 — Scaffold

Done:
- Next.js 16.5.0 App Router app with React 19.3.1 and TypeScript, in this folder. No Tailwind. Styles are plain CSS in app/globals.css.
- Dev dependency tsx 4.23.15. Scripts: test (`tsx --test "src/**/*.test.ts"`), typecheck (`tsc --noEmit`), eval (`tsx src/eval/run.ts`).
- Folders src/domain, src/agent, src/sim, src/reader, src/eval, and src/data, each with a short README.
- .env.example contains one commented line: `# LLM_API_KEY=`. No real key.
- One passing test at src/scaffold.test.ts.
- Home page heading is "Clearloop (prototype, simulated data)". Served at http://localhost:3000 (HTTP 200, document title Clearloop).
- `npm test` and `npm run typecheck` passed before the commit. Not pushed.

Skipped:
- ESLint. Dependencies are next, react, react-dom, typescript, @types/node, @types/react, @types/react-dom, and tsx.
- Evaluation metrics. src/eval/run.ts prints "Clearloop eval is not implemented yet." so the script has a file to run. The real runner belongs to a later prompt.

Notes:
- The Next.js 16.5 template enables cacheComponents and partialPrefetching. Both stayed on. The home page still renders.
- `next dev` writes its own block into AGENTS.md unless told not to. next.config.ts sets agentRules: false and experimental.agentUpgrade: false. The original AGENTS.md text is intact.
- Appended `next-env.d.ts` to the existing .gitignore. Next rewrites that file, and it imports generated types under .next. Committing it would make typecheck fail before the first `next dev`.
- npm warned that the esbuild install script (a tsx dependency) is outside allowScripts. `npm test` still passed.
- The hydration warning in the dev log came from the browser checker adding a data-cursor-ref attribute.
