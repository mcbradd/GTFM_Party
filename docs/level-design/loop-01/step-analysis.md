# What happens between the first two launches?

This follow-up explains a pattern in [H5](ascent.md). It was designed after inspecting discovery results. It uses the same recorded races. No reserve rooms contribute. The timing unit is a 120 Hz simulation tick.

## The physical route

[Terrain generation](https://github.com/mcbradd/GTFM_Party/blob/a8dddaf/src/games/edition/collapse.ts#L114-L192) fixes the mill column at x = 2978. The approach, skyline and last three ledges vary. Across this study the mill climb always begins with a 321-unit rise, five 375-unit rises and a 429-unit rise. The six viaduct caps are 368 units wide. The [support drawing](https://github.com/mcbradd/GTFM_Party/blob/a8dddaf/src/games/edition/foundations.ts) includes both piers. The [grip test](https://github.com/mcbradd/GTFM_Party/blob/a8dddaf/src/games/edition/airspace.ts#L38-L57) accepts positions within 14 units of x = 2846 or 3110 on these piers, subject to vertical contact.

The [shared guidance function](https://github.com/mcbradd/GTFM_Party/blob/a8dddaf/src/games/edition/party.ts#L624-L633) aims at 3110 for grip. Both the [player's Mill arrow](https://github.com/mcbradd/GTFM_Party/blob/a8dddaf/src/games/edition/party.ts#L745-L765) and [CPU approach](https://github.com/mcbradd/GTFM_Party/blob/a8dddaf/src/games/edition/party.ts#L2918-L2935) use it. This can direct a racer right even at a usable left grip.

The [step action](https://github.com/mcbradd/GTFM_Party/blob/a8dddaf/src/games/edition/river.ts#L3898-L4005) aligns to its takeoff path and rises for 16 of every 24 ticks. Fan, lift, flap and vault receive [horizontal CPU steering](https://github.com/mcbradd/GTFM_Party/blob/a8dddaf/src/games/edition/party.ts#L3088-L3105) toward one of six positions on the first deck. The targets run from 2823 to 3133 in increments of 62. The first three are closer to the left grip. After reaching the deck, the CPU aims for the right grip to spend chalk. A launcher that stays near that grip can reach the next climb sooner even when its active movement lasts longer.

## Matched comparisons

For each profile offering step, pair the two crossed schedules by room, block, maker, seat, opening and WPM. Swapping kits by three positions supplies 24 comparisons per room, including rooms where another mechanic first qualified. Keep all assignments, misses, failed attempts and substitutions. The other five priorities also change. The resulting rank difference includes competition for shared items. It differs from H5's test against the entire opposing field on each schedule.

For phase timing, keep pairs where both racers finished, used their own assigned kit first and then used chalk six times. Match launch x within two world units. For the steering comparison, also require the same sequence of other builds. Compare first launch, time until the next launch, time from there to the mill roof and time from the roof to the flag. Account separately for kit typing, mill arrival and waiting. A tool's active ticks exclude some ballistic movement after release. The remaining time includes any flight, landing, walking and preparation for the next launch. These records cannot isolate each component.

The first steering target comes from the profile, room and seat using the production formula. The trace samples positions on the first tick of each launch. It does not record an intermediate landing x. Group by the nearer pier to that target and compare both sides within each room. As a check, give the same hypothetical target labels to spring, bounce and thrust, which do not steer this way. These comparisons are conditional on successful use and can select faster racers. They do not estimate human route choice. A paired change to steering is needed to test causality.

## Two finishes on profile 7384

Use the first six-round block. Seat and maker labels below start at one. Both cases include all six racers.

| Racer | Maker | Priority | Launch tick | Next launch | Roof | Finish |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| P3 | P4 | Step in cross1 | 2245 | 2377 | 3811 | 3996 |
| P3 | P4 | Fan in cross2 | 2245 | 2415 | 3849 | 4034 |
| P4 | P1 | Fan in cross1 | 2281 | 2432 | 3866 | 4051 |
| P4 | P1 | Step in cross2 | 2335 | 2466 | 3900 | 4085 |

P3 built a board and a bicycle in both cases. Step took 48 extra ticks to type. Both launches began at x = 3072 on the same tick. The 38-tick advantage by the next launch lasted to the flag. P4 used coffee and a hose in both cases. Step saved 20 ticks between launches but started 54 ticks later, so fan finished 34 ticks earlier.

A separate counterexample concerns credit. On profile 2476, block zero, maker P1 and racer P4, both assigned builds succeeded. Both first launches used another player's grappling line. The jet and steps supplied the second launch. Counting accepted words as first strategies would misclassify both races.

## Reproduce

Run `node scripts/level-analysis.mjs steps <raw-directory>` on the completed first loop. The exploratory `sample-steps` command reads only a completed prefix. Report signed differences as step minus the alternative. Negative times favor step. The earlier [archive instructions](../README.md) describe how to retrieve the full case records.
