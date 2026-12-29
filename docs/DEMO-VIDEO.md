# Three-minute demo video

Synthetic data only. Record the live app. Use Play the whole story.

Window: 1440 by 900. Hide the browser toolbar. No personal data on screen.

Take screenshots and recordings from a production build: `npm run build`, then `npm start`. Do not record `npm run dev`. The development server can show a Next.js badge, and that badge is not part of the demo.

## Shot list

### 0:00 to 0:20. Open on the problem

Screen: case screen after Demo reset. Clock reads 09:00. SIMULATED DATA is visible.

Say: This is Clearloop. It follows one fictional MRI case. The clinic, the insurer, the patient and the regulator each hold a piece of the file.

Click: Demo reset.

### 0:20 to 0:40. Start the story

Screen: 09:00 board with the physician order.

Say: I will play the whole story. The agent will draft each step. A person still has to approve a send. For this recording the script approves the early drafts and stops at the escalation.

Click: Play the whole story.

### 0:40 to 1:20. Watch the morning file

Screen: referral request, card request, file complete, submit. The clock stays on the morning until the later jump.

Say: First the file is incomplete. The agent asks the clinic for the referral and the patient for the card. When the file is complete, the clinic can submit.

Click: none. Let the play run.

### 1:20 to 1:50. The insurer ask

Screen: clock at 15:00. Board shows 09:40 submit, 14:40 insurer ask. Draft asks the clinic for the clinical summary.

Say: The insurer asks for a clinical summary. The reader quotes that sentence. The agent asks the clinic. It does not call the insurer late.

Click: none. Let the play run.

### 1:50 to 2:20. The overdue window

Screen: clock at 16:00. Due 15:40. Past window +0:20. Finding says overdue unverified.

Say: At 16:00 the response window has passed. The rule is not yet verified against the directive, so the screen says overdue unverified. It does not call this a confirmed breach.

Click: none. Play stops here.

### 2:20 to 2:45. The unsent escalation

Screen: agent panel. Title: Ask Northgate Health to confirm the status of DX-1042. Approve is visible.

Say: The agent drafts a status ask. Nothing leaves until someone approves. I will leave this draft unsent.

Click: do not click Approve.

### 2:45 to 3:00. Regulator view

Screen: /app/regulator table of 25 fictional cases.

Say: The regulator view lists the same clocks across 25 synthetic cases. Unknown stays unknown. That is the demo.

Click: Regulator.

## Recording checklist

- Resolution 1920 by 1080 or 1440 by 900.
- Build with `npm run build`, then serve with `npm start`. Record that production server.
- Hide the browser toolbar and any bookmark bar.
- Set the window to 1440 by 900 if the board labels need to stay readable.
- Confirm the SIMULATED DATA badge is in frame.
- Confirm no personal email, file path, or real name is on screen.
- Leave the language model off. The header should say Language model: off (mock).
- Start from Demo reset so the clock is 09:00.
- Use Play the whole story. Do not approve the final escalation.
- Keep the take close to 3 minutes.
- Watch the file once before sharing it.
