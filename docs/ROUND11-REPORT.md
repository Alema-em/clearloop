# Round 11 report

Presentation only. Logic, rules, scoring, validators, data files, and evaluation numbers were left unchanged. All data is synthetic. Shipped rules stay unverified.

## What changed

- Self-hosted Geist and Geist Mono. Added v3 tokens, a light and dark theme, and a toggle that follows the system until a choice is saved.
- Moved the case screen to `/app` and the regulator view to `/app/regulator`. `/` is now the story page. Nothing redirects silently.
- Rebuilt the case screen: slim header, hero card, quiet timeline, agent card, closed Details drawer, and a Demo drawer. The hero headline and the window line still come from the same finding.
- Restyled the regulator view with the same header and hero, a five-column table on desktop, and cards on phones.
- Added the 3D story page with pinned `three`, `@react-three/fiber`, and `@react-three/drei`. The scene loads only on `/`. A poster shows until WebGL is ready, and when WebGL is missing.
- Added short app motion, AA contrast in both themes, Escape and focus handling, and 44 px phone targets.

## Checks

- `npm test`: 149/149
- `npx tsc --noEmit`: passed
- `npm run build`: passed
- `"verified": true` was not found in the data or rules. Every shipped `verified` flag is `false`.
- A scan for `sk-` found only the instruction line in `prompts/RUN-ALL-11.md`.
- No commit message contains `Co-Authored-By`.

Evaluation numbers on the story page are the existing synthetic scores: 127/127 clocks, 25/25 owners, 82/82 missing items, 23/30 held-out reader messages.

## Bundle size

Measured from the production HTML after `npm run build`. Sizes are uncompressed first-load assets listed in that HTML. The 3D chunk is not in the first HTML.

| Route | JS | CSS | Fonts | Total |
| --- | --- | --- | --- | --- |
| `/` | 570.0 KB | 33.2 KB | 137.7 KB | 740.8 KB |
| `/app` | 618.4 KB | 33.2 KB | 137.7 KB | 789.2 KB |

The lazy 3D chunk `3y5f2k0tv7a-b.js` is 912.9 KB uncompressed and 241.1 KB gzip. It loads only on `/`.

## Screenshots

Saved in `docs/screenshots/`:

- Story: `round11-story-{390,768,1440}-{light,dark}.png`
- Case hero: `round11-case-hero-{390,768,1440}-{light,dark}.png`
- Case timeline: `round11-case-timeline-{390,768,1440}-{light,dark}.png`
- Case details open: `round11-case-details-{390,768,1440}-{light,dark}.png`
- Case demo drawer open: `round11-case-demo-{390,768,1440}-{light,dark}.png`
- Regulator: `round11-regulator-{390,768,1440}-{light,dark}.png`
- Arabic draft on a phone: `round11-arabic-390.png`

## Open problems

- Phone and tablet headers still wrap onto two rows so Simulated data and Demo stay on screen.
- At 768 the timeline hour labels 09:00 and 10:00 sit too close and overlap.
- The first story view can show the poster for a moment before the 3D scene paints.
- On a phone or tablet the story canvas sticks above the steps instead of sitting beside them.
- The 3D chunk is large. A mid-range phone was not measured in this round.
- There is no public git remote, so the story footer says the source stays in this repository.
- Delay bars and the old regulator count tiles were left off so the page stays calm.
- Some unused CSS from earlier rounds is still in `globals.css`.
- On a phone the Details tabs wrap onto two rows.
