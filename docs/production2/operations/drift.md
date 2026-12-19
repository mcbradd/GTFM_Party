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

## .2 · Joint tabletop record

Release traced the fixtures in commit `c2da59ac372ebad89d9362adc8a59d6cad0d4035`. Executive (/root) returned the rulings below in the dispatch conversation on 19 December. Cases are separate counterfactual attempts, never observations of real ballots. Each shortcut is a deliberately wrong paper decision.

| Attempt | Release observation | Executive ruling |
| --- | --- | --- |
| W3 | Wave two exit A → wave three entry B. Keeping six seals because only Classic changed combines different candidates. | Stop before head seven. Quarantine the whole attempt and replace the panel. |
| VISIT | Head eight, visit two entered A. At exit the session still reads A but a fresh fetch returns B. A warm check alone would accept. | Stop at that exit. Retain both traces and the uncertain interval. Invalidate the first visit, all other visits and seals for counting. |
| LAST | Wave four exit A → Z7 B. Every visit passed, so omitting the last lookup would count ten stale pairs. | Block aggregation. Replace all ten even after the last exit. |
| BUILD | Next entry compares S = S and R = R. The shortcut accepts. Time advances 40 minutes, attempt 1 → 2, artifact 400/H → 402/K and M → P. | Reject the shortcut. Replace the panel even on a same-SHA rebuild. |
| SAME | At the next boundary the bare republication claim lacks provenance. In the second arm every boundary, resource and intervening deployment ties back to A, 80/1, 400/H without interruption. | Hold the first arm. Log the additional receipt separately and continue only in the proven arm. Unresolvable continuity invalidates the comparison. |
| MIX | First resource comparison catches a B worker under A headers. A metadata check would accept. In the missing-fetch arm the comparison cannot be made. | Quarantine and investigate. Confirmed mixed delivery by the candidate fails final qualification. A missing check blocks acceptance pending complete uncontaminated evidence. Never splice visits. If continuity cannot be established, replace the comparison. |
| NO | The adverse price decision on A stands at the time of the decision. In the other arm a final gate has already failed. Later B cannot cure either. | Preserve dissent or failure and start a full new cycle in each arm. |
| CLEAN | All 49 logical checkpoints match A. A blanket refusal would reject this control. | Permit Z7 reconciliation only, subject to all independent gates and ten sealed affirmative pairs. Identity alone awards no verdict. |

The two roles agreed on all eight cases. Release records a stop against the last confirmed match and first inconsistent observation, preserving timestamps, both identities, any uncertain interval, raw evidence, failures, partial captures and dissent under the original attempt. Quarantine excludes every vote from reuse. No change to intake, reporting, secured leases or accepted Classic delivery is permitted to obtain a quiet interval. Hold only new Press publication at the announced candidate boundary.

### Recovery and exposure

* **Supersession.** Repeat Z1 impact on fresh main, accepted contributions and Q15. Reopen affected dependencies, then repeat Z2 independent evidence review, Z3 current-base green integration checks, Z4 exact public artifact verification and Z5 Q12 on the qualified successor. Q12 needs six ordinary public clients, a refused seventh, rejoin, 24 contests, finale, matching ledgers and rematch. Preserve failures. One diagnostic retry is for a documented transient outage only. Executive then commissions ten fresh isolated `Public-d-a` AH heads with unexposed companions. Seal cold impressions before inspection. Require both visits on the same candidate, separate AA and US$30 answers per head and fresh Z7 checks by Auditor and Cross before Executive decides.
* **Rejection or failed final qualification.** Preserve the regression and reopen research, both plans, at least three adversarial hearings, lock, test-first work, integration, publication, public qualification and a fresh blind panel. Price this cycle separately. A concurrent supersession does not weaken this response.
* **Allowances only.** The panel rehearsal has two Release active hours and one runner hour separate from CO-08. This paper exercise measured neither. Q18 alone books ten × at least three active hours in 3 + 3 + 3 + 1 waves, at least 12 elapsed hours with isolated controlled companions. A separate Partner SH uses slot three, leaving five two-head waves, 51 checkpoints and at least 15 elapsed hours plus Partner service. Serialize if isolation requires it.
* **Repeat booking.** One replacement Q12 and Q18 with controlled companions adds 34 active and four runner hours, including the 30 for Q18. Compromised Q16 adds 33 active and 30 runner hours, or 67 active and 34 runner combined. Add actual hosted waits, Partner service, affected dependencies, Q17 repeats and repairs separately without double charging. Price each further restart before another wave. The allowance gives no cap or guarantee of a stable release.

### Documentation publication remains open

These checks apply to the later documentation cut. No Edition acceptance follows from publishing the plans.

1. Refresh main and compare workflows and accepted content. Confirm the intended documentation diff, test ancestry and clean install. Require `npm test`, diff review, topic push and green required checks on the exact PR head and current base, including successful **Run npm test** in `test` under `Release PR <number> base <full SHA>`. Compare tested tree and merged parents. Recheck a changed base. Use the approved PR path.
2. Match the expected merged main SHA to `Release <full SHA>`, run ID, attempt and successful `test`, `deploy`, `verify` and `publish-report`. Verify merged documentation bytes at the pinned repository revision separately from the playable site. Download that run's single tested `github-pages` artifact, record its ID and digest, extract `artifact.tar` into clean `dist` and preview under `/GTFM_Party/`. A local rebuild cannot identify the deployed artifact.
3. Compare fresh [public metadata](https://mcbradd.github.io/GTFM_Party/build.json) SHA **and** time against that artifact before and after verification. Require successful hosted `npm run live` against the public URL and rendered Classic, including existing board and tactic paths. Compare every artifact file to the public bytes and [audit](../../../scripts/audit.ts) the matching `live-report` manifest. Check report predecessor, verified tree, non-force publication, deployed identity and actual accepted outcomes. Keep a later revision pending during lag. Reconcile a superseding run explicitly against the intended documentation and its own verified public artifact. Never infer delivery from repository visibility alone.
