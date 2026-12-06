# Lumi's review checklist (run at each check-in)

1. git log --oneline: small steps, plain messages, no co-author lines (grep -i "co-authored" must find nothing).
2. npm test and npm run typecheck pass.
3. checkCase never returns late_verified while a rule has verified:false.
4. World.send rejects anything without approvedBy.
5. No model call can set a deadline or status; reader output validated; quote is a substring.
6. Drafts for unverified findings contain no accusation words.
7. No keys, .env files or real names/data committed.
8. Requirements table is never modified by the loop.
9. UI: SIMULATED DATA badge visible; nothing overflows at 390px.
10. PROGRESS.md matches what actually exists.
