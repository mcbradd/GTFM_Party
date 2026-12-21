# GTFM_Party · Loop 02 release comparison

The [signed placement test](spec-v2.md) passed on game revision `49cf1dd`, source `b8d6395a5189e9b978895ed379696f1bec3b8246`. On unseen challenge courses, **6,420 of 6,912 starts finished**, up from 2,789 on the first release. The gain of 52.53 percentage points cleared the two-point target. Its paired 95% interval was 44.10 to 61.39 points. Common rooms confirmed the direction. The gain was specific to the tested placements. On ordinary courses the candidate and first release produced identical gameplay fingerprints at both clocks on both panels.

The [compressed receipts](panels.json.gz) contain 32 paired comparisons, every finish loss, all missed challenge starts under extension, the named checks and replay fingerprints. Each race used the production host, six competitors, the same opening assignments and ordinary movements. The [collector](../../../scripts/level-study/panels.mjs) omits experimental steering. The [analyzer](../../../scripts/level-analysis-supplies.mjs) checks identical courses, seats, opening policies, typing speeds and assignment order. It counts physical receipts separately from claims, funded climbs, personal uses and finishes. Scoring uses first valid ticks, ties, misses and each maker's +1 or −5 through both rotations. Only wall measurements are removed from gameplay hashes.

## Both panels, all revisions

Each vector gives the original `a8dddaf`, loop 01 `6515e70`, then loop 02 `49cf1dd`. Offset 0 was historical. Offset 480 was held out until the candidate was frozen and the common cases passed. Offsets through 575 are now historical. The 45-second rows have 96 rooms, 1,152 races and 6,912 starts each. The 120-second rows repeat the first twelve rooms with 144 races and 864 starts. Neither timer estimates normal untimed play. Intervals use 2,500 paired resamples of whole rooms. No test time here counts toward the discovery hour.

| Offset, seconds | Course | Finishes | Maker finishes | Change from loop 01 in percentage points [95%] |
| --- | --- | --- | --- | --- |
| 0, 45 | Ordinary | 6539 → 6563 → 6563 | 1089 → 1093 → 1093 | 0 [0, 0] |
| 0, 45 | Challenge | 2805 → 2851 → 6436 | 472 → 478 → 1068 | +51.87 [42.71, 60.66] |
| 480, 45 | Ordinary | 6443 → 6465 → 6465 | 1075 → 1077 → 1077 | 0 [0, 0] |
| 480, 45 | Challenge | 2759 → 2789 → 6420 | 463 → 471 → 1071 | +52.53 [44.10, 61.39] |
| 0, 120 | Ordinary | 864 → 864 → 864 | 144 → 144 → 144 | 0 [0, 0] |
| 0, 120 | Challenge | 341 → 341 → 864 | 57 → 57 → 144 | +60.53 [33.33, 85.53] |
| 480, 120 | Ordinary | 860 → 860 → 860 | 143 → 143 → 143 | 0 [0, 0] |
| 480, 120 | Challenge | 401 → 402 → 864 | 66 → 66 → 144 | +53.47 [30.09, 78.70] |

Fresh challenge maker completion improved 52.08 points [43.84, 61.02]. Overall completion improved in 68 rooms and held steady in 28. On common courses gains occurred in 61 rooms and held steady in 35. Against the original release the fresh challenge gain was 52.97 points [44.56, 61.86]. The corresponding ordinary gain was 0.32 points [0.12, 0.56], already present in loop 01.

## What changed on the course

Each recipe has 864 starts per panel. The [recipes](protocol.md#recipe-and-comparison-arms) retain the original objectives and a fixed bank stone. The umbrella changes available space for a race-built bag. Its location can change by race. Counts below compare loop 01 to loop 02 with the 45-second clock.

| Recipe | Common finishes | Fresh finishes | Fresh maker finishes | Fresh receipts |
| --- | --- | --- | --- | --- |
| 0 · Beyond stone | 0 → 782 | 0 → 797 | 0 → 133 | 0 → 862 |
| 1 · Early | 350 → 821 | 279 → 774 | 48 → 129 | 315 → 859 |
| 2 · Raised center | 751 → 751 | 823 → 823 | 137 → 137 | 855 → 855 |
| 3 · Raised beyond stone | 0 → 811 | 0 → 824 | 0 → 137 | 0 → 864 |
| 4 · Umbrella near launch | 802 → 813 | 762 → 787 | 126 → 131 | 829 → 854 |
| 5 · Raised early | 783 → 824 | 778 → 808 | 130 → 135 | 832 → 861 |
| 6 · Earlier umbrella | 125 → 793 | 90 → 820 | 17 → 136 | 92 → 864 |
| 7 · Just beyond reach | 40 → 841 | 57 → 787 | 13 → 133 | 58 → 859 |

All six terrain families improved under challenge. Fresh finishes in family order 0–5 rose from 375, 534, 541, 521, 419, 399 to 891, 1100, 1378, 954, 1111, 986. On the same ordinary rooms both releases had 897, 1114, 1386, 956, 1116, 996. The family sizes were 936, 1224, 1440, 1008, 1224, 1080 starts respectively. The challenge set measures performance under deliberate exposure. It gives no estimate of how often players make these layouts.

In fresh challenge races 3,627 of 3,634 new finishers also gained a receipt. No receipt was lost. Seven gained a finish despite already receiving chalk. The first launch followed receipt in 6,302 starts, occurred on the same step in 18 and preceded receipt in 555. Three recipients had no recorded ascent by the deadline. Same-step contact cannot establish prior possession. A rival’s line started the climb for 1,467 entrants, down from 1,556. Finishers using that opening rose from 565 to 1,273.

## Competition and tradeoffs

* **Routes.** Fresh ordinary dual-support close races stayed at 466, up from zero on the original. The coarse channel and tool measure was 1066 → 1064 → 1064. Challenge dual-support close races were 0 → 115 → 242 and coarse close races 307 → 308 → 693. On common rooms the candidate recorded 412 and 1020 ordinary, 183 and 674 challenge respectively. All 242 fresh challenge splits included unequal finish ticks across supports. There were 237 unique winners and zero splits with all six slower. Seven of eight lost coarse close races would qualify using the original winning tick. In 385037 block 0 on P2’s turn, P4 still vaulted but finished 128 ticks behind first, up from 47, and P5 gained a finish.
* **Time and points.** Challenge wipeouts fell from 524 to zero on common and 487 to zero on fresh. Fresh mean time with misses capped at the deadline fell from 40.66 to 35.40 seconds. Among entrants finishing both versions, 133 improved, 2,453 tied their own time and 200 took longer, averaging a 2.85-tick slowdown across those 2,786 starts. Forty lost strict beats despite finishing faster. Total points rose from 5,195 to 17,822 and maker points from −1,569 to 3,547. First-place ties went from 12 to 16 and all ties from 24 to 34 races. The gap between the top two opening policies widened from 0.214 to 0.325 mean opponents beaten. Better access did not improve that balance measure.
* **Timing and skill.** Under-30 WPM challenge finishes rose from 219 to 557 of 936 on common and 141 to 358 of 816 on fresh. The slowest racer per room gained 427 fresh finishes and lost two. That rank gained 199 strict wins and lost 90. Rejected requests stayed at 156 common and 162 fresh. Pending drafts moved from 22 to 17 and 27 to 28. More entrants reached the summit short of three uses, 10 → 15 and 13 → 16.
* **Seats.** P1–P6 gained 608, 653, 603, 598, 602 and 567 fresh finishes. P2 gained most on both panels. A descriptive [check](../../../scripts/level-study/supply-receipts.mjs) subtracts the average for each within-room typing rank in every room resample. P2's fresh gain exceeded that reference by 2.67 points [0.09, 5.04], partly reflecting a 2.1-point starting deficit. On the candidate the challenge versus ordinary difference for P2 relative to rank was −0.3 points in both cohorts. The corresponding strict-beat differences were −0.035 and +0.055. Every fresh seat interval for those latter course comparisons included zero. These exploratory checks provide no consistent evidence of a seat gaining privileged access. They cannot rule out all update-order effects.

## Every lost finish

The new release lost no finish on ordinary courses or the common challenge panel compared with loop 01. On the fresh challenge panel the following three losses occurred against both earlier versions. All were rivals, and all recovered on the 120-second clock with the same contact and launch ticks through 45 seconds.

| Profile, block, maker, racer | Previous finish → extended finish | Observation |
| --- | --- | --- |
| 316243, 0, P3, P6 | 5255 → 5576 | Ten search steps. Receipt moved from 2777 to 2779. The feather launched 87 ticks later. A bike draft then drew two corrections instead of zero. The same three items earned credit. |
| 327403, 1, P1, P2 | 4674 → 5796 | No detour. Receipt stayed at 2264. P2 took their jet instead of a rival's line. P3 obtained skates. A bicycle draft was pending at the deadline and earned P2’s third credit later. |
| 327403, 1, P6, P3 | 5169 → 5650 | No detour. Receipt stayed at 2624. P3 took P4’s line before their feather and added a cycle draft. They reached the roof at 5462. |

Against the original game only, 390929 block 1 P4 maker lost an additional common finish. A sail was accepted at 3690 in all versions. Originally an anchor followed and earned credit at 4109. Both later versions stalled on two uses even at 120 seconds. This lost finish was already present on loop 01. Separately, nine starts with a third credit fell below three at 45 seconds versus loop 01. Eight recovered at 120 seconds. In 332885 block 0 P6’s turn P1 originally used an umbrella while missing the bag. Now P3 claimed the umbrella, P1 acquired the bag, and a blanket never earned credit. P1 missed in both versions.

## Remaining opportunities

The [extension script](../../../scripts/level-study/supply-cases.mjs) replayed every 45-second challenge miss under the longer clock. These selected cases stay separate from the scheduled 120-second panels. On common rooms 391 of 476 recovered, 74 still lacked contact and 11 had a receipt but lacked a third use. Fresh had 473 recoveries out of 492, 13 without contact and six without a third use. Among missed starts with a search, the largest active counts were 113 on both panels and the largest inclusive spans were 158 and 165 shared steps. No recorded search in these starts exhausted its budget.

A raised center bag still defeated 64 common racers who launched with vault (26), lift (24) or fan (14). All missed the pickup on the previous release too. None attempted a detour. On 301712 block 0 P1’s turn, P1 launched with a bat at rounded x 3070 and P4 with balloons at x 3071. Both had three credits but no receipt or finish. The forecast at a static point deserves comparison with actual lateral motion during ascent. The fresh 13 persistent no-contact cases used those same three mechanics. A separate question is whether summit gear has a remaining legal use after another player takes a competing claim. Neither question was tested as a new intervention here.

## Controls and reproducibility

The two P1-maker wipeouts recovered on the short clock. In seat order 103175 block 1 finished at 3879, 3733, 3861, 4316, 4221 and 3958. On 192467 block 0 the ticks were 3820, 4248, 4697, 4290, 3962 and 3873. P2 first touched at 1921. On 280874 block 0 P5’s turn P6 launched the line at 2260, touched at 2262 and finished at 4022. On 134267 P2 retained the three uses and finish at 4898. On 280827 P5 still received chalk but used only fins and stairs in block 0 on P3’s turn and block 1 on P4’s. The misses persisted at 120 seconds. The previous [17-match check](../../../scripts/level-study/checkcases.mjs) retained 580 finishes, restored 12 across both timers and kept all 16 nearer-grip timing wins.

* The first original-source setup stopped before collecting rooms because a script dependency was missing. Restoring all analysis modules resolved it. The instrument file had one trailing CR before the final LF in the Windows capture. The comparison requires both hashes reproduced from the same observer if they differ. Historical preview `711e56a` had the same common finish totals and one fewer coarse challenge close race. It saw no fresh panel. The final candidate checked jump clearance and released the target on departure. Discovery steering was never applied to panel races.
* On the amended `bfdeee9`, only the runtime drawing of a duplicate attachment label changed. Replaying 216 named races on the amended source `d6dc3c67c32346b092ec132a77dd0fcaa4b96c50` gave exactly the same observations as `49cf1dd` after excluding wall timing. The shared SHA-256 is `c65aca72491ce0b34cdac105c9cad85934e3920b3533cd42eb5104a6138d720f`. The full panels ran on `49cf1dd`.
* Local evidence is under `C:\Projects\GTFM-level-evidence\loop-02-panels`. Eight discovery rooms × three bag positions × two input policies screened possible placement reversal examples for the separate visible-control check. Those 48 pilot matches are outside both comparisons. The automated race measurements cannot establish player enjoyment.

For reproduction, start from the source revision being measured with Node 24, npm ci and Playwright Chromium. Copy the same study scripts and all `scripts/level-analysis*.mjs` into each checkout. Use a new output directory per command. The original revision’s directory label is `a8dddaf-2` for the successful setup. Repeat with common and fresh separately and with standard and challenge separately. The archive command expects the retained directory names, all three ordered comparisons, both preview comparisons on common, the named case directories, extensions and the prior-case check. Replaying an inspected panel gives historical evidence.

~~~powershell
node scripts/level-study/panels.mjs $panelDir $source 4552 480 0 common standard
node scripts/level-study/panels.mjs $otherDir $source 4553 480 0 fresh challenge
node scripts/level-analysis-supplies.mjs $priorDir $otherDir fresh challenge $report
node scripts/level-study/supply-cases.mjs $cases $source 4554
node scripts/level-study/supply-cases.mjs $extended $source 4555 $report misses
node scripts/level-study/cases.mjs $loop01Discovery $oldControls 4556
node scripts/level-study/checkcases.mjs $loop01Controls $oldControls $oldResult supply
node scripts/level-study/supply-receipts.mjs $evidence $archive
~~~
