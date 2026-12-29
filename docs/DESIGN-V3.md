# Clearloop design v3 (supersedes v2.2 where they differ)

Goal: calm, premium, easy to understand in five seconds. The v2.2 board had too much on one screen, an all-caps headline, amber everywhere and demo controls in the way. v3 keeps the same logic and the same data. Only presentation changes.

Reference mood (principles only, never copy a layout, image or brand): big confident type, lots of empty space, one object as the hero, soft surfaces, one accent colour, smooth motion that explains something.

## 1. Two surfaces

1. **Story page at `/`** (new). A cinematic 3D page that explains the idea in 20 seconds and sends people to the live case.
2. **The app at `/app`** (the current case screen moved here, plus the regulator view). Calm, flat, fast. No 3D in the app.

3D lives only on the story page. The app must stay clear and quick.

## 2. Principles

- One question per screen. Case screen: **Whose turn is it, and is it late?** Everything else is secondary.
- Progressive disclosure. Show the answer first. Details open on demand.
- Sentence case everywhere. No all-caps headlines, no italics, no serif.
- Mono type only for times and numbers.
- Colour carries meaning only: red = past due, green = on time, one accent for the baton and the primary button. Party colours appear only as small dots and the lane labels.
- Never show demo controls to a normal visitor.

## 3. Tokens

Fonts (self-hosted through the `geist` npm package or local files, never Google Fonts): **Geist** for text and headlines, **Geist Mono** for numbers and times.

Type scale (px, desktop / phone): display 72 / 40, title 32 / 24, body 18 / 17, small 15 / 15, mono number 56 / 40 for the hero time, mono small 14 / 14. Nothing else. Line height 1.1 for display, 1.5 for body. Letter spacing -0.02em on display and title.

Spacing: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 72 / 120. Content max width 1200. Page padding 24 phone, 48 desktop.

Radius: 12 for cards, 999 for chips and buttons. Soft borders (1px at 8% ink). Shadows: one soft shadow only.

Colour, light theme: paper `#F6F5F2`, surface `#FFFFFF`, ink `#0E0F11`, muted `#5E6268`, line `rgba(14,15,17,0.08)`, accent `#FF5B1F`, late `#D6342B`, ok `#15803D`.
Colour, dark theme: paper `#0B0C0E`, surface `#14161A`, ink `#F4F4F2`, muted `#9AA0A6`, line `rgba(255,255,255,0.10)`, accent `#FF7A3D`, late `#FF6B5E`, ok `#3DDC97`.
Party dots (both themes): patient `#E8735A`, clinic `#2FBF84`, insurer `#4C8DF6`, regulator `#9B6FD6`.

Theme: light and dark with a toggle (top right, icon button with a label for screen readers). Default follows the system setting. The choice is saved in localStorage inside try and catch. Set the theme with a tiny inline script before first paint so there is no flash.

Contrast: WCAG AA for all text in both themes.

## 4. Case screen (`/app`) layout

From top to bottom, in this order:

1. **Slim header.** Wordmark left, case picker as a compact menu, theme toggle, a "Simulated data" tag, a small "Demo" button right. Nothing else. The clock sits in the hero, not here.
2. **Hero card (the answer).** Large sentence-case line: "Waiting on Palm Clinic". One status chip: On time / Past the window / Cannot verify. One big mono number (time left or time over). One line explaining the window ("Window 1 h from 09:00, due 10:00"). One primary button: the next action ("Review the draft"). A secondary text button: "Explain this case".
3. **Timeline.** Four quiet lanes, one baton line in the accent colour, a thin NOW marker. Fewer labels: only the key events. Everything else in a tooltip or the drawer. On phones a vertical timeline.
4. **Agent card.** Only when there is a draft: the proposed message, three buttons (Approve and send, Edit, Reject) and one line "Nothing leaves until you approve."
5. **Details drawer or tabs** (closed by default): What happened, Evidence and sources, Audit log, Timing findings. One tab at a time. On phones a bottom sheet.

Remove from the main screen: the preview toggle and banner (move to Demo), the scenario picker (move to Demo), Auto and Run step (move to Demo), the language-model chip (move to the footer of the Details drawer), duplicate sentences, small caps labels.

**Demo panel:** a button in the header opens a right drawer (bottom sheet on phones) with scenario, Run agent step, Auto, Play the whole story, Replay, Reset, Captions and the preview toggle. When preview is on, a thin banner stays visible: "Preview: rules shown as if verified. They are not." Escape closes the drawer. Focus is trapped while open.

## 5. Regulator view

Same header and hero pattern. A calm table of cases with one status chip each. Click opens the case. No density tricks: at most five columns on desktop, cards on phones.

## 6. Story page (`/`) content and motion

Honest, short, no hype. Sections:

1. **Hero.** Display line: "Every approval is a relay." Sub line: "Clearloop follows one health insurance case across the patient, the clinic, the insurer and the regulator, and tells you whose turn it is." Primary button "See the live case" (to `/app`). Secondary "How it works" (scrolls). The 3D scene sits behind and beside the text.
2. **How it works,** a pinned scroll story of four steps with the 3D scene reacting:
   - The order starts the clock.
   - The clinic submits. The baton moves.
   - The insurer replies, or asks for more.
   - Plain code checks the clocks. If it cannot verify, it says so.
3. **Three promises.** Plain code decides deadlines. A person approves everything. Unknown stays "cannot verify".
4. **Honest numbers.** Four number tiles (127/127, 25/25, 82/82, 23/30 held-out) with a one-line note that these are our own synthetic tests.
5. **Footer.** "Simulated data. Rules from PD-05-2025 are unverified." Link to the repo and the app.

### 3D scene

- Libraries: `three`, `@react-three/fiber`, `@react-three/drei`. Dynamic import with `ssr: false`. Load only on `/`. Show a static poster image (or CSS gradient with four dots) until it is ready and whenever WebGL is missing.
- Objects: four soft rounded nodes on a loose ring (patient, clinic, insurer, regulator, each in its party colour, matte with subtle glass), thin guide curves between them, and one glowing capsule baton in the accent colour travelling along the curves with easing. Soft studio lighting. Light theme gets a bright backdrop, dark theme a deep one with a faint glow.
- Motion: the baton loops slowly in the hero. In the pinned story, scroll progress drives the baton and a gentle camera move. Smooth, never jumpy. Use damping.
- Respect `prefers-reduced-motion`: no camera motion, no loop, show a still frame and let the step text change instead.
- Performance: cap device pixel ratio at 2, pause rendering when the tab or canvas is offscreen, no heavy textures, no models over 200 KB, no post-processing. Phones get a simplified scene (fewer segments, no shadows). Target: smooth on a mid-range phone.
- No layout shift: reserve the canvas size.
- Accessibility: the canvas is decorative (`aria-hidden`). The same story is available as plain text. Nothing essential exists only in 3D.

## 7. Motion in the app

Small, meaningful only: the baton line slides when the owner changes, the hero number ticks, drawers ease in (200 ms). No bouncing, no parallax. Reduced motion turns these into instant changes.

## 8. Responsive

Check 360, 390, 768, 1024, 1440 and 1920. Phone: single column, hero first, vertical timeline, details as a bottom sheet, 44 px touch targets. No horizontal scroll anywhere.

## 9. Content rules

- No machine ids in visible text, short titles, sentence case.
- Keep "Simulated data" visible on the app and the story page.
- Never state or imply a rule is verified.
- Arabic drafts keep the current left-to-right runs for ids and English names.
