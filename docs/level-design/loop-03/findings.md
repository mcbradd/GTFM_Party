# Loop 03 · Which first launches can reach elevated chalk?

**Moving across a bag after launching recovered finishes that walking toward it first could lose.** The direction matters. On flights from the same position, sometimes releasing the controls sufficed. On others the racer needed to move across the bag’s path while rising. An attached line offered no such control. Makers and racers need to see this difference before committing to a route.

[Protocol](protocol.md) · [Replay and field definitions](README.md) · [Seed and file fingerprints](evidence/index.json) · [Draw order](evidence/profiles.json) · [Complete journal](evidence/events.jsonl.gz) · [Report](evidence/summary.json.gz) · [Independent audit](qa/README.md)

## The three ordinary samples

| Observation | [Loop 01](../loop-01/findings.md) | [Loop 02](../loop-02/findings.md) | Loop 03 |
| --- | ---: | ---: | ---: |
| Control | `a8dddaf` | `6515e70` | `161b435` |
| Rooms / races | 615 / 7,380 | 455 / 5,460 | 517 / 6,204 |
| Finished | 42,004 / 44,280 | 31,114 / 32,760 | 35,341 / 37,224 |
| Maker finishes | 6,998 | 5,200 | 5,884 |
| Wipeouts / tied firsts | 1 / 419 | 1 / 320 | 0 / 316 |
| Different channel or ascent routes within one second of first | 6,778 | 4,963 | 5,739 |
| Mean strict beat gap between leading openings | 0.351 | 0.329 | 0.367 |
| Rooms with a dominant opening / observed first ascent | 29 / 285 | 13 / 211 | 23 / 229 |

These are different rooms. For evidence of change use the [first paired comparison](../loop-01/panels.md), which added 462 close opposite-support finishes in 1,152 fresh races, and [the second](../loop-02/panels.md), which raised challenge completion from 2,789 to 6,420 in 6,912 fresh starts. The [latest public match](protocol.md#starting-evidence) verified the deployed game. Earlier changes solved access to two supports and contact with displaced bags. Reaching a raised supply on the way to a support remains a distinct decision.

## What ran

On December 21, 2026 the host at `b700085` drew 517 distinct rooms with seed 3588448343. It ran 38,856 races and 233,136 starts in **3,604.499 seconds of merged active simulation**. All clocks here ended at 45 seconds. The game ordinarily runs untimed. Each course kept its maker layout through two complete seat rotations. The 517 files matched their digests. An independent analysis recomputed the scores, all 354 leader comparisons and 1,416 test judgments from the races. QA reproduced the draws, clock and totals, including 963 tied pairs and 19 last-tick finishes. The separate [post-launch study](rising.md), pilots and QA contributed zero time. The uncompressed journal’s SHA-256 is `07d9d142b7d2ed4e61d6b0f7df6a93f29e42134134faa664b8c443603fa7f706`.

| Field, 37,224 starts each | Receipts | Finishes | Maker finishes | Wipeouts | Tied firsts | Rejected / pending drafts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary | 37,119 | 35,341 | 5,884 | 0 | 316 | 878 / 146 |
| Random prior recipe | 36,973 | 34,993 | 5,825 | 0 | 80 | 880 / 152 |
| Raised diagnostic, all published approaches | 27,183 | 25,691 | 4,270 | 541 | 11 | 876 / 137 |
| Same diagnostic, mixed approaches | 30,406 | 28,886 | 4,797 | 231 | 8 | 876 / 140 |

All finishers in these fields actually used chalk. In the prior recipes, 251 starts missed contact. Of those, 111 had no launch, one used a line and 139 used a steerable tool. On the center-raised recipe alone, 127 of 4,104 starts missed after taking a lift (50), vault (45) or fan (32), across 13 of 57 rooms. Another eight never launched. Even recovering all 139 steerable misses would add only 0.37 percentage points across these prior courses if other outcomes held. That illustrates the limited remaining headroom for this mechanism. The enriched layouts expose the problem much more often and cannot earn release credit.

## Dominance and refutations

Each approach had 12,408 assignments in the mixed field, including 2,068 as maker. Strict beats exclude maker adjustments. The two experimental approaches both skipped the first ground detour. Only the intercept actively targeted the bag during the first steerable rise.

| Approach | Contacts | Finishes | Maker finishes | Strict beats | Sole / shared firsts | Rooms beating both rivals |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal | 9,057 | 8,571 | 1,393 | 23,259 | 1,495 / 5 | 15 |
| Vertical | 9,983 | 9,481 | 1,589 | 26,725 | 1,842 / 5 | 0 |
| Intercept | 11,366 | 10,834 | 1,815 | 32,903 | 2,628 / 6 | 32 |

195 rooms triggered tests. Of 322 without dominance, 41 had at least one wipeout. On 91918 and 185536 all 72 starts per course used a line first, missed the raised bag at (3116, 52) and failed to finish. Nondominance here reflects a stalled race.

Each cell counts predictions met for the original ordered pair. [H1–H4](protocol.md#dominance-and-tests) required both the signed strict-beat difference and the signed contact difference. The journal records each explanation before testing, original margins, every arm, verdict and observations.

| Stronger approach over rival | Pairs | Lower bag | Mirror | Both rotations | Kit contrast | All four |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Intercept over normal | 151 | 151 | 144 | 128 | 120 | 96 |
| Vertical over normal | 122 | 120 | 92 | 104 | 120 | 77 |
| Intercept over vertical | 40 | 13 | 0 | 40 | 1 | 0 |
| Normal over vertical | 26 | 0 | 0 | 26 | 0 | 0 |
| Normal over intercept | 15 | 0 | 0 | 14 | 0 | 0 |
| Total | 354 | 284 | 236 | 312 | 241 | 173 |

The full prediction failed 181 times. A centered mirror repeated the trial for 40 comparisons on 23 courses. Removing those leaves 143 joint passes in 314 distinct mirror comparisons. Even though intercept beat vertical on all 40 reassigned contrasts in that row, the advantage transferred to **none** of the reflected placements. At x 3116 vertical finished 0 of 1,032 starts against 571 for intercept. At x 3044 the totals were 1,421 and 1,432 of 1,488 respectively. Actual departures were often left of the mirror axis. The mirror changes distance to the ascent as well as side.

## What the controls change

* **First tool.** Among 4,680 assignments per tactic per class, normal received chalk 1,707 times with fan, lift or vault priority and 3,472 with step, spring or bounce priority. Intercept received it 4,569 and 4,549 times. The preferred mechanism actually launched 3,927 and 2,712 times for normal. Word timing and competition varied. For example, with 4,680 assignments each, a lift draft began in 4,258 starts and a bounce draft in 2,308. First launches with the preferred tool were 3,978 and 2,233. This tests priority in a contested field.
* **Cost of changing the approach.** In all 517 rooms the mixed field gained 4,166 finishes and lost 971 against the published field. On the 195 selected rooms, matching intercept with normal over all three rotations gave 5,204 gains and 770 losses among 14,040 pairs. Of 10,510 with the same launch time, position, mechanism and creator, intercept gained 4,524 contacts and lost none. In a separate comparison against the all-normal field, 547 losses among entrants already supplied by launch and 213 losses among unsupplied line users accounted for most of the harm. Rival behavior can change outcomes even with the same assignment. Normal entrants in the new field gained 25 finishes and lost 28.
* **Opportunity and timing.** Under 30 WPM, ordinary completion was 2,655 of 4,428 and prior challenge completion was 2,447. The raised fields improved from 2,078 to 2,174. All six terrain families gained finishes under the mix. Mixed finishes by seat ranged from 4,691 to 4,916 of 6,204. The mixed field still stranded 100 starts at the top with fewer than three personal uses, up from 89. Timing, seat and failed uses remain guardrails.
* **Holding the ground decision fixed.** The [independent check](qa/README.md) recovered 64 historical center misses with neutral steering, including controlled single-seat repetitions of seven shifted starts. In the [24-room paired study](rising.md), left, neutral or right sampled every 12 ticks matched exact tracking on finish status, gaining 396 without losing a finish on raised courses. Ordinary and prior challenge totals held. A delayed cue did not reduce finishes. Of 216 remaining raised misses without a receipt, 204 took a line first and 12 never launched.

**Decision.** Preserve ground access and let players judge the next rise before launch. A real choice is available while steering a free ascent. A line instead requires a decision before attachment. Keep both routes available and compare the resulting implementation on the [unchanged ordinary and prior layouts](comparison.md). The two previous releases cleared a practical threshold. These diagnostics do not establish a third gain, a plateau or any preference among players.
