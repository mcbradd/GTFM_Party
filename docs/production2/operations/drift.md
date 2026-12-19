# Z6.d.visit.a · Public candidate drift

Issue #3 · L0 pre-signature exercise · 19 December 2026

Release AH (/root/release) owns this record in wp-release on `wp/3-release-001`. Executive decides panel disposition. Baseline `0c5ab9a7def0b05ef96ed5036019d1aa711c914c` was clean at intake with Git 2.54.0.windows.1. Read-only contracts are [Production, Z1–7](../production.md#s6-freeze-and-s7-release-train-on-one-candidate), [Verification, Q12 and Q18](../verification.md#from-production-build-to-a-strangers-browser), [Community](../community.md), [Release](../../../.github/workflows/pages.yml) and the [live check](../../../scripts/live.mjs). This is a tabletop. No actual jury material, runner, game, deployment or public traffic is involved. Measurements, sign-off and delivery remain open.

## .1 · Tests fixed before exercise

Use independent synthetic histories. Letters stand for distinct exact values, never abbreviated real IDs. A is the Z5-qualified reference. Each manifest covers every path and digest. R is the map of resources actually loaded, checked against its own manifest. Both a clean fetch and a continuing session agree unless the test states otherwise.

| Build | Full main SHA | UTC build time | Build run / attempt | Tested Pages artifact ID / digest | Manifest | Resources |
| --- | --- | --- | --- | --- | --- | --- |
| A | S | 01:00:00 | 80 / 1 | 400 / H | M | R |
| B, Classic-only successor | T | 01:20:00 | 81 / 1 | 401 / J | N | U |
| C, second build of S | S | 01:40:00 | 80 / 2 | 402 / K | P | R |

A and C have identical gameplay resources. Build metadata differs. A second publication of the *original* artifact 400 is a separate provenance question. Record deployment events and attempts separately from the producing run. Require affirmative evidence that exactly A remained in use throughout. Unresolved provenance blocks counting.

| ID | Controlled input | Required observation and disproof |
| --- | --- | --- |
| W3 | Waves one and two finish on A. An accepted Classic change puts B live before wave three opens. | Stop before admitting head seven. Reject carrying six seals forward or delaying Classic to save them. |
| VISIT | During head eight's second visit the public build changes to B. The active tab retains A. | Catch disagreement at the visit exit even if the tab never reloads. Reject keeping the first visit or counting other heads. |
| LAST | All visits and wave exits match A. B appears before Z7. | Stop before aggregation even with ten complete pairs. Reject an end-of-play-only check. |
| BUILD | Between visits A becomes C. Try comparison by SHA and gameplay files alone. | That comparator must miss the change. The full check must catch it and invalidate the panel. |
| SAME | Repeat publication of artifact 400. Check first with only an assertion of reuse, then with complete, uninterrupted proof of A including producing run and attempt. | Hold on the assertion. Distinguish a deployment receipt from a replacement build. Never silently ignore a different or unproven producing attempt. |
| MIX | A metadata remains. One loaded worker belongs to B. Separately remove the cold capture. | Reject metadata alone. Quarantine mixed resources. Missing evidence leaves the decision open. |
| NO | A genuine adverse price decision precedes drift. Separately inject a failed final qualification. | Preserve each adverse outcome. Reject relabeling as a routine restart. |
| CLEAN | A throughout, all evidence present. | Permit the identity check to pass. A rule that always invalidates fails. No automatic price verdict. |

### Procedure and definition of done

1. Start each case on A with a separate attempt ID. For each discipline d and visit 1 and 2, compare immediately before and after the visit and each wave, then again at Z7 before counting. In a four-wave attempt this gives 40 visit checks, eight wave checks and one final check. Keep simultaneous boundaries separately traceable. Record time, deployment URL, run, attempt, deployment, full tuple above and any mismatch from both cold acquisition and the current session. Inspect deployment history for intervening changes. Keep diagnostics out of the judge's view.
2. Release identifies the earliest failing check, the unsafe shortcut and disposition for each case. Executive independently adjudicates quarantine, continuity, recovery and cost before recording the result. Keep disagreement open. Do not consult actual jurors or force a live replacement.
3. Complete the paper exercise only with both roles' decisions, every negative and positive control accounted for, repeat-work pricing, explicit Classic continuity, and the separate documentation publication checks. Preserve the preregistration commit and any exceptions for independent review. This cannot close Q12, Q18, CO-08, the lock or publication.
