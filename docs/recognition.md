# GTFM_Party recognition repair · Issue #3

## Draft 1

A maker places a shared object. Six racers decide independently whether to ride, collect, avoid or stand on it. A misread silhouette wastes a turn. Improve that decision without touching simulation, camera, claims, score, timing or focus labels.

Use the existing qa:items captures, calibrated recognition warnings, ticket IDs and exact-art reviewer. Keep every raw warning. The previous release has 112 warnings. The model is a diagnostic with limited recall.

- npm run qa:recognition runs a fresh sweep and writes a local JSON queue plus contact sheets showing idle label-free, later, shown and rival images, role and credit peers. Include all warnings, separating existing exceptions. Support exact --input for one phrase. Record source leads, revision, model and hashes.
- npm run qa:recognition -- --input WORD --worker PATH passes the packet to a trusted local Node editor. Also support --codex for the installed unattended project editor. Only change the relevant original vector drawings. Require a specific semantic silhouette, contrast, animation and state readability at race scale. Never dismiss a warning by text, a hash change, a badge, another color or an easier threshold. No automated new exceptions.
- Rerun fresh twice with a bounded process after an edit. Require the selected raw warning to disappear with changed art, stable label-free images across runs, no new warnings, duplicate art, clipped or lost motion, unchanged simulation, catalog, identities and logic. Report regressions, still-open work and verified corrections separately. This is scoped evidence. Only the full resolver can confirm its ledger.
- Keep before and after artifacts offline. Do not publish automatically. Nonzero on worker, evidence, or selected repair failure. Test adversarial fixtures plus a real warning, then verify release checks, Pages revision and full online match.

## Panel round 1

| Reviewer | Strength | Weakness | Opportunity | Threat | Decision |
|---|---|---|---|---|---|
| Game design | Keeps rules and raw findings | Fixed fixtures miss the target | Blindly predict use before revealing intent | A prop can imply false availability | Revise |
| Programming | Repeatable, bounded checks | Normalized evidence misses play size | Parameterize race captures | Threshold drift, missing swaps, stale exceptions | Revise |
| Game art | Label-free rival comparison | Gray-background metrics miss terrain | Use the race painter | Outline or motion can hide a contact cue | Revise |

## Draft 2 · revised contract

This supersedes draft 1. One unattended call handles one exact catalog input at a time. No human gate. Separate the following outcomes.

1. **Inventory.** With no editor, run fresh qa:items. Export every raw warning, ticket ID, fingerprint, source, role, credit key, logic and simulation, swap label and margin, reviewed status, and matching idle, later, shown and identity PNGs for target, swap rival and a differing-role family peer when available. Exact --input narrows investigation. No mutation of review records. An inventory success says nothing about repair.
2. **Candidate.** In a dedicated clean checkout run with --input and --worker trusted.mjs or --codex. Pass the editor the packet. Bound invocation time, run it once, allow edits only to tracked drawing files under illustrations or draw.ts. Keep HEAD, evaluator, evidence, model and scope intact. Reject other diffs. These are trusted local processes, not a security sandbox. Keep changes for inspection on failure. Use unique run folders, begin pending and fail closed on malformed evidence or interruption.
3. **Test.** Keep complete before and two new --fresh reports plus hashed captures. Verify counts, controls, complete contracts, six seats, model identity, catalog identities, focus art, simulations and combinations. Compare by stable input and ticket, excluding volatile timestamps, caches and baseline change notices. Require identical consequential evidence across retests. Freeze original threshold AND original swap label. Target must retain its swap, improve margin and clear both thresholds twice with genuinely changed idle artwork. Reject lost swaps, new failures, new cross-credit duplicates, clipping, lost motion, invalidated prior reviews, or changes to other catalog renderings. Report any recalibration-only alerts for unchanged art separately, retaining them in raw output. Do not reject those just for shifting percentile. Fail if an unchanged case worsens under the frozen test.
4. **Race evidence.** Resolve the selected shared creation, stage it with production terrain and six racers using the same renderer as qa:items. Show approach and crowded contact from six local centers at world scale with identification off, before and after, same poses and clock. Include matching contact geometry and credit facts outside blind images. Show relevant interaction state through a scripted simulation where applicable. Require positive evidence for claimed activation, occupancy or pickup, otherwise keep open. Record unsupported or library-only targets explicitly. These fixtures measure visibility, never replace the published match.
5. **Adversarial visual check.** Use an independent unattended visual process, separate from the editor. First give it only neutral, unlabeled after frames with no expected answer. Save its predicted object class, action, contact and availability including uncertainty. Then give it the locked prediction, before/after, role, simulation evidence and rivals. Require correct play decision and a specific improved shape cue, legible contrast against terrain, preserved animation, contact, state and ownership cues, no misleading affordances or cosmetic tricks. Block uncertain or contradictory results. Bind responses to the exact packet and image hashes. Use --judge trusted.mjs or independent read-only Codex sessions. A trusted judge receives a JSON request path and response path per phase. This is agent judgment, never a human recognition claim.
6. **Evidence.** Return zero for verified scoped correction only in repair mode. Nonzero for unresolved, incomplete or invalid work. Archive machine-readable results and local contact sheets. Keep other warnings visible and leave full ledger confirmation to qa:resolve. Test stale or malformed evidence, changed rivals, missing swap, calibration drift, new collisions, out-of-scope edits, failed and uncertain reviewers and a real end-to-end correction. Release gated by project checks, verified Pages revision and online match.

## Panel round 2

| Reviewer | Strength | Weakness | Opportunity | Threat | Decision |
|---|---|---|---|---|---|
| Game design | Six local contact views | Scripted speed | Compare real decisions with predictions | False availability | Approve |
| Programming | Frozen comparisons and blind review | Drawing allowlist misses recognitionArt.ts | Freeze and test shared designs | Spelling-specific workaround | Revise |
| Game art | Blind test at play size | Finite crowd poses | Inspect a real correction | Hindsight bias | Approve |

## Draft 3 · final amendment to draft 2

Permit drawing-only edits to recognitionArt.ts as well. Preserve its design dictionary, alias lookup and the full QA spelling inventory. Freeze the original target group before invoking the worker. Include all spellings mapped to the same explicit design there (including hyphen normalization), and catalog variants of the same noun with the same credit key and original idle rendering. Do not infer aliases from shared pixels alone. Never change the rival. Reject changes outside that set. Compare every affected alias for the same safety regressions and require independent review of each distinct affected rendering and role. One representative per identical rendering, role and mechanic suffices. Existing shared silhouettes may remain shared. Reject newly introduced collisions. Include a shared-silhouette test with a visually identical outsider, and a changed-mapping rejection. Other draft 2 conditions stand.

## Panel round 3

| Reviewer | Strength | Weakness | Opportunity | Threat | Decision |
|---|---|---|---|---|---|
| Game design | Consistency across aliases and seats | Scripted motion | Check distinct mechanics | Unrelated changes | Approve |
| Programming | Frozen membership | Finite poses | Test shared group and real repair | Identical outsider | Approve |
| Game art | Preserved shared designs | Finite crowd arrangements | Inspect shared silhouettes | Same art, different actions | Approve |

All three independent agent reviewers concluded further specification rounds would offer no meaningful improvement before implementation.
