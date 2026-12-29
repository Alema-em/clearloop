# Design

The current screens use `docs/DESIGN-V3.md`. Where this file and v3 differ, v3 wins. The v2 and v2.2 notes below are kept as history.

# v2.2 FULL DETAIL (build this; it keeps the v2.1 look and the v2.1 board)
Figma frame: "Case screen v2.2 / full detail". Everything above the fast-forward row is identical to v2.1 (top bar, hero, guide line, board, fast forward). The lower half is the detail layer, and nothing from the previous app version may be lost:
LEFT column (760px):
- "What happened" (Inter Bold 22, amber) with the date line "Monday 6 April, simulated".
- A vertical thread, one row per event, in order: time (mono 13 dim), a 16px dot coloured by actor (clinic green, patient coral, insurer blue, agent white, "nothing yet" = hollow amber ring), a title (Inter semibold 16), a detail line (Inter 14 dim), and optional parts: an EVIDENCE chip (outlined mono 12 box with the fixture reference or the exact insurer sentence in quotes) and an outcome mark (green circle "On time"). Rows come from the case events plus the agent's own steps ("Agent noticed two missing items ... You approved both"). The last row is the open item ("No response yet", hollow ring, with the reason it cannot be judged).
- Audit log below it: title, entry count, bordered box with the three newest rows (time, a small outlined kind chip like sense, approved, reader, then the text in mono 13) and a "Show all" control.
RIGHT column (576px):
- Amber AGENT PANEL as in v2.1 but with a "Based on" row of outlined evidence chips (finding, events, rule id) between the title and the draft, a draft box with "To ... From ..." line and the full draft text, buttons Approve and send (simulated), Edit, Reject, and the footer sentence.
- "Timing findings" (Inter Bold 20, amber): three rows, each with its shape (green circle, amber triangle, dashed square), a coloured word (On time, Overdue unverified, Cannot verify), one bold sentence and one dim line explaining why, then the closing line "This agent checks documented timing only. It does not judge coverage or medical necessity."
Behaviour: clicking a board marker scrolls to and highlights its row in the thread; hovering a thread row highlights its marker on the board.

# v2.1 READABILITY RULES (apply on top of v2, win on any conflict)
Figma frame: "Case screen v2.1 / readable board" (this is the version to build).
- Minimum text size 13px for chips and times, 14px for labels, 15px for table rows and drafts, 19px for the hero explanation.
- Sentence case Inter for every label and sentence ("Patient sends referral ID", "Overdue, unverified"). Uppercase JetBrains Mono ONLY for CLEARLOOP, NEXT ACTION, SIMULATED DATA, NOW and the AGENT PROPOSES strip.
- Event labels: time in dim mono 13 then the title in Inter Medium 14 on the same line, placed above the marker (right-aligned for late events) or below it when two events are close.
- One plain guide line directly above the board: "Read left to right. The amber line is the baton: it shows who had the case and who has it now."
- Hero explanation is one sentence of 19px dim text; the past-window box has a label in Inter semibold 14 and the number in JetBrains Mono Bold 88.
- Status table title "Status of each clock" (amber, Inter Bold 20), columns Clock, Limit, Due, Status, rows 52px, status shape 20px plus an Inter semibold 15 word coloured green, amber or dim grey.
- Lane label squares 14px, lane height 88px, event markers 16px with a 3px ring, baton path 3px.
- Agent panel title Inter ExtraBold 27; buttons are Inter Bold 15 in sentence case ("Approve and send (simulated)", "Edit", "Reject").
- Every colour pair must meet WCAG AA (dim text #9AA3A8 on #0D1012 passes; check the red on dark).

# Clearloop design spec v2 (SUPERSEDES everything below)

Direction: "timeline board". It must look like an airport or railway departures board and a control-room timeline, NOT like a typical AI app. No cream paper, no serif, no soft rounded cards, no pill badges, no emoji.
Figma: https://www.figma.com/design/KGqYuMZRJpbpozCjnYyEIv, frame "Case screen v2 / timeline board" (1440 wide). The older frames below it in this file are the rejected v1.

## Look
- Background #0D1012, lanes #13171A / #101417, hairlines #2A3136, text #F2F0EA, dim text #8A9399.
- ONE signal colour: amber #FFB000 (next action, NOW, baton path, agent panel). Red #FF4B3E only for time past due. Green #3DDC97 only for "on time". Party colours appear only as 14px squares beside lane names (patient #E8735A, clinic #3DDC97, insurer #5AA9FF, regulator #B58AE0).
- Corners are square (radius 0). Borders are 1px lines. No shadows, no gradients.
- Fonts: JetBrains Mono for all labels, times, numbers and buttons (uppercase, wide letter spacing 6 to 14 percent, sizes 10 to 13). Inter for the hero headline (ExtraBold 64, tight tracking, uppercase) and for body text. Load both with next/font/google.

## Layout (top to bottom)
1. Top bar: CLEARLOOP (amber mono), case line in dim mono, a SIMULATED DATA outlined box and a solid light box with the simulated clock "MON 6 APR 16:00:00" ticking.
2. Hero: label NEXT ACTION (amber mono), headline in two lines "WAITING ON" (dim) and "NORTHGATE HEALTH" (white), one explanation sentence in 18px dim text built from the finding reasons. Right: a bordered box "PAST WINDOW" with a huge red mono offset "+0:20" (84px) and the line "WINDOW 6 H FROM 09:40 / DUE 15:40". When nothing is overdue the box shows time remaining in white instead.
3. THE BOARD (the main feature, full width): hour ruler 09:00 to 17:00, four lanes (PATIENT, CLINIC, INSURER, REGULATOR). Events are 14px hollow circles on their lane with a mono label above (time + short title). An amber 2.5px orthogonal BATON PATH connects events in order, stepping between lanes; it ends at NOW with a ringed amber dot and the word WAITING. The insurer lane shows the legal window as a blue bar (6 H WINDOW) and the overdue stretch in red, with a red tick labelled DUE 15:40. A vertical amber NOW line with an amber NOW tag crosses all lanes; everything right of NOW is dimmed. The regulator lane says NO ACTION REQUIRED when idle. Under the board: FAST FORWARD buttons (+1 H, +6 H, +24 H, +7 D) as outlined mono boxes and REPLAY DEMO at the right. Advancing time must animate: NOW line slides, the red stretch grows, the baton path extends (400ms, off under reduced motion).
4. Bottom left, STATUS BOARD: a departures-style table with columns CLOCK, LIMIT, DUE, STATE. State uses shape plus words, never colour alone: green filled circle ON TIME, amber triangle OVERDUE UNVERIFIED, dashed square CANNOT VERIFY, plain square NOT YET DUE. Row for "info request pauses clock?" always shows UNKNOWN and CANNOT VERIFY.
5. Bottom right, AGENT PANEL: solid amber block with black text: AGENT PROPOSES / WAITING FOR YOU, the proposal title in Inter ExtraBold 24, a black box with TO: line and the draft text, then buttons: solid black APPROVE AND SEND (SIMULATED) with amber text, outlined EDIT, text REJECT. Footer line under the block: "Nothing leaves until you approve. The agent cannot change the rules."
- Requirement-table proposals use the same amber panel with the label PROPOSAL FOR HUMAN REVIEW and no send button.

## Other screens
- Regulator view: same dark board style. A big headline such as "10 OF 25 CASES ARE PAST A WINDOW. NONE IS A CONFIRMED BREACH.", four equal bordered count tiles (shape + label + giant mono number), then a departures-style table of cases (CASE, SERVICE, INSURER, STATE with shape, OWNER with square, PAST DUE) and a text bar chart of open delays per party. Shows timing only, never drafts or patient detail.
- Mobile (390): top bar, headline at 36px, the PAST WINDOW number, a compact vertical version of the board (hours down the side, four thin lanes as columns, baton path and NOW line horizontal), then the amber agent panel with a full-width approve button.

## Accessibility
Contrast AA or better (check amber on black and black on amber). Keyboard operable, visible focus ring 2px amber. aria-live polite when the baton moves or an action is proposed. prefers-reduced-motion respected.

---------- v1 (REJECTED, kept only for reference) ----------
# Clearloop design spec (from Figma)

Figma file: https://www.figma.com/design/KGqYuMZRJpbpozCjnYyEIv  (file "Clearloop UI", page 1)
Frames, left to right on the canvas:
1. "Case screen / escalation moment"  1440 wide, the main screen at the +7h moment of the hero case
2. "Regulator view"  1440 wide
3. "Case screen / mobile 390"  390 wide

If the PNG exports exist in docs/design/ (case-screen-1440.png, regulator-1440.png, case-screen-390.png), open them and match them closely. If they do not exist, build from this document.

## Fonts (load with next/font/google)
- Display and numerals: Fraunces, weight 600 (SemiBold). Used for the wordmark, the hero sentence, big numbers, card titles.
- UI text: DM Sans, weights 400, 500, 600, 700.
- Tabular numerals for all times and counts (font-variant-numeric: tabular-nums).

## Colour tokens
paper #F6F1E8 (page background) | card #FFFDF9 | line #E4DCCB | ink #1B2427 | muted #5C666A | soft #EDE6D8
Parties (same visual weight, never the only signal): patient #C2573F | clinic #2E7D5B | insurer #2F6FA8 | regulator #7A4E8C
Outcomes: on time green #2E7D5B on #E3F2EA | overdue unverified amber #B7791F on #FFF3D6 | cannot verify grey #5C666A on #EFEDE8 | late verified red #B3261E on #FDECEA
Radii: cards 20px, inner panels 12px, pills 999px. Card border 1px line. Agent card border 2px ink.
Spacing: 8px grid. Page padding 40px on desktop, 16px on mobile. Card padding 24 to 32px. Gaps between cards 24px.

## Outcome badges (icon + words, never colour alone)
- On time: solid green circle with a white check
- Overdue (unverified): amber circle with diagonal hatching, label "Overdue, unverified"
- Cannot verify: grey dashed circle with a question mark
- Late (verified): solid red circle with an exclamation mark (only when a rule is verified)
Provide a one-line legend above the timeline.

## Case screen layout (desktop)
1. Header row: wordmark "Clearloop" (Fraunces 28), thin divider, "DX-1042 · MRI · Palm Clinic → Northgate Health" in muted text. Chips: SIMULATED DATA (ink fill, white text), "Model: on" (green dot), "Replay demo". Right: role switcher as a pill group of four persona chips (coloured dot + name), selected chip filled ink.
2. Hero card (full width): left = the BATON TRACK, right = the CLOCK.
   - Baton track: four monogram circles (P, C, I, R, Fraunces letter, 60px) connected by a 3px line, each with its name (16px semibold) and a one-line status under it. The party that owns the next action has a "Next action" ink pill with a small down caret above it, a 3px outside ring in its colour and a soft shadow in its colour. When the owner changes, the pill and ring slide to the new party (400ms ease-out). Reduced motion: no slide, instant move.
   - Under the track: the hero sentence in Fraunces 40, for example "Waiting on Northgate Health." and one plain explanation line in 18px muted text built from the finding reasons. Never invent facts.
   - Clock: a 220px ring. Full amber ring = the window used, a short red arc at the top = time past due, centre shows the simulated time in Fraunces 48, the date, and "+20 min past due". Under it a segmented control +1h +6h +24h +7d and a small line "Window: 6 h from 09:40, due 15:40". The ring sweeps smoothly when time advances.
3. Body, two columns:
   - Left card "What happened": a vertical thread. Each event has the time, a node coloured by actor (clinic, patient, insurer, agent ink), a bold title, a muted line, and optionally an evidence chip (quote or reference) or an outcome badge. A missing time shows a dashed amber node. Events animate in (fade and 8px rise). A collapsed audit log panel sits at the bottom with the three newest rows and a "Show all" link.
   - Right column, 540px: (a) AGENT CARD with 2px ink border: small ink "C" mark, "Clearloop agent", an amber "Waiting for you" chip; title in Fraunces 24 ("Ask Northgate Health to confirm the status of this request"); "BASED ON" evidence chips (finding, events, rule id); the draft in a tinted box with To/From line and body (editable); buttons Approve and send (simulated) in ink, Edit outlined, Reject as text; footer "Nothing leaves until you approve. The agent cannot change the rules." After approval the card collapses into the audit log with a tick. (b) TIMING FINDINGS card with one badge per finding, a bold line and a muted line, and the footer "This agent checks documented timing only. It does not judge coverage or medical necessity."
4. Requirement-table proposals use the same card with the label "Proposal for human review. The agent cannot change the rules." and no Send button.

## Regulator view
Same header. Hero sentence in Fraunces 36 built from the counts, for example "10 of 25 cases are past a window. None is a confirmed breach." Plain line under it about unverified rules. Four equal tiles (badge, big Fraunces number, caption): on time, overdue unverified, cannot verify, late verified. Below: a table card (Case, Service, Insurer, Worst outcome badge, Owner with a coloured dot, Past due; filter chips All, Overdue, Cannot verify, On time; rows open that case on the main screen) and a right card "Who owns the open delays" with horizontal stacked bars (overdue amber, cannot verify grey), per party, with the legend and the line "The regulator view shows timing only. It never shows drafts or patient detail." Past due shows "not yet due" instead of a negative number.

## Mobile (390)
Single column: compact header (wordmark + SIMULATED DATA), role switcher as one pill row, hero card with a compact baton row (monograms with the insurer one larger and ringed), a "Insurer: next action" pill, hero sentence in Fraunces 30, one explanation line, then the time chip and the outcome badge. The agent card comes directly after the hero (full-width Approve button, Edit and Reject below). Then a short timeline (4 latest events) with "Show full timeline and audit log". Do not clip the outside ring (overflow visible).

## Motion and accessibility
- Baton slide 400ms, ring sweep 600ms, event fade-in 250ms. All off under prefers-reduced-motion.
- aria-live polite announcements when the baton moves or an action is proposed.
- Focus rings 2px ink with 2px offset. Contrast AA or better. Keyboard operable everywhere. No emoji, no gradients on text, no glass effects.

# RESPONSIVE AND READABILITY RULES (mandatory, win over everything above on conflict)
Breakpoints to design and test: 360, 390, 768, 1024, 1280, 1440, 1920 px wide. No horizontal page scroll at any width. Browser zoom 200 percent must stay usable.
- Text: body and drafts never below 15px, labels never below 14px, chips and times never below 13px on any screen. Use clamp() so the hero headline scales (about 36px on 390, 48px on 768, 64px at 1280 and up). Line length for sentences 45 to 75 characters. Line height at least 1.4 for body text.
- Touch: every button, chip and marker is at least 44 by 44px on touch screens, with 8px spacing between targets.
- Wide screens (1920): keep the layout inside a 1440px centred column, background fills the rest.
- 1024 to 1439: the lower detail layer stays two columns; the right column narrows to 460px and the draft box scrolls inside itself if needed.
- 768 to 1023: one column. Order: top bar, hero, guide line, board (full width), agent panel, timing findings, what happened, audit log.
- Under 768 (phones): the board turns VERTICAL. Time runs top to bottom, the four parties become four narrow columns with their colour square and short name (P, C, I, R plus the full name in an aria-label and a legend), the amber baton path runs down, the NOW line is horizontal. Event labels sit in a list under each marker group instead of beside it. The agent panel comes immediately after the hero on phones (the decision comes first), then the board, then findings, thread and audit log. Approve is a full-width 52px button. The fast-forward buttons become a horizontally scrollable row of 44px buttons, or a sticky bar at the bottom.
- The role switcher becomes a compact select or a segmented control that fits at 360px.
- Tables (status table, regulator cases) become stacked cards with label and value pairs under 768px. Never let a table scroll sideways on a phone.
- Contrast: all text and meaningful shapes at least 4.5 to 1 (large text 3 to 1). Check amber on #0D1012, #0D1012 on amber, red on #0D1012 and dim #9AA3A8 on #13171A and fix anything below.
- Colour is never the only signal: every state has a shape and a word.
- Motion off under prefers-reduced-motion. Focus ring 2px amber with 2px offset everywhere. Full keyboard use and sensible aria labels, with aria-live polite when the baton moves.
- Verify with real screenshots at 360, 390, 768, 1024, 1440 and 1920 for the case screen AND the regulator view, save them in docs/screenshots, look at each one, and fix overlaps, clipping and tiny text before committing. State any width you could not check.
