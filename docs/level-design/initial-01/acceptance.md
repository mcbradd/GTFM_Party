# Initial 01 · Rotation passes the paired Demo gates

**Decision.** The three positions in `1d54414` met the [signed v2 criteria](spec-v2.md). The independent 42-room test found **150 versus 93 close two-pier finishes in 252 scheduled rounds**. The gain was 22.62 percentage points, with a paired 95% interval of +17.06 to +28.17. The stronger route competition costs time. Steering won a majority in every block, and the slowest typists still had no close finishes. Three inherited stalls remain. This decision covers stock Demo racing. Separate geometry, display and release checks still apply.

## Which races count

The collector used `control` in both builds with full shared races, no player edits, no forced tactics, no added props and both timers off. Original source was `b2eb26d`, candidate source tree `6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95`. Before opening fresh rooms the implementation matched all 126 [discovery rounds](acceptance-1d54414-discovery/report.json.gz) against the registered rotation on **every field**, including drafts, exact physical coordinates, credits, landings, finishes, scores and match totals. The only normalization removed generation and offset metadata and mapped the verified v7 prefix to v6. All 21 matches completed. Close splits rose from 60 to 87 and reached 73 using the earlier cutoff. [Width alone](findings.md) had yielded 70 and zero all-slower rounds. The implemented rotation had 43 all-slower rounds on discovery.

On fresh rooms the primary counts a round once when verified first post-launch chalk transfers on opposite piers lead to finishes no more than 120 ticks after first. The interval resamples paired whole rooms within seven residue classes 2,500 times. One tick is 1/120 second. Original and candidate respectively reached 245 and 247 of 252 scheduled rounds. One original censored round already had a qualifying pair. Three newly completed candidate rounds counted beyond the jointly completed set. Missing opportunities contribute no success. Observations ended without awarding scores or advancing censored rooms.

| Fresh measurement | Original | Rotation |
| --- | ---: | ---: |
| Complete matches | 38/42 | 39/42 |
| Completed matches with a first on each side, ties included | 14/38 | 39/39 |
| First shares left / right | 17 / 228 | 89 / 158 |
| Verified users left / right | 198 / 1,269 | 380 / 1,099 |
| Close splits in 241 jointly completed rounds | 92 | 147 |
| Close splits by original winner +120 in those rounds | 92 | 123 |
| Median first / last ticks on those rounds | 3,940 / 4,918 | 3,960 / 4,973 |
| Mean gap to second / last, ticks | 41.24 / 1,047.20 | 45.64 / 1,063.16 |
| Ties for first / close rounds with distinct water or tool sequences | 13 / 217 | 5 / 218 |

Jointly completed rounds gained 61 and lost six close splits. With the same original cutoff on both builds they gained 42 and lost 11, **+12.86 points**. Everyone finished later in 76 rounds. Ten new splits were both all-slower and outside the original cutoff. Overall, 833 matched starts ran later, 310 earlier and 303 unchanged. Average delay was 32.49 ticks. The evidence supports competitive alternatives with a modest pace cost. Absolute speed worsened for many racers.

The six lost splits illustrate three causes. In 48587 turns 4 and 6 and 45711 turn 2 faster winners tightened the window. The old cutoff still counted both piers. In 48974 and 36737 turn 4 the leaders converged on the left. In 46524 turn 5 the close left-line finisher slipped from 44 to 380 ticks behind first.

## Which tools and seats gained

Each cell below uses the actual first ascent and shows **starts / first shares / strict opponents beaten / close finishes**. It includes all observed winning rounds. Split first shares equally in ties. Strict beats omit the maker adjustment. Three additional +0 starts at the blocked inlet never launched.

| Upper displacement | Steering | Straight | Line |
| --- | ---: | ---: | ---: |
| 0 | 199 / 32.5 / 559 / 131 | 152 / 36.5 / 431 / 91 | 144 / 14 / 248 / 46 |
| +92 | 181 / 58 / 566 / 124 | 157 / 16 / 422 / 111 | 154 / 8 / 236 / 43 |
| +116 | 180 / 54.5 / 580 / 120 | 154 / 9 / 367 / 98 | 158 / 18.5 / 279 / 52 |

Steering took 145/247 first shares (58.70%), straight 61.5 (24.90%), lines 40.5 (16.40%). Steering held a majority in **all six blocks**, from 21/41 to 29.5/40, with strong concentration on shifted turns. Straight racers always used the right pier. Own and borrowed lines both supplied winners (14.5 and 26 shares).

The family guard follows **original entrants**, even for 16 changed launches. Close means within 120 of first in that build. The separate earlier-cutoff guard measures opposite-pier rounds. Applying that earlier time to individual entrants as a sensitivity check shows substantial losses. The following table keeps the two questions separate.

| Original family | Matched starts | Close before → after | Change | After at original time | Change at original time |
| --- | ---: | ---: | ---: | ---: | ---: |
| Steering | 536 | 365 → 365 | 0 pp | 324 | −7.65 pp |
| Straight | 452 | 300 → 297 | −0.66 pp | 232 | −15.04 pp |
| Line | 458 | 141 → 141 | 0 pp | 110 | −6.77 pp |

No original family lost more than five points against its actual race winner. All three exceeded that loss when measured against the old winner. Original step users lost 59 strict beats and bounce users lost 41. The 201 starts under 30 WPM in jointly completed races had 60 → 61 beats, zero close finishes on either build and 45.12 ticks added on average. All those entrants finished. No aggregate gain resolves this deficit.

| Offset | Matched rounds | Close before → after | At original cutoff | Strict beat changes by seat P1…P6 | Maker-only changes by seat P1…P6 |
| --- | ---: | ---: | ---: | --- | --- |
| 0 | 80 | 35 → 42 | 41 | −2, +2, −3, +2, 0, −1 | 0, −2, +1, +2, −2, 0 |
| +92 | 80 | 28 → 49 | 38 | +5, +2, −1, −10, +8, +3 | 0, +3, −6, −4, 0, +4 |
| +116 | 81 | 29 → 56 | 44 | −1, −4, −9, +9, +20, −6 | +6, +1, +4, −6, +4, −2 |

P3 lost beats on every alignment (13 overall). P5 gained 28 overall, concentrated on +116. P3 close finishes rose 154 → 157, P5 fell 154 → 150. Across makers, 137 → 134 close and 583 → 586 beats. A common placement did not deny any one seat access. All matched opening words and water-entry pairs stayed the same. The full sequence of water and ascent tools changed in 43 starts. All 64 rejected submissions had the same seat and phrase on paired observed rounds. There were no pending drafts or failed funded transfers.

## Large delays and persistent blocks

Every delay of at least 360 ticks involved a borrowed line. On discovery, 2065 turn 5 P6 (+361), 32572 turn 2 P3 (+385) and turn 3 P6 (+488) needed six chalk rises instead of five. In 9197 turn 6 P5 (+487), delayed chalk contact and an extra coffee draft pushed back launch. In 2065 turn 6 the safe log still ended at x 3048 and all six finished. In 13680 turn 3 P3 moved from fourth to second on the left even as every racer slowed. On turn 6 P3 finished on the left at tick 4327, exactly the new cutoff and beyond the old 4294. No place changed.

In fresh rooms 46524 turn 5 P2 (+376), 34840 turn 3 P6 (+489), 38790 turn 3 P2 (+364) and 38909 turn 4 P3 (+418) each used a personal steering tool after the borrowed line. Their first chalk takeoff moved from y −376 to y −1. All four had enough chalk to recover. Among 297 original borrowed-line entrants, 38 went from five to six uses (+283.79 ticks on average). The other 259 stayed at five (+19.44). That cohort still had 56 → 58 close finishes and 391 strict beats in both builds. The wider first landing also changes where ordinary pilots steer. Test second-deck reach after a shared line and steering tool in a future study, including unshifted turns.

The [extended observations](acceptance-1d54414-fresh/diagnostics.json.gz) reproduced all earlier samples. Affected racers stayed unresolved through 57,600 steps, with identical position, layer, credit and chalk count across the last 70 samples.

* In 47611 turn 4 P2 and 48012 turn 4 P3 reached the roof with two credits after rejected long zip lines in both builds. In 42812 turn 4 P2 had the same original problem. On rotation the racer built an anchor, earned brake credit at 4103, launched balloons at 4181 and finished at 5977. All later turns completed.
* In 48116 turn 5 P1, P4 and P5 stalled before crossing on both builds. A read-only replay matched all original candidate fields. P4’s plank was accepted on tick 306 as P6 moved just beyond the x 340 bank. Its left edge x 356.014 equals P6’s center plus the ordinary 14-unit exclusion. At x 342.035 the stranded bodies contacted both bank and plank. Their central foot rays missed, jump grace was zero and they kept pressing right. P6 still had nine ticks of grace at step 308 and jumped. A future starting-course test can vary the run-up and inlet clearance while preserving both objectives and placement rules.

## Reproduce and inspect

The [discovery seats](acceptance-1d54414-discovery/seats.json.gz) and [fresh seats](acceptance-1d54414-fresh/seats.json.gz) retain room fingerprints, attempts, use records and scores. The [fresh report](acceptance-1d54414-fresh/report.json.gz) stores scheduled results, jointly completed rounds under `matched`, original cohorts under `timely`, every placement, changed owners and delay details. Use `matched.priorCutoff` for the signed cutoff. The general comparison helper’s `effect.originalCutoff` also includes observed censored prefixes. Raw manifests and event traces remain alongside the [diagnostic runs](replay.md) in the same evidence root.

Use the collector in original checkout `2875963` and candidate checkout `879a128`, both with dependencies installed. Use `8618384` for the optional inlet observer. The fresh IDs are now consumed. Future tests need new blocks.

~~~powershell
# From the original checkout, use the same absolute evidence root throughout.
$rooms = (node scripts/level-analysis-demo-draw.mjs fresh 0 6 | ConvertFrom-Json).fresh -join ','
node scripts/level-study/demo.mjs "$root/base-fresh" 4666 $rooms control
node scripts/level-study/demo.mjs "$root/base-extended" 4666 "47611,48012,42812,48116" control 57600 4

# From the candidate checkout, using the original control and rotation receipts.
$seen = (node scripts/level-analysis-demo-draw.mjs discovery 0 3 | ConvertFrom-Json).discovery -join ','
node scripts/level-study/demo.mjs "$root/candidate-1d54414-discovery" 4665 $seen control
node scripts/level-accept-demo.mjs discovery "$root/control" "$root/candidate-1d54414-discovery" "$root/rotation" "$root/paired-discovery"
node scripts/level-study/demo.mjs "$root/candidate-1d54414-fresh" 4667 $rooms control
node scripts/level-accept-demo.mjs fresh "$root/base-fresh" "$root/candidate-1d54414-fresh" "$root/paired-discovery" "$root/paired-fresh"
node scripts/level-study/demo.mjs "$root/candidate-1d54414-extended" 4667 "47611,48012,42812,48116" control 57600 4

# From the checkout containing this report and the optional observer.
$env:DEMO_INLET = '1'
node scripts/level-study/demo.mjs "$root/candidate-1d54414-inlet" 4668 48116 control
Remove-Item Env:DEMO_INLET
node scripts/level-study/demo-diagnostics.mjs $root 1d54414 "$root/diagnostics.json.gz"
~~~
