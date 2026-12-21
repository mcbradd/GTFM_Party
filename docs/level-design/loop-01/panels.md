# Simultaneous race comparisons

Issue #3 requires a maker and five rivals to race together with independent credit. The [signed design](spec-v2.md) asks whether two actual grips can both reach a close finish without taking away another player's route. This test covers the accelerated production CPU host. Human enjoyment, player guidance and network agreement require separate evidence.

## Method

Each 96-room cohort uses two full maker rotations per room and the legal 45-second timer. The first 12 of those rooms also run at 120 seconds. The ordinary race is untimed. [Panel collection](../../../scripts/level-study/panels.mjs) verifies the source tree, assignments, claims, finish deadlines and six scores with running totals. [Comparison](../../../scripts/level-study/compare.mjs) checks course hashes, exact surfaces, seats, typing speeds and openings across each pair. Every race counts, including wipeouts. Paired 95% intervals use 2,500 bootstrap samples of whole rooms. The original measures and dominance audit run through the [independent analyzer](../../../scripts/level-analysis.mjs).

The [observer](../../../scripts/level-study/piers.mjs) records a charged chalk launch, then separately records the actual landing. Only the first funded chalk start after an initial ascent qualifies. It needs elevated footing, neutral grip within ±14 of one center, exactly one dose consumed, and a landing on the matching cap. A split requires valid finishers from both sides within 120 ticks of first. First-press direction, the last step of a rise and rounded pilot positions cannot establish a split. The older coarse measure counts distinct channel entries and ordered ascent mechanics within that same second.

## Decision on the frozen candidate

Game revision `1b0ca4d` (source tree `9153133e2164e919a8401a205e56f808baf36a3d`) passed the automated competition test. The final unseen rooms at offset 384 gained **462 splits in 1,152 races**, from zero. The paired gain was 40.10 percentage points with a 95% interval from 34.72 to 45.92. The common panel improved in the same direction. Every fresh split included two distinct finish ticks on opposite supports, 445 had a unique first finisher, and no split involved all six racers being slower. This measures competition under the tested policies. These runs cannot measure player enjoyment.

The [compressed receipts](panels.json.gz) contain all 32 revision, cohort and timer comparisons, including rejected attempts, room-paired estimates, replay hashes, the targeted controls and the 42761 timing test. In the following tables the first column gives offset and seconds. Zero is common. Offsets 96, 192 and 288 were previously inspected and are descriptive. Only 384 was unseen at this revision. All comparisons start from `a8dddaf`. The 120-second rows reuse a subset and are never pooled into the 45-second estimates. The baseline had zero qualifying spatial splits. Intervals are in percentage points.

| Panel | Splits | Gain [95%] | Finishers | Maker finishes | Coarse close | Mean routes | Top gap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0/45 | 412/1152 | 35.76 [30.21, 41.06] | 6539→6563 | 1089→1093 | 1025→1020 | 5.68→5.70 | 0.378→0.392 |
| 0/120 | 86/144 | 59.72 [42.36, 75.69] | 864→864 | 144→144 | 131→130 | 6.00→6.00 | 0.236→0.188 |
| 96/45 | 425/1152 | 36.89 [31.16, 42.80] | 6533→6560 | 1097→1102 | 1014→1015 | 5.67→5.69 | 0.328→0.320 |
| 96/120 | 28/144 | 19.44 [11.11, 27.78] | 853→864 | 140→144 | 111→110 | 5.92→6.00 | 0.326→0.306 |
| 192/45 | 465/1152 | 40.36 [34.98, 46.27] | 6505→6533 | 1088→1091 | 1071→1072 | 5.65→5.67 | 0.385→0.364 |
| 192/120 | 37/144 | 25.69 [13.19, 40.28] | 859→861 | 144→144 | 126→125 | 5.97→5.98 | 0.354→0.368 |
| 288/45 | 473/1152 | 41.06 [35.50, 46.79] | 6552→6569 | 1095→1099 | 1082→1084 | 5.69→5.70 | 0.370→0.371 |
| 288/120 | 65/144 | 45.14 [31.25, 60.42] | 862→863 | 144→144 | 138→138 | 5.99→5.99 | 0.250→0.264 |
| 384/45 | 462/1152 | 40.10 [34.72, 45.92] | 6610→6635 | 1095→1104 | 1056→1052 | 5.74→5.76 | 0.394→0.390 |
| 384/120 | 66/144 | 45.83 [28.47, 63.89] | 857→862 | 143→144 | 135→135 | 5.95→5.99 | 0.396→0.368 |

### Score and access

Each 45-second panel covers 6,912 starts. Each extension covers 864. Maker points include the finish adjustment. Ties are races with a tie for first or anywhere among valid finishers. Short counts racers who made the roof and still lacked the required credits at the deadline. Slower typists are below 30 WPM. No whole-race wipeout occurred in these panels. No previous finish, successful tool route, third credit or recorded checkpoint disappeared on any of the five panels at either deadline. The additional discovery timing exception is detailed below.

| Panel | Total points | Maker points | First ties | Any ties | Short | Rejected | Pending | Slower typists finishing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0/45 | 17898→17926 | 3653→3676 | 48→47 | 86→91 | 24→4 | 156→156 | 24→26 | 596→604/936 |
| 0/120 | 2293→2291 | 511→515 | 10→10 | 11→13 | 0→0 | 16→16 | 0→0 | 168→168/168 |
| 96/45 | 17939→17978 | 3691→3720 | 63→63 | 95→95 | 45→18 | 214→214 | 25→30 | 626→638/972 |
| 96/120 | 2271→2297 | 491→516 | 7→6 | 8→7 | 11→0 | 26→26 | 0→0 | 124→132/132 |
| 192/45 | 17916→17932 | 3564→3580 | 50→52 | 81→90 | 49→21 | 138→138 | 21→20 | 515→520/876 |
| 192/120 | 2302→2300 | 487→490 | 1→1 | 2→4 | 5→3 | 27→27 | 0→0 | 94→95/96 |
| 288/45 | 17925→17952 | 3692→3717 | 58→58 | 97→100 | 41→23 | 189→189 | 32→33 | 441→444/768 |
| 288/120 | 2269→2268 | 509→504 | 21→22 | 28→30 | 2→1 | 38→38 | 0→0 | 70→71/72 |
| 384/45 | 17963→18015 | 3625→3689 | 77→77 | 100→105 | 37→13 | 115→115 | 16→14 | 529→533/792 |
| 384/120 | 2288→2293 | 507→516 | 7→7 | 9→10 | 7→2 | 14→14 | 0→0 | 81→83/84 |

Across all five 45-second cohorts the total rose from 32,739 to 32,860 finishes. All 812 rejected drafts remained in the counts in both versions. Pending drafts rose from 118 to 123. They include late requests for equipment with scheduled completion after the deadline. No pending drafts remained on the longer panels. On the unseen panel the slowest typist per room gained five finishes and passed 19 rivals previously ahead or tied. They lost 23 previous strict wins, 22 at the same finish time and one despite finishing sooner. Across all five cohorts this rank gained 39 finishes but lost 53 net strict wins, a tradeoff for slower typists. Of 120 lost comparisons only two involved their own time worsening. On the fresh panel P1 through P6 gained 9, 4, 1, 7, 4 and 0 finishes respectively. Their net strict beats changed by −7, +8, +14, +1, −10 and −8. No seat gained strict beats across all cohorts. These checks do not prove update order can never matter.

### Time and routes

Valid ticks are means over finishers only. Capped seconds assign the deadline to a miss. Paired times count earlier, unchanged and later among racers finishing both versions. The last column counts actual left, right and unclassified first post-ascent chalk launches on the candidate. All classified baseline launches used the right. Confirmed landings took 233–234 ticks including 25–26 after the rise ended.

| Panel | Valid ticks | Capped mean s | First s | Last s | Earlier / same / later | Left / right / other |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0/45 | 4185.09→4182.35 | 35.42→35.37 | 32.84→32.82 | 40.40→40.30 | 923/5546/70 | 965/5878/69 |
| 0/120 | 4288.35→4282.10 | 35.74→35.68 | 32.56→32.54 | 43.49→43.47 | 147/709/8 | 147/717/0 |
| 96/45 | 4210.14→4208.13 | 35.63→35.57 | 32.91→32.90 | 40.80→40.70 | 879/5585/69 | 911/5958/43 |
| 96/120 | 4341.54→4344.44 | 37.25→36.20 | 32.70→32.67 | 48.68→43.50 | 98/739/16 | 95/769/0 |
| 192/45 | 4187.95→4185.65 | 35.49→35.44 | 32.89→32.87 | 40.99→40.89 | 881/5547/77 | 924/5928/60 |
| 192/120 | 4280.46→4276.49 | 36.16→35.93 | 32.80→32.79 | 44.04→42.91 | 115/723/21 | 114/750/0 |
| 288/45 | 4162.69→4159.01 | 35.23→35.17 | 32.87→32.86 | 40.20→40.13 | 896/5608/48 | 925/5938/49 |
| 288/120 | 4224.36→4221.33 | 35.40→35.28 | 32.69→32.68 | 43.08→42.52 | 108/747/7 | 106/758/0 |
| 384/45 | 4169.54→4166.49 | 35.19→35.13 | 32.74→32.72 | 40.24→40.14 | 942/5598/70 | 956/5935/21 |
| 384/120 | 4265.79→4266.09 | 36.23→35.75 | 32.57→32.56 | 46.24→43.68 | 122/721/14 | 121/743/0 |

The coarse measure fell from 1,056 to 1,052 on fresh rooms, a change of −0.35 percentage points [−0.87, +0.09]. Five losses and one gain account for it. All five retained the same tool sequences and remained close using the earlier version's winner time. Across all five cohorts 20 of the 21 losses had this explanation. In 343019 block zero P1 still earned snowboard credit but finished 21 ticks later, 125 behind first. In 374939 P3 used a bicycle and dropped back after an ineffective summit flag. Compared with a parachute in the earlier version, this cost 259 and 475 ticks in the two affected rotations. Both finished. A later recorded mill crossing in 383305 is a proxy limitation. The left approach launched from x3027 before reaching the x3030 sampling line. The racer reached the roof and flag 61 ticks sooner. On 367535 the pickup issue was repaired at tick 4302. P1's two-credit miss there persisted through 120 seconds in both versions.

## Attempts retained

* The first discovery steering probe used four right-favoring approaches on 7384. Expanding to nine exposed a midair steering error. On four left-favoring approaches the nearer option cost 51–85 ticks. The old CPU turned right during the airborne interval between the end of a rise and actual landing. Holding movement neutral through landing on both branches made all nine nearer choices faster. The observed overtakes still changed a rival's motion. The fourth probe retained all nine and added seven close approaches from discovery. This found an overtake with all five rival traces unchanged. These selected examples demonstrate possibility, not frequency. Raw trials are retained as `cases-before`, `cases-before2`, `cases-before3` and `cases-before4`.
* `cfca820` gained 26 common finishes but lost nine. P5 on 187409 also failed during an off-focus discovery round. It interrupted ordinary aerial assists. No fresh comparison was made.
* `b9118fd` restored all nine and the discovery finish. HUD revision `2bcd64d` reproduced all 1,296 common races including controls, drafts, traces and results after stripping wall times. The first fresh comparison at offset 96 gained 35 finishes but lost two. On 344513 P1 in the maker role missed a previous anchor credit and finish at tick 4391. On 351671 P5 during P2's turn missed a brake credit and finish at 4682, even with 120 seconds. Both remained on the roof without a third draft after rivals claimed ground tools. The 425 splits in 1,152 races did not justify that regression. This cohort became historical.
* `40443a6` restored the two finishes at ticks 4472 and 4598. Common and historical had no remaining lost finishes. On the next unseen cohort at offset 192, 465 of 1,152 races split. There were 31 gained and four lost finishes. A separate [extension](../../../scripts/level-study/late.mjs) matched all four ascent and credit histories through 45 seconds. On 319205 P6 during P2's turn missed the wings draft in both blocks. Both stayed at two credits through 120 seconds. On 320399 P2 typing a bicycle with three corrections reached the flag at 5432, 32 ticks late. On 348611 the P4 maker already had a flag but started an unnecessary parachute draft at tick 5040. That delayed the finish to 5946. Reject this version and retire offset 192. The first extension check halted on an absent tool serialized as null. Rerunning with both records in the same JSON representation gave the matched histories. These selected extensions do not enter the timer sample.

* `57327b8` restored all four at their exact original finish ticks, with 25, 28 and 29 gains and zero losses on the three earlier cohorts. A discovery replay timed out while 32 workers were active. Its complete rerun under reduced load passed. The next unseen cohort at offset 288 had 473 splits, 17 gains and one lost finish. On 367535 block 1 P5 during P3's turn had exactly the same three drafts including an accepted parachute at 4236. This used up the last eligible draft. The new CPU then waited on layer two while its own pickup sat directly above on layer three. Instead of finishing at 4302 it still had two credits through the 120-second extension. Reject this version and retire offset 288.

## Changing only the grip decision

Each branch starts at an elevated landing in block zero. Both branches have the same approach, equipment, credits, maker, correction draws, previous inputs and rival policies. The focal racer then uses legal movement to choose a face, climbs with one dose and follows the same continuation rule. Subsequent airborne steering stays neutral until actual landing. These examples also preserve all five rival trajectories through the shared clock window and all five rival finish ticks. The vectors list P1 through P6. Strict beats exclude the maker adjustment.

| Profile, assignment and focal seat | Choice | Launch x | Start → end of rise → landing | First finish ticks | Strict beats |
| --- | --- | ---: | --- | --- | --- |
| 7384 cross2, maker P1, P1 | Near left | 2852.8857421875 | 2729 → 2937 → 2962 | 4349, 3835, 3876, 4085, 4552, 3828 | 1, 4, 3, 2, 0, 5 |
| Same | Right | 3102.517578125 | 2802 → 3010 → 3035 | 4422, 3835, 3876, 4085, 4552, 3828 | 1, 4, 3, 2, 0, 5 |
| 2476 cross1, maker P1, P2 | Left | 2853.30859375 | 2653 → 2861 → 2886 | 4182, 4272, 4420, 5262, 4187, 4193 | 5, 2, 1, 0, 4, 3 |
| Same | Near right | 3103.43359375 | 2566 → 2774 → 2799 | 4182, 4185, 4420, 5262, 4187, 4193 | 5, 4, 1, 0, 3, 2 |

P1 saved 73 ticks choosing left. P2 saved 87 ticks choosing right, passing P5 and P6. The same 233 ticks elapsed from launch to supported landing in all four examples. Each included 25 airborne ticks after the end of the rise. The saving came before the launch. A separate 7384 control deliberately interrupted the first chalk climb after starting on the right. The later left landing could not count instead. Both ±14 edges passed the live grip test, all ±14.001 points failed, and the observer agreed. A copied record on the deadline counted a 120-tick split and a tie, excluding 121 ticks and a miss.

## Discovery counterexamples

The [equal-timer control audit](../../../scripts/level-study/checkcases.mjs) at `1b0ca4d` retained 572 previous finishes and added eight in 17 distinct six-turn matches, including both deadlines. In 187409 and 41795 P1 still used P4's line then P1's pole during P2's turn. The first chalk launch went right. P1 finished at 4110 and 4506. In 2476 P4 took a shared line before the assigned jet or steps. All 16 paired approaches retained their near-side advantage. P2 on 165103 reached the roof too late at 45 seconds and finished with skis at 7632 on the longer clock. P6 on 243839 used boots at the roof and finished at 4436. P5 on 80849 used skis and finished at 4784. Both latter finishes held under both timers. The maker on 11551 finished at 5252 after earning bicycle and ski credit. All eleven previously playable rotations on 103175 stayed playable. A displaced bag in block one during P1's turn still produced six misses at both deadlines.

The broader [placement screen](../../../scripts/level-study/placements.mjs) included every untreated discovery match where a racer reached the roof and ended at two credits, or received a non-equipment placement at or after reaching the roof. This selected 240 observations in 151 full matches from 44,280 starts. Among 5,436 starts in those matches, `57327b8` gained 127 and lost one. At `1b0ca4d` 123 gained a finish and the same one lost it. Of 192 selected two-credit stalls, 120 finished. Of 51 late placement requests accepted in the baseline, 48 had been used, and 38 of those uses persisted on the new automatic route.

The loss was on 42761 block zero, P1 when P6 made the course. The original parachute gave credit at the summit at tick 5179. Skis under the recovery policy earned the third use after dropping to the roof at 5285 and produced a finish at 5480, 80 ticks beyond the short deadline. At the same decision tick 4800 a [legal alternate request](../../../scripts/level-study/summit.mjs) for the parachute was accepted at 5178. P1 finished at 5179 on both timers. The other finish ticks were 4234, 4349, 4016, 3934 and 3964 on both branches. This is a real CPU timing cost. The earlier player option remains available.

## Reproduction

Use separate clean checkouts for each source, with identical measurement scripts. To reproduce the baseline start at `d7dc48f` (original `a8dddaf` game sources) and apply the panel selection change with `git cherry-pick c9bedd1`. Run `npm ci` and use the project's Playwright Chromium. Each output directory must be new. Below `$source` names the game revision in the current checkout. For the baseline summit test copy the summit script from the final checkout into the same scripts directory. Run the comparison scripts from the most recent checkout. Keep every cohort and every attempt separate. A replay of an examined cohort is historical.

```powershell
node scripts/level-study/panels.mjs $out $source 4527 96 0 both
node scripts/level-study/panels.mjs $other $source 4527 192 0 fresh
node scripts/level-study/panels.mjs $third $source 4527 288 0 fresh
node scripts/level-study/panels.mjs $fourth $source 4527 384 0 fresh
node scripts/level-study/cases.mjs $discovery $cases 4532
node scripts/level-study/placements.mjs $discovery $screen 4532
node scripts/level-study/summit.mjs $summit 4532
node scripts/level-study/compare.mjs $baseline $candidate common $commonReport
node scripts/level-study/compare.mjs $baseline $candidate fresh $historicalReport
node scripts/level-study/compare.mjs $otherBaseline $otherCandidate fresh $otherReport
node scripts/level-study/compare.mjs $thirdBaseline $thirdCandidate fresh $thirdReport
node scripts/level-study/compare.mjs $fourthBaseline $fourthCandidate fresh $fourthReport
node scripts/level-study/checkcases.mjs $baselineCases $candidateCases $caseReport
```

The [discovery host](../../../scripts/level-study/README.md) supplies the original compressed room records and event ledger. The [paired controls](../../../scripts/level-study/cases.mjs) write exact launches, landings, all six finish times, beats, scores, totals and motion evidence. The [control check](../../../scripts/level-study/checkcases.mjs) compares each unique match once at matching deadlines. Each comparison report retains room-paired estimates for every policy, speed rank and seat. The accompanying compressed exceptions include every crossover of the coarse one-second threshold, route and credit changes, missed finishes, gained finishes, draft differences and score changes. Replay hashes omit wall times. No validation time is part of the discovery hour.
