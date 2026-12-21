# Six-player race diagnostics

For [issue #3](https://github.com/mcbradd/GTFM_Party/issues/3), independent QA checked two ways a generated course could appear unfair. A CPU can reach the flag before earning the required personal credits. It can also walk past a valid support because its aiming rule always selects the other side. Both affected automated results on source tree `ef27223ba653bc93f2f1c4cb022e94db67e89fe9` (game revision `a8dddaf`). All trials here are separate from the discovery hour and holdouts.

**Fidelity.** A standard browser build drew room 60527. Its six course links, all 36 first finish ticks or misses, points and running totals matched the accelerated host, including a tie and miss. Room zero matched 116 untimed CPU draws, including speeds, correction draws, start and scheduled submission ticks, against the project sampler. The two real-time reference rounds matched acceleration. Independent replay of profile 186018 matched all 84 pilot races excluding elapsed wall time. These are automated six-CPU observations. Online agreement requires the separate published six-client match.

## Terminal audit

The [independent journal check](../../../../scripts/level-qa-journal.mjs) re-read all 615 compressed course archives and checked the recorded file hashes. Merging overlapping browser intervals produced **3,601.091 seconds of racing** in 3,628.832 elapsed seconds. The last event was recorded at 12:14:24.055 UTC. The sample comprised 29,292 races and 175,752 racer starts. The audit checked the paired assignments, declared treatment arms, legal finish windows, item counts, per-seat points and cumulative scores.

An independent reconstruction of the seeded draw order matched all 615 profiles. Of those, 29 triggered opening tests and 285 triggered ascent tests, with 22 in both groups and 323 in neither. The journal contains 314 hypothesis records, 1,198 individual predictions and 2,441 observations including controls. Every triggered series recorded its hypotheses before interventions and a verdict before the next course. The [receipt](hour.json) records the source hashes, counts and timing. The four script files matched the run manifest. Git normalized one line ending in the host instrument, accounting for a one-byte difference in the committed file.

## Three arrivals short of finish credit

The 120-second timer reran the first 48 discovery profiles. The two deadlines agreed across 576 races through the first 5,400 steps, including 11,195 drafts and 24,046 ascent starts. Of 3,456 starts, 3,323 finished in 45 seconds, 130 finished later and 3 missed both deadlines. All 19 initially missing makers finished by 120 seconds. Of the 130 late finishes, 126 came from typing speeds below 30 WPM.

All three persistent misses had used fins and a personal ascent item. The [finish check](../../../../src/games/edition/river.ts) requires three personal assists. Boots, skis and pedals earn credit during grounded directional movement on layer zero. The last three ledges sit on higher layers. At the flag the [CPU](../../../../src/games/edition/party.ts) kept requesting jumps and never deliberately dropped back for credit. On 80849, none of 1,760 upper-layer drafting checks found stable footing between jumps. Simply waiting let that racer build four more items but gave no further credit. Waiting failed in all three cases.

| Profile and seat | First on top ledge | Same seat, speed and fins in other rotation | Recovery at tick 9,000 | Recovery at tick 4,500 |
| --- | ---: | ---: | ---: | ---: |
| 165103 P2 | 6077 | 6612 | 9401 | Still ascending |
| 243839 P6 | 4419 | 4447 | 9406 | 4906 |
| 80849 P5 | 3836 | 4035 | 9766 | 5146 |

The table shows finish ticks at 120 Hz except for the arrival column. After reproducing each miss, one racer tapped Down through three ledges, walked right for 100 ms on the deck and resumed normal jumps. P2 already had skis and a bicycle. P6 had boots. P5 first typed equip skis using ordinary claim and typing rules. All five rivals retained their recorded outcomes in the 120-second probes. The two eligible earlier recoveries used the actual 45-second timer. No score, position or item was assigned. A path back exists. Whether players notice the last opportunity to use gear remains unmeasured.

## Does a forced detour favor steps?

The [first protocol](grip-protocol.md) was recorded at 11:52:46 UTC on December 21, 2026. From the first 380 completed discovery profiles, take the first four per layout with step opposite fan, flap, lift or vault in both kit rotations. Repeating 24 races per profile gives 576 races per treatment. Each racer has the same seat, maker, speed and opening in the paired comparison. Rivals and claims remain active. The steering target, set before the intervention, defines the left and right groups. All original control rows matched replay excluding wall time and new observations. Each arm recorded 2,814 of 3,456 racers taking their assigned first launch. The other 642 stayed in the assigned groups. Production and each locked treatment recorded 75 refused and six pending drafts across all items.

The alternative's first-to-second launch delay relative to step averaged **69.67 ticks** on left targets. Choosing the nearer legal grip reduced that to **44.45 ticks**. All 24 rooms showed a reduction. The 288 right-targeted pairs changed from 3.99 to 4.09 ticks. Forcing left instead cost right-targeted alternatives 83.74 ticks on average. In 162 left-targeted pairs with both assigned kits actually launched by their owners, equal other builds, starts within two units and six further chalk climbs ending in a finish, the gap fell from 65.38 to 36.96 ticks. The aiming rule explains part of the advantage. A residual gap remains.

Two finish losses were concealed by two gains. In 187409 and 41795, P1 in P2's turn of the first block and first rotation took a shared line and then a pole. The shorter route removed an opportunity for the third personal use. Both reached the summit with two credits. The [follow-up protocol](follow-up-protocol.md) was recorded at 11:59:32 UTC after those observations. It tests locking one side, with and without waiting for three credits. The follow-up reuses the same cases and cannot serve as fresh validation.

| Aim | Actual left | Both near | Distinct near | Finishers | Lost / gained | Maker finishes | First ties |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Production right | 0 | 0 | 522 | 3318 | 0 / 0 | 555 | 37 |
| Nearest when gripping | 595 | 212 | 522 | 3318 | 2 / 2 | 555 | 38 |
| Always left if legal | 3448 | 0 | 530 | 3326 | 15 / 23 | 558 | 5 |
| Lock at first landing | 408 | 189 | 521 | 3319 | 0 / 1 | 555 | 38 |
| Require three at first landing | 379 | 189 | 521 | 3318 | 0 / 0 | 555 | 38 |
| Require three at first stable chalk decision | 481 | 198 | 522 | 3319 | 0 / 1 | 555 | 38 |

Actual left counts the first post-launch chalk ascent on the left among 3,456 starts per row. Both near counts races with finishers from both supports within 120 ticks of first. Distinct near counts the [original measure](../protocol.md) of two or more different channel-entry booleans or ordered ascent sequences within the same window. Both race counts use 576 as the denominator. The spatial split produced no net improvement in that original measure. Under forced left, two makers lost finishes even though five gained one.

Of 3,449 racers landing on the elevated structure, 2,627 already had three personal credits at first landing. At the first stable chalk decision 3,204 qualified. Of 511 closer to a legal left grip at that decision, 481 qualified and actually took it. All 481 kept that side. In 379 cases that was the second launch. Both credit-conditioned treatments reduced the left-targeted gap by 20.59 ticks with effectively unchanged right-targeted times. Both retained every original finish, including the two exceptions. Among the 470 left users who finished in both the stable-decision treatment and production, the final approach time was unchanged on average and the finish was 38.48 ticks earlier. Maker points fell from 1,886 to 1,878 across the panel as placings changed.

**Verdict.** The paired approach, reverse-direction and two-support predictions held. Unrestricted nearest failed the safety prediction. All three locked treatments met their follow-up thresholds. The unguarded landing control also retained all original finishes, so the evidence cannot establish that the three-credit check is necessary. These selected races demonstrate a feasible split and sensitivity to CPU aiming. They do not measure enjoyment or justify a universal claim about the best route.

## Reproduce

Use a separate checkout at study commit `8949e2f` with Node 24, npm ci and Playwright Chromium. Run these commands there, setting QA to this directory in the checkout containing the evidence. The runner checks the source tree and pinned study host before building diagnostic output in test-results. It uses port 4551.

~~~powershell
node "$QA/replay.mjs" summit
node "$QA/replay.mjs" 187409 41795
node "$QA/replay.mjs" all
~~~

[Panel rows](panel.json) give profile, discovery ordinal, assigned kit order and six SHA-256 fingerprints in table order. Each covers all 24 races including draws, action traces, scoring and first finishes. Timestamps and observation-only fields are excluded. The [replay script](replay.mjs) asserts the fingerprints and reports both near-finish measures. The summit command reproduces the three specific stalls and recovery probes. The independent journal check is `node scripts/level-qa-journal.mjs STUDY RECEIPT.json --hour` against the full discovery archive. The above diagnostic races earn no extra time.
