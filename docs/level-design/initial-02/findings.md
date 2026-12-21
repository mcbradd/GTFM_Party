# Initial 02 · What let all six cross?

A racer can stand partly on the bank and still be unable to jump. The body touches both bank and plank, the downward ground check misses, and driving forward keeps the racer wedged. The best test of a terrain fix is to preserve the same contested plank and show a legal way through. Moving the start changes who gets there first. It does not explain how a player already in trouble can make the crossing.

## Untreated Demo

The [protocol](protocol.md) follows the released [Initial 01](../initial-01/acceptance.md). All 21 new rooms used the unedited, untimed Demo, six simultaneous ordinary CPUs, normal templates and natural in-race words. Replays establish fidelity only. A second set of 42 rooms screened for displaced crossings. Prior known failures are separate diagnostic controls.

| First crossing | Starts | First past x 660 | First at flag | Starts in next 42 rooms | First past x 660 | First at flag |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Used a racer’s support | 315 | 51 | 49 | 569 | 90 | 94 |
| No such support, 1–36 wet ticks | 328 | 68 | 61 | 719 | 153 | 121 |
| Longer water passage without it | 84 | 1 | 11 | 183 | 3 | 30 |
| Dry without it | 11 | 3 | 2 | 29 | 4 | 5 |

Short water passages accounted for most first arrivals in all nine blocks but fewer than half of race wins on each panel. The first three blocks still have 67 first arrivals with a 30-tick cutoff and 69 at 48 ticks. At 24 ticks the majority disappears, with 53. No causal speed advantage follows from that grouping. Typing time, shared access, gear and turn differ. A shared crossing often helps an entire field. Other racers owned 261 of 315 supports used in the first set. Only eight rounds had finishers both using and avoiding one, five within a second of the winner. The next 42 rooms yielded 14 and eight respectively. A route label alone cannot explain a win.

All 2,238 observed starts in the two panels passed the inlet. At 14,400 ticks 17598 turn 3 P3 and 18536 turn 4 P2 remained at the summit with two personal uses each. They still had not finished at 57,600. Both also stalled on `b2eb26d`. Neither received a score or later turns. The inlet failure came from a previously identified match, **48116 turn 5**. These observations cannot estimate how frequently it occurs.

## Tests in order

The table counts all 126 scheduled opportunities in the 21-room set. Close means a qualifying pair finishing within 120 ticks of first. A missed or unavailable opportunity cannot qualify. Inlet compares support use, and piers compare actual grips retained from Initial 01. The finish shift averages only the same entrants who finished in both observed versions. It cannot compensate for a lost finish.

| Arm | Matches complete | Rounds observed | Close inlet | Close piers | Mean finish shift, ticks | 48116 turn 5 plank left x | That turn’s finishes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Control | 20 | 123 | 5 | 83 | 0 | 356.01 | 3 |
| sill16 | 18 | 117 | 3 | 67 | −1.9 | 356.20 | 6 |
| sill32 | 4 | 72 | 2 | 35 | +15.9 | 340 | 6 |
| start75 | 20 | 124 | 1 | 73 | +18.9 | 302 | 6 |
| start105 | 21 | 126 | 3 | 79 | +13.4 | 302 | 6 |
| start165 | 21 | 126 | 5 | 71 | −6.3 | Rejected | 6 |
| wide16 | 21 | 126 | 2 | 73 | −4.0 | 356.20 | 6 |
| wide32 | 21 | 126 | 3 | 74 | +3.1 | 340 | 6 |
| cap1 | 21 | 126 | 5 | 78 | +8.7 | 356.01 | 3 |
| cap12 | 21 | 126 | 4 | 76 | +8.9 | 356.01 | 6 |
| lip12 | 21 | 126 | 3 | 80 | +6.9 | 354.11 | 6 |
| cap4 | 21 | 126 | 3 | 79 | +7.7 | 356.01 | 6 |
| cap8 | 21 | 126 | 5 | 80 | +8.7 | 356.01 | 6 |
| freight | 20 | 123 | 3 | 77 | −2.3 | 356.20 | 6 |

**[H1–3, height and approach](protocol.md).** The original P4 plank arrived at tick 306 beside P6. On contact P6 still had nine ticks of jump grace. P2 cleared the edge even without that initial ray hit. P1, P4 and P5 instead settled near x 342.035, still wedged long after the other three finished. With `sill16` these three reached x 340 on the same original ticks 640, 394 and 314 with ten ticks of grace instead of zero. The plank arrived under nearly identical pressure and they finished. But all three turn-3 P5s at 1182, 17140 and 28647 were newly blocked until at least 57,600. The taller sill changed the edge, restored the historical turn and stopped 17 new matches. Neither is a general rescue. A longer approach from x 75 or 105 allowed a centered plank and x 165 prevented placement, supporting phase sensitivity. Starting at x 75 also stalled 28647 and 42812. Those phase shifts avoid the original pressure.

**[H4, depth](clearance.md).** A centered span starts at x 302. A 14-unit half-body can stop at x 288, just off a sill starting at 290. Widening it to x 280 eliminated those inlet stalls on the same rooms. Check the physical span in each case before crediting a rescue. The 17140 turn-5 railway, for example, can shift left to x 280.14. Applying either widening everywhere still fails. On the extra pressure cases `wide16` lost 23342 turn 3 P6 and `wide32` lost 30974 turn 3 P6 to a later two-credit stall lasting through 57,600. Both seats had finished on `b2eb26d` at 5560 and 5397 respectively and again on `7c6144c`. A change in opening movement can alter later drafts and ownership. A recovered match elsewhere cannot excuse this loss.

**[H5–6, projection](overhang.md).** The 12-unit cap let the three through under nearly identical pressure while the one-unit control left them stuck. At 20263 turn 5 P4 and 22108 turn 5 P1 an overhanging support led to continuing ferry or surf use while grounded after a legitimate airborne activation. No extra grounded credit appeared in the discovery set. Raising the projection avoided these grounded uses but encouraged much more time in the water. Matched long passages rose from 84/738 to 159 on `cap12` and 222 on `lip12`.

**[H7, shorter edges](shorter.md).** Both shorter projections rescued 48116. Four units avoided the two grounded uses, eight did not. Both failed the predicted improvement over twelve units. Their matched long passages totaled 171 and 197. All candidates in this group put some support on the channel side of the bank. Keep the original visible edge and consistent channel boundary instead.

The path counts above include the observed crossings of 17598 turn 3 and exclude support users from the long category. As a separate check, restricting to the 122 original completed rounds and including **all** racers over 36 wet ticks gives 86 in control, 170 in `cap4`, 198 in `cap8`, 158 in `cap12` and 79 in `freight`. There were 732 starts under that convention.

**[H8, one layout family](freight.md).** Preserve flat banks on profiles 1, 2 and 3 and put `wide16` on profiles 0, 4 and 5. The main panel reproduced all 123 observed per-round summaries of the corresponding fixed arms, including the unchanged 17598 stop. The 42-room stress set kept its original 18536 stop, finished the same other 41 matches, and retained both 23342 and 30974. No new match was lost. The four prior checks had only the two inherited 47611 and 48012 stalls. In 48116 P1–P6 finished on ticks 4422, 5994, 3698, 4800, 3684 and 3858. P5, the maker, earned six points. The game advanced to the sixth race and completed it. The opening mattered even with the same writer, tick and contested object.

**What actually moved them.** P1, P4 and P5 hit the y 304 surface with the downward query near x 338 on ticks 640, 394 and 314 respectively. Their contacts stayed shallow and the bodies deflected upward over the plank. No jump was pressed during these contacts. In the four-unit projection comparison the same three obtained deeper support near x 343 on ticks 645, 399 and 319. Support and available grace are evidence of the geometry change. They do not establish a jump. The original P2 had no first ray hit at the plank either, yet rebounded and cleared it. Sustained trapping is the failure.

## Why take just this family to review?

This is the one tested design with the same two shore edges, no new inlet or later stall across the main, extended and historical sets and a demonstrated rescue with a still-displaced plank. Its raised landing has the same height as a typical plank. On the first Demo match all three layouts have a crate, so a second foothold serves the approach even without a bridge. Select the profile alone. A different template must not rewrite terrain.

| Paired measure | Main 21, old → trial | Additional 42, old → trial |
| --- | ---: | ---: |
| Complete matches | 20 → 20 | 41 → 41 |
| Long passages without support | 84 → 77 | 183 → 163 |
| Used support | 315 → 309 | 569 → 561 |
| Close inlet | 5 → 3 | 8 → 8 |
| Close piers, observed | 83 → 77 | 158 → 155 |
| Close piers, completed only | 82 → 76 | 158 → 155 |
| Rejected drafts | 38 → 39 | 93 → 101 |
| Mean matched finish shift | −2.3 ticks | +1.0 ticks |
| Shift below 30 WPM | −26.4 ticks | +10.1 ticks |

There is **no evidence of the practical +5-point gain** in close inlet routes so far. The two pressure panels helped choose the design and cannot confirm a general improvement. The mill tradeoff needs a separate test against the [Initial 01 gain](../initial-01/acceptance.md). Both profiles and player behavior still matter after a bank changes. For example, the largest single delays in each cohort were all P2 below 25 WPM. At 28647 turn 6, P2 reached x 660 over a thousand ticks sooner, then lost a long zip line request and spent 1397 ticks in the second creek, finishing 1431 ticks later. At 31104 turn 1 the inlet time held at 815, but an attempted line replaced a mask, was rejected, and the final delay was 1665. At 48116 turn 5 P2 cleared the inlet five ticks sooner, also lost a line request and finished 1109 ticks later. These changes matter even where everyone finishes. Guard this trade before accepting the [implementation trial](spec-v1.md). Summit credit and the second catch remain competing explanations for future tests.

## Evidence

[Replay](replay.md) describes the observer and raw archives. [Room receipts](evidence/receipts.json) pin the 470 primary room-arm inputs, including stress and regression checks. [The compressed trial ledger](evidence/trials.jsonl.gz) keeps 2,704 round records with pressure, ownership, timing, assists and observed outcomes. [Grouped results](evidence/results.json.gz) include null, stalled and adverse outcomes by turn, seat and role. These are repeated paired observations, not independent room counts. The [analysis script](../../../scripts/level-analysis-inlet.mjs) checks stream identity, unchanged automatic maps outside the intended intervention, archive digests, valid finishes, scores and totals. With the raw directory as `$root` run

~~~powershell
node scripts/level-analysis-inlet.mjs $root $output sill16 sill32 start75 start105 start165 wide16 wide32 cap1 cap12 lip12 cap4 cap8 freight
~~~
