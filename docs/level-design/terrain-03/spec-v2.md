# Terrain 03 · Diagnostic specification v2

## Status

**Diagnostic only. K remains rejected for release.** The exploratory candidate passed the fixed-cutoff gain on discovery but exceeded the predeclared water limit against v9. Independent testing can establish whether that tradeoff repeats. It cannot retrospectively qualify K or change any signed threshold. No publication is authorized.

## Exact offline geometry

Use generation 11 in the isolated diagnostic implementation. Compute the original width index `k = (seed * 137 + Math.floor(seed / 6)) % 7` and original width `610 + 30*k`. Substitute `[610,640,670,560,560,560,790][k]` for the second creek only. Keep its near lip fixed. Recompute the far lip, creek center, dependent log and bluff, bed callback and all support bearings through the existing terrain formulas. Preserve first creek, bank height, bed depth, mill, spawn, natural finish and all random draws.

Use the v10 upper offsets `[24,104,124]` with the existing phase `(Math.floor(round / 6) + round) % 3`. The first 608-unit landing stays at mill + 218. At 124, the upper 180-unit half-bearing ends at +304, the first landing's exact edge. Test inclusive containment without rounding or widening. The higher 368-unit viaducts retain four units of margin. Rebuild ledges and flag with the offset. Preserve all other rules, physics, choices and inputs.

At changed widths 560 the 580-unit post spacing leaves 20 units of horizontal slack for two bank posts. This is a geometric precondition. The stock placement search, collision, target window and vertical clearance can still prevent a ride. Check actual post contact, clearance, eastward travel, swimmers and both crossings. At unchanged width 790 a direct two-bank span is impossible. Do not create a post, force a tactic or grant credit.

Keep production at live 7. The diagnostic version must use an isolated checkout and explicit version dispatch. If implementing the version path for testing, reject unshipped v8, v9 and v10 in public builds and retain v4–6 and v7 decoding. Verify multi-digit parsing, scene rebuild and same-seed geometry. No diagnostic version is eligible for public emission. Use the same stock six on the test-only empty hash, no maker, preplaced props or objectives, both timers off and ordinary in-race creation.

## Diagnostic comparison

After renewed independent design, programming and art signoff on v2, compare actual diagnostic v11 with live 7c6144c, original b2eb26d, rejected v9 b2184a26 and held v10 d2a9048b on the registered discovery rooms and six untouched balanced blocks of seven new rooms. Exclude all historical rooms and diagnostics. Keep all six starts and turns together. The comparison is diagnostic even if every result looks favorable.

Apply the already registered fixed live first-finish +120 cutoff to both sides. Require two different verified upper-pier finishers, one per side, with actual grip, clearance and landed support. Report own-winner cutoff separately. Count missing or censored rounds as zero in scheduled denominators, retain prefixes at 14,400 and extend unresolved cases to 57,600 without inventing finishes. Report joint turns and all six paths. Count gains and losses at each cutoff, and how many own-cutoff gains survive the fixed cutoff. Follow the actual approach and timing, including stalled third racers.

Use canonical `terrain03-paired.mjs` whole-room bootstrap, sorted room IDs and modulo-seven strata, 2,500 draws, LCG seed 0x743abc21, sorted indices 62 and 2437. Retain +5 percentage points and a positive lower interval endpoint for fixed cutoff, positive own cutoff and discovery corroboration. Report all intervals and both cutoffs. Compare water separately against live and v9 on each pair's jointly completed turns. Growth above +3 points in long unsupported crossing rate overall or above +5 on any turn fails the guard. Long means more than 36 wet ticks without qualifying support. Keep original pace, delay, access and stall safeguards, including median first/last ≤ +5%, mean paired delay ≤60 ticks overall and below 30 WPM, and inspection of ≥360-tick delays.

The exploratory rejection stands even if the diagnostic panel passes. No threshold, comparator or geometry may be changed after opening the panel. Any subsequent candidate requires a new prospective decision, independent review and fresh evidence under an explicitly registered protocol. No release or stopping claim follows from this diagnostic alone.

## Physical and visual verification

Enumerate all six profiles, seven widths and three upper alignments. Verify the actual generated widths, bank/bed bearings, upper support, collision and flag contact against the probe. Inspect k6 at full width and all other groups. Preserve equal starts and ordinary water passage. Compare actual motion and support with visible geometry in adjacent desktop and narrow-phone frames at both crossings, the bank, first landing, upper grips and finish. Inspect all six racers and delayed arrivals. Reject false edges, obstructed swimmers and unsupported contact. Retain the existing online shared-zip verification unchanged for any later authorized release. The prior v10 failure cause remains unproven.


## Review resolutions and implementation controls

The [design](reviews/designer-v1.md), [programming](reviews/programmer-v1.md) and [art](reviews/artist-v1.md) reviews approved only isolated diagnostic testing. They identify selection bias, conditional placement, moved solids, eligibility and visual contact as separate concerns. Obtain renewed signoff on this revision before implementation.

The original width group is a shared terrain property. Preserve the index calculation before substituting the new width. Pass the selected width through the existing creek, section center, log/bluff positions and `field` bed callback. Verify every generated bearing against the actual bank or bed, including boundary-straddling foundations. The new 560 widths move dependent solids. Compare those combined effects, and stratify by original width and the stock 760 eligibility boundary. Do not attribute an outcome solely to the cable.

At width 560 the opposite-bank post-center interval is [far − 290, near + 290], 20 units wide. The stock target may miss this interval. Check the horizontal 64 and vertical 32 search limits, both same-layer post heights, obstacle clearance and actual selected placement. Record real contact and first-to-last eastward displacement inside the channel. A successful placement or credit alone does not prove a crossing. At unchanged widths 610, 640, 670 and 790, two bare-bank posts cannot span the channel. Trace ordinary swimmers, ground routes and both crossings, especially index 6. Preserve all six choices and equal access.

Generation 11 is confined to the isolated diagnostic checkout. Use an explicit test-only version path to reproduce the probe's geometry and prevent public emission or acceptance. Check full multi-digit decoding, same-seed generation changes and legacy v4–6/v7 behavior. Reject unshipped v8/v9/v10/v11 in public builds. Retain the 608 first landing, 368 higher decks, actual 124 bearing equality, flag alignment and viaduct face treatment. Test an intentionally out-of-bounds bearing in an isolated geometry diagnostic. Never round or enlarge a surface to make it pass.

Before collecting outcomes compare emitted v11 geometry with the probe at every profile, width and phase. Capture adjacent native desktop and phone frames with actual body feet, lips, water, bed, log, bluff, posts, grips, occlusion and flag contact. Mark obscured or absent contacts unverified. Follow all six paths and inspect first/last times, stalled or slow arrivals and both cutoff outcomes. A drawn route or a close pair cannot excuse a blocked third racer.

Use the original live first-finish cutoff for the primary across every comparison. Report moving cutoffs separately. Match water and pace on each comparator's jointly completed turns, retaining missing turns and stalled starts in the report. The v9 benchmark has 244 jointly complete discovery turns, while live has 252. Never use the live denominator for v9. Report per-turn water rates, actual wet time and eligibility groups. Compare the maximum supported gains and harms across original, live, v9 and v10. The observed K selection used discovery data and is not independent confirmation.

No result of this diagnostic overrides K's discovery rejection. A repeat water failure supports the observed tradeoff. A favorable panel informs a new prospective decision and review, with independent evidence for any new candidate. It grants no release authority and does not count as a completed failed implementation for the stopping rule.
