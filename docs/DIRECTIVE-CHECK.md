# Directive check (27 December 2026)

Question: can any rule in src/domain/rules.json be set to verified: true?
Answer: no. The primary text of Dubai Health Insurance Claims Management Policy Directive PD-05-2025 could not be found online. One adviser's note says the directive no longer appeared on the regulator's page and a PDF link failed on 17 December 2026. Only secondary sources were read. A rule stays verified: false until a person reads the directive text itself.

## What the secondary sources say

Sources: S1 Al Tamimi and Company article (31 Oct 2025, a law firm summary), S2 FluxForce blog table, S3 UAE Expert Hub, S4 UAE Ahead guides, S5 Your Health Magazine, S6 an older DHIC rules document (Scribd copy, pre-2025, not the new directive).

| Rule | Value | Sources that state it | Independent sources | Notes |
| --- | --- | --- | --- | --- |
| Pre-authorisation submission | 1 hour from the physician order | S1, S5 | 2 | Trigger stated as the physician order |
| Insurer response, elective outpatient | 6 hours | S1, S2, S3, S4 | 4 | Trigger (receipt) is not stated in any source |
| Insurer response, elective inpatient | 24 hours | S1, S2, S3, S4 | 4 | Same |
| Insurer response, emergency | immediate, written confirmation within 24 hours | S1, S3, S4 | 3 | |
| Payment, initial claim | 45 calendar days from submission | S1, S2, S3, S4 | 4 | |
| Payment, resubmission | 30 calendar days | S1, S2, S4 | 3 | |
| Resubmission window | 21 days from remittance advice, at most twice | S2 (and S6 as older rule) | 1 current | Only one current source |
| Number of resubmissions | two | S1, S2 | 2 | |
| Delay fee | 0.03 percent of net claimed amount per day | S2, S3 (S1 for late submission) | 3 | |
| Fines | AED 10,000 to 50,000 per incident | S1 | 1 | Tier thresholds not stated |
| Whole cycle | 141 days | S1 | 1 | Trigger not stated |
| Does an information request pause the insurer clock | not stated anywhere | none | 0 | Stays unknown. The agent keeps saying cannot verify |

## Decision for the product

- Keep every rule at verified: false. Do not claim any rule was checked against the directive.
- Add an evidence level to each rule (see prompts/RUN-ALL-9.md): primary_verified, corroborated (two or more independent sources agree), single_source, unknown. Show it on screen with the list of sources so a judge can see the rigour.
- The information-request pause stays unknown. It is the honest centre of the demo.
- To close the gap: get the PDF from a clinic, an insurer or DHIC. The outreach message in docs/OUTREACH.md asks for it. Then a person reads each clause and sets primary_verified.

## Safe wording for the pitch

"The timing limits come from the Dubai directive as summarised by several independent sources. We have not yet checked them against the directive text, so Clearloop says overdue, unverified and never calls a breach. The one thing nobody states, whether an information request pauses the insurer's clock, the agent reports as unknown."
