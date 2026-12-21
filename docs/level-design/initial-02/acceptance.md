# Initial 02 · Keep the stone landing offline

**Decision.** The [signed pace limit](spec-v2.md) rules out release of `70e8660`. The 92 matched starts below 30 WPM on turns 1, 5 and 6 of the independent test took **5,983 extra ticks** against a limit of 5,520. Their average increase was 65.03 ticks against the cap of 60. The specific repair worked. The practical route gain also fell short. Retain generation 7.

## Paired results

All tests used the first unedited Demo match, both timers off, six simultaneous CPUs and ordinary live submissions. The three columns of counts compare `b2eb26d`, `7c6144c` and the frozen offline trial. A close pair finishes within 120 ticks of the leader and uses different inlet routes or different verified upper piers. Scheduled turns stay in the denominator. The final column applies the generation 7 winning time plus 120 to generation 8 on jointly completed turns.

| Panel | Scheduled | Close inlet 6 / 7 / 8 | Close piers 6 / 7 / 8 | Completed pairs 7–8 | Prior cutoff inlet / piers |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Discovery](trial-70e8660/discovery.json.gz) | 126 | 5 / 5 / 3 | 54 / 83 / 77 | 122 | 3 / 72 |
| [Stress](trial-70e8660/stress.json.gz) | 252 | 8 / 8 / 8 | 104 / 158 / 155 | 249 | 5 / 140 |
| [Known, both sets](trial-70e8660/known.json.gz) | 378 | 13 / 13 / 11 | 158 / 241 / 232 | 371 | 8 / 212 |
| [Fresh](trial-70e8660/fresh.json.gz) | 252 | 9 / 8 / 10 | 101 / 151 / 143 | 242 | 7 / 133 |

The change in close inlet races against the release was −0.53 percentage points on known rooms (paired 95% interval −1.59 to +0.26) and +0.79 on fresh (−0.79 to +2.38). Both upper bounds fall below +5. The 2,500 resamples kept natural six-turn rooms together within the seven ground families. The four [named diagnostics](trial-70e8660/diagnostic.json.gz) remain separate.

| Generation 7 → 8 | Known | Fresh |
| --- | ---: | ---: |
| Complete matches | 61 → 61 | 39 → 39 |
| Median first / last ticks | 3940 / 4992 → 3942 / 5003 | 3971 / 4928 → 3971 / 4948.5 |
| Mean first-to-second / full spread | 35.57 / 1180.53 → 37.16 / 1171.80 | 41.48 / 1113.40 → 41.36 / 1133.62 |
| Ties for first | 10 → 9 | 9 → 9 |
| Mean delay overall / makers / slow / slow on changed turns | −0.06 / +0.14 / −1.60 / −3.20 | +10.61 / +7.50 / +32.17 / **+65.03** |
| Long unsupported inlet passages | 265 → 238 of 2226 | 168 → 151 of 1452 |
| Same, turn 5 | 60 → 76 of 366 | 44 → 54 of 234 |
| Support use / borrowed | 884 / 730 → 870 / 718 | 584 / 482 → 565 / 465 |
| Rejected / submitted drafts | 126/7320 → 135/7323 | 72/4759 → 81/4767 |
| Rejected long lines / pending drafts | 85 / 0 → 92 / 0 | 38 / 0 → 44 / 0 |
| Slow changed-turn starts, new / vanished line rejections | 11 / 5 of 147 | 1 / 3 of 92 |
| Severe losses / reversals | 8 / 5 | 0 / 3 |

The slow-racer rejection gate did not recur. All severe events involved a failed reach or placement search for the line. None reached a conflicting word claim. Discovery had one severe loss and one reversal. Stress had seven and four. In 18667 turn 1 P2 drafted at 918 and submitted at 1860 near x 970. The line failed, and a grappling gun and wheel followed. The round took 1,234 ticks longer. In 28397 turn 6 P2 lost one strict beat for a 365-tick delay. P4 gained a beat and finished 1,013 ticks earlier. Both count.

The [seat record](trial-70e8660/detail.json.gz) and panel alerts retain delays, starting and submission positions, actual denial branches, rival claims, uses and scores. Fresh close finishes for original line, steering and straight entrants changed from 163 to 158 of 493, 371 to 358 of 523, and 280 to 285 of 436. Verified generation 8 pier counts were 370 left and 1,100 right. Steering took 130.5 first shares, straight 73⅙ and line 41⅓. All other numerical safeguards passed.

## Where the time went

For the 92 affected slow starts, summed arrival time improved by 3,096 ticks at x 660. By the mill it was 5,075 later, and by the roof 5,982 later. Typing took 4,758 extra ticks. With the same word sequence, 29 starts still gained 13 corrections and 2,226 typing ticks. Earlier movement changes the tick of subsequent choices and the ordinary [typing draw](../../../src/games/edition/party.ts). These measurements overlap and cannot be added as independent causes.

Eighteen slow starts lost at least 360 ticks, nine recovered at least that much. The 95th percentile delay was 899 ticks. In 47970 turn 6 P2 kept train, grappling gun and tank, but started the gun at tick 1152 instead of 1134 and received five corrections instead of zero. P2 finished 899 ticks later. In 33650 turn 6 P1 took three extra windmill corrections and made an additional draft, losing 1,561 ticks. In 36353 turn 1 P4 lost a plank placement, went from three to five drafts and lost 1,354 ticks. In 45463 turn 1 P3 gained a legal line and spent 1,352 fewer ticks wet at the second creek, yet lost 1,318 ticks with an extra draft.

## Direct checks

The actual v8 build matched the [freight probe](freight.md) on all 393 known and diagnostic turns after accounting for the generation token and additional instrumentation. The v7 observer reproduced all 392 original turns. The rescue kept P6 in the way of P4’s tick-306 plank. Its left edge was x 356.20. In 48116 turn 5 the ground query hit at 640, 394 and 314 for P1, P4 and P5. All three gained ten grace ticks and passed without a jump press. Only P4 gained plank credit, at 431. P1 and P5 stood on it at 675 and 349. Scores were 2, 0, 4, 1, 6 and 3. Turn 6 completed. P2 took 1,109 ticks longer after losing a line request.

Four known spans were denied on resubmission at the original instant. In 28647 turn 5, 104 turn 6 and 27856 turn 1, P4, P2 and P1 respectively occupied the entire legal placement range at both possible center heights. In 48012 turn 1 P1 blocked the original height and P3 blocked the raised height over the supported range. Changed movement can cost a placement. With those same bodies the old height was also unavailable. The ledger includes all six similar fresh cases.

Three fresh rooms remained unresolved on both recent builds. In 42783 turn 3 P1 and P3 submitted lines near x 947 and 952 ahead of a creek starting at 1066. In 40194 and 36353 turn 4 the failed requests came near 1833 and 1822 ahead of x 1940. Each stranded racer reached the roof with two uses. The same pattern affected 17598, 18536, 47611 and 48012. All unresolved prefixes repeated through 57,600 steps with unchanged last 70 position and credit samples. Generation 6 also stalled in 34262, where the release obtained a bike use. A promising next test is whether the second creek's approach and supports permit a reachable line and an independent third use.

## Reproduce

The candidate remains on local ref `exp/initial-02-offline` at `70e86605d9fd0f675ec2f1bbfd0045dbda599f23`. Use the [observer](../../../scripts/level-study/demo.mjs) by absolute path from a clean checkout of each recorded source with dependencies installed. Set `DEMO_CAUSE=1`, `DEMO_SHORE=1` and `DEMO_INLET=1` only for diagnostic groups. Run `node <observer> <new-dir> <port> <rooms-comma-separated> control <censor> 4` for each group in [receipts](trial-70e8660/receipts.json.gz), using its manifest and a free port. Observer `2644a4d` measured known v6/v7 groups. Observer `ce566b4` added placement boundaries and measured v8 and all fresh groups. Use the [original trial folders](replay.md) in the same evidence root.

A browser timeout during the v7 Demo click left 17 receipts. The complete rerun used the same 42 IDs. All 17 prior receipts matched byte for byte. A duplicate v8 run also matched all 42. For a clean reproduction omit partial `v7-fresh` and duplicate `v8-fresh-replay`. Run `node scripts/level-release-inlet.mjs <evidence-root> <new-report-dir>` to verify checksums, scores, paired intervals, extended prefixes, physical contacts and thresholds. No timed-out attempt supplied an outcome.
