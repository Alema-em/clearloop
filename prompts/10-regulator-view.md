Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the regulator aggregate view.

1. GET /api/regulator returns, for all 25 synthetic cases at the current simulated time, the findings summarised: counts per outcome, a table of cases with their worst outcome, owner party, rule id and age in hours, and recurring-delay counts grouped by party and by insurer.
2. app/regulator/page.tsx (also reachable from the Regulator role button): summary tiles (cases, late verified, overdue unverified, cannot verify, on time), a sortable and filterable table, and a bar list "which party owns the most open delays". Use real text labels, not colour alone. No chart library; use simple CSS bars.
3. Important honesty text on the page: "Counts use documented timing rules. Rules marked unverified are shown as overdue (unverified), not as violations. No real data."
4. Clicking a row opens that case in the main screen.
5. Tests for the aggregation function, including that unverified rules never produce a late_verified count.

Run typecheck, tests, build. Check widths. Commit. Update PROGRESS.md. Do not push.
Done when: the regulator table shows all 25 cases and changes when the simulated clock advances.
