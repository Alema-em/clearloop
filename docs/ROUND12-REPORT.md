# Round 12 report

Presentation only. Logic, rules, scoring, validators, data files, and evaluation numbers were left unchanged. All data is synthetic. Shipped rules stay unverified.

## What changed

- The story hero is a full-bleed 3D relay. Four labelled nodes sit on a ring. A glowing baton travels node to node with a short trail. The scene pins during the four scroll steps. On a phone or tablet the scene sits above the step text.
- Story type is larger, number tiles count up, and the footer stays honest: "Simulated data. Rules from PD-05-2025 are unverified." `STORY_REPO_URL` is empty until a public repository exists.
- Motion 15.0.3 loads only on `/`. Putting it on `/app` added 41.2 KB gzip, over the 20 KB limit, so the app kept its CSS drawer and number transitions.
- Phone and tablet headers stay on one row. "Simulated data" moves to a tag under the header. Narrow boards show every second hour. Same-time markers in one lane become one marker with a count. Unused CSS from earlier rounds is gone.
- Phone number tiles now stay inside the screen.

## Checks

- `npm test`: 157/157
- `npx tsc --noEmit`: passed
- `npm run build`: passed
- `"verified": true` was not found in the source. Every shipped `verified` flag is `false`.
- A scan for `sk-` found only the instruction lines in the run prompts and the Round 11 report.
- No commit message contains `Co-Authored-By`.

Evaluation numbers on the story page are the existing synthetic scores: 127/127 clocks, 25/25 owners, 82/82 missing items, 23/30 held-out reader messages.

## Bundle size

Measured from the production HTML after `npm run build`. First-load JS and CSS are the assets listed in that HTML. The 3D chunk is not in the first HTML.

| Route | JS | JS gzip | CSS | CSS gzip |
| --- | --- | --- | --- | --- |
| `/` | 679.9 KB | 216.3 KB | 30.4 KB | 7.0 KB |
| `/app` | 618.5 KB | 189.7 KB | 30.4 KB | 7.0 KB |
| `/app/regulator` | 590.7 KB | 181.3 KB | 30.4 KB | 7.0 KB |

Geist and Geist Mono are 68.1 KB and 69.5 KB.

The lazy 3D chunk `338s_dqonsqv-.js` is 922.2 KB uncompressed and 244.5 KB gzip. It loads only on `/`.

Motion added about 39 KB gzip to `/` (177.0 KB to 216.3 KB). `/app` stayed at 189.7 KB gzip.

## Screenshots

Saved in `docs/screenshots/`:

- Story hero: `round12-story-hero-{390,768,1440}-{light,dark}.png`
- Story steps: `round12-story-step{1,2,3,4}-{390,768,1440}-{light,dark}.png`
- Mid-animation baton: `round12-story-baton-1440-light.png`
- Case hero: `round12-case-hero-{390,768}.png`

## Scroll check

At 1440 and 390 the story scrolled through the hero, all four steps, the promises, the numbers, and the footer. The canvas stayed painted. No horizontal overflow. The four step headings changed in order. No flicker of an empty box after the first paint.

## Open problems

- The first story view can still show the poster for a moment before the 3D scene paints.
- The 3D chunk is still large. A mid-range phone was not measured.
- Opening a dataset case whose dates differ from the current simulated clock stretches the timeline, so hour labels crowd together.
- `STORY_REPO_URL` is still empty.
- The Next.js dev overlay can show an issue from the 3D canvas unmount. The production build does not show that overlay.
