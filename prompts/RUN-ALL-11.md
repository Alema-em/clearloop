# RUN-ALL-11: premium redesign (design v3)

Read `docs/DESIGN-V3.md` first. It is the design for this round and wins over `docs/DESIGN.md` wherever they differ. Change presentation only. Do not change the logic, rules, scoring, validators, data files or evaluation numbers.

Work in the order below. After each part run `npm test`, `npx tsc --noEmit` and `npm run build`. Commit after each part with a short plain message. Never add Co-Authored-By or any attribution line. Never push. Never set a rule to `verified: true`. Never put a key in any file.

## Part 1: foundations

1. Self-host Geist and Geist Mono (the `geist` package or local font files through `next/font/local`). No network font requests at build time.
2. Create design tokens as CSS variables for both themes, the type scale, spacing and radius exactly as in section 3. Remove old tokens and unused CSS.
3. Add the light and dark theme with a toggle, system default, saved in localStorage inside try and catch, set by a small inline script before first paint (no flash). Icon button with an accessible name.
4. Move the app to `/app` (case screen and regulator view). Update every link, test and doc that pointed at the old routes. Redirect nothing silently: add a simple `/` placeholder until Part 4.

## Part 2: case screen, decluttered

Rebuild the case screen exactly as section 4 describes: slim header, hero card, quiet timeline, agent card, closed details drawer with four tabs. Move the preview toggle, scenario picker, Auto, Run step, Play the whole story, Replay, Reset and Captions into a Demo drawer (bottom sheet on phones, Escape closes, focus trapped). Keep the preview banner visible while preview is on. Move the language-model chip into the Details drawer footer.

Hard rules:
- The hero headline and the past-window box must still come from the same finding (keep the existing test over all 25 cases).
- Sentence case, no italics, no all caps headlines, mono only for times and numbers.
- At most five distinct text sizes on the screen, all from the scale.
- No horizontal scroll at 360, 390, 768, 1024, 1440 and 1920.
- The page above the fold at 1440 shows: header, hero card, and the top of the timeline. Nothing else.

## Part 3: regulator view

Apply the same header and hero pattern, a calm table (cards on phones), at most five columns on desktop.

## Part 4: the 3D story page at `/`

Build the story page from section 6. Install `three`, `@react-three/fiber` and `@react-three/drei` (pin versions). Dynamic import with `ssr: false`, loaded only on `/`. Provide the static poster fallback for slow loads and for no WebGL. Implement the pinned scroll story with a scroll-driven baton, damping on camera and baton, `prefers-reduced-motion` handling, offscreen pause, device pixel ratio cap 2, a simplified phone scene, reserved canvas size (no layout shift), and `aria-hidden` on the canvas with the same story as plain text.

Check yourself with the browser: scroll the whole page at 390, 768 and 1440 in both themes. It must feel smooth with no jumps or flicker, and the first view must show the headline and the primary button without waiting for the 3D.

Copy must be honest: keep the lines in section 6. Do not claim real data, real approval or verified rules.

## Part 5: motion and polish

Small meaningful motion in the app (section 7). Check contrast AA in both themes. Check keyboard use: tab order, visible focus rings, Escape closes drawers. Check touch targets 44 px on phones.

## Part 6: verification and report

1. `npm test`, `npx tsc --noEmit`, `npm run build` all pass offline.
2. Update tests for the route move and the new UI. Do not delete tests to make them pass. Keep or increase the test count.
3. Save screenshots to `docs/screenshots/round11-*.png`: story page, case screen (hero, timeline, details open, demo drawer open), and regulator view, each at 390, 768 and 1440 in light and dark, plus the Arabic draft on a phone.
4. Update `docs/DESIGN.md` with a pointer to v3 at the top, and add `docs/ROUND11-REPORT.md` with what changed, the bundle size of `/` and `/app`, and any problem left open. Be honest about anything that is not smooth.
5. Run `grep -rn '"verified": *true'` on the data, a secret scan for `sk-`, and a check that no commit message contains "Co-Authored-By".
6. Do not push.

When finished, reply with a short report: test counts, build result, bundle sizes, screenshot names and known issues.
