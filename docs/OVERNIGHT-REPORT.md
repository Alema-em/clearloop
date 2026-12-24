# Overnight report

Synthetic data only. This file is updated as the overnight parts finish.

## Part 4. Quality audit

Checked in the browser at 1440 by 900 and at 390.

### Keyboard

- At 1440 the first approval was a full Tab walk from Demo reset. Focus was visible as a solid amber outline. Enter on Run agent step opened the referral draft. Enter on Approve and send sent that simulated request.
- The rest of the hero story was finished with the keyboard: card approval, submit approval, +6 h, summary approval, and +1 h. The clock stopped at 16:00 with the escalation still waiting for approval.
- After the first approval, later Approve and clock buttons were focused and then activated with Enter. The full Tab path to Approve is long because the board, clock buttons, and drawers come first.
- At 390, Tab moved to the View as select and the focus outline was visible. Only one Approve button is in the tab order.

### Board labels

- Each board marker is a button. The aria-label gives time, party, and title, for example `14:40, Insurer, Asked for clinical summary`.
- A cluster label lists each event with its time, party, and title.
- At 390 the event list under the board had no aria-label. Those buttons now use the same time, party, and title pattern.

### Live regions

- The clock stamp uses `aria-live="polite"`.
- The hero live region announces the baton change and the current proposal.
- Play the whole story announces `Playing the story`.

### Contrast

`npx tsx scripts/contrast-check.ts` checks the text and shape pairs.

The first run failed one pair: future marker labels at 45 percent opacity were 4.11:1 on the lane. The opacity is now 55 percent, which measures 5.49:1. Every listed pair now passes. Disabled text measures 5.59:1.

### Reduced motion

With `prefers-reduced-motion: reduce`, the NOW line and waiting dot transitions compute to `none`. Marker clicks scroll with `auto` instead of `smooth`.

### Fixes in this part

- Marker and phone event-list labels now include time, party, and title.
- Future marker labels are less faded so they meet contrast.
- Reduced motion no longer uses smooth scrolling.
