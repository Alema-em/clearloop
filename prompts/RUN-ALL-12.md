# RUN-ALL-12: make the story page truly premium, then tidy the rest

Read `docs/DESIGN-V3.md`. Presentation only. Do not change logic, rules, data or evaluation numbers. Run `npm test`, `npx tsc --noEmit` and `npm run build` after each part and commit after each part. No Co-Authored-By lines, no push, no rule set to verified, no keys in files.

Round 11 made the app screens clean and good. The story page at `/` is not yet good enough: the 3D is small and sits in a boxed frame with a lot of empty space, the four nodes overlap (the blue one hides behind the green one), the baton is barely visible, nothing is labelled, and it does not feel cinematic. Fix that first.

## Part 1: the 3D hero

1. Remove the boxed frame. The scene fills the whole hero area behind and beside the headline, edge to edge, with the text laid over a soft gradient so it stays readable.
2. Layout of the nodes: place the four nodes on a clear ring that faces the camera (a gentle tilt, not edge-on), evenly spaced so none overlaps another at any camera angle. Larger nodes (about twice the current size), rounded, with a premium material: soft clearcoat or glass-like look, subtle environment lighting (use a small procedural or very small HDR environment, under 200 KB), soft shadow or contact glow on the floor.
3. Labels: a small, crisp text label next to each node (Patient, Clinic, Insurer, Regulator) using drei `Html` or sprites, with a colour dot. Labels follow the node and stay readable in both themes.
4. The baton: a clearly visible glowing capsule in the accent colour with a soft trail, travelling node to node along curved paths with easing, pausing briefly at each node. One slow loop in the hero.
5. Camera: slow, subtle drift and a small pointer parallax on desktop. Damping on everything. No jumps.
6. Scroll story: pin the scene. Each of the four steps moves the baton to the right node, brightens that node, and shows the step text beside it. Smooth in both directions. On phones, put the scene full width above the step text with a sticky position that does not cover the text, and fix the case where the canvas sticks above the steps.
7. First paint: show the poster (same composition as the real scene, so there is no visible jump) and fade the canvas in when ready. No flash of an empty box.
8. Reduced motion: still composition, no loop, no camera drift, steps change the highlighted node only.
9. Performance: reduce the lazy chunk (check unused drei helpers, import only what is used, no post-processing). Report the gzip size. Phone scene stays simplified. Cap pixel ratio at 2. Pause offscreen.

## Part 2: story page polish

Bigger display type on desktop (up to 96 px, tight tracking), more vertical rhythm and breathing room, a subtle gradient or glow behind the hero that follows the theme, number tiles with a gentle count-up that respects reduced motion, and a footer that stays honest: "Simulated data. Rules from PD-05-2025 are unverified." Remove the line about the source staying in this repository (we will publish a repository link later; leave a clearly marked constant in one place to fill in).

## Part 2b: smooth UI motion with Motion

Install the open-source `motion` package (pin the version) and use it, not hand-written timers, for: page and section reveals on the story page (fade and rise, once, 400 ms, staggered by 60 ms), the drawer and bottom sheet open and close on the app (spring, no bounce past 4 percent), the hero number change, and the number tiles count-up. Use `LazyMotion` with the `domAnimation` feature set and `m` components so the extra JavaScript stays small. Wrap with a reduced-motion setting so every animation becomes an instant change. Report the added JavaScript size. If it adds more than 20 KB gzip to `/app`, only load it on the story page and keep the CSS transitions in the app.

## Part 3: known issues from round 11

- Phone and tablet headers wrap onto two rows: make the header one row at 360, 390 and 768 (wordmark, case chip, icon-only theme toggle, Demo button; "Simulated data" moves into a small tag under the header or into the Demo drawer on narrow screens, but stays visible somewhere on every screen).
- At 768 the 09:00 and 10:00 timeline labels overlap: thin the tick labels to fit (every second hour on narrow widths).
- Overlapping markers at the same time (two dots at 09:00 in the Clinic lane): group them into one marker with a count.
- Remove unused CSS left in `globals.css` from earlier rounds. Check that nothing visible changes.

## Part 4: verification

1. Tests, typecheck and offline build pass. Keep or increase the test count.
2. Screenshots to `docs/screenshots/round12-*.png`: story hero and each of the four scroll steps at 390, 768 and 1440 in light and dark. Also the case hero at 390 and 768. Capture at least one mid-animation frame to show the baton and trail.
3. Check the page by scrolling the whole story in a browser at 390 and 1440. Note any jank or flicker honestly.
4. Update `docs/ROUND11-REPORT.md` or add `docs/ROUND12-REPORT.md` with bundle sizes (including the gzip 3D chunk) and open issues.
5. Verified-true grep, `sk-` scan and no Co-Authored-By in any commit message. Do not push.

Reply with a short report: test counts, build, bundle sizes, screenshots, known issues.
