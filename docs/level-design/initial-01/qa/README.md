# Independent checks on the starting courses

Six CPUs must reach the flag on the same opening course and continue automatically. A single stalled racer can hold the other five indefinitely. These observations apply to the initial Demo at `b2eb26d`, with no human choices or changes to CPU decisions. They are separate from the published six-client proof.

## What the browser did

The [launch code](../../../../src/games/edition/raceRoom.ts) picks one uniform room from 0 through 65,535. The [host](../../../../src/games/edition/party.ts) sets all six seats to CPU and loads a [built-in template](../../../../src/games/edition/cpuCourses.ts) on each generated terrain. The template sequence is far-bank parcel and crate, quay parcel, bell switch, dragon, crate with attached parcel, then far-bank parcel and crate on different terrain. The editor is skipped. Ordinary CPU word creation runs every six physics steps after the start, subject to typing duration, conflicts and placement. The room shares racer items and both [timers](../../../../src/games/edition/devPanel.ts) default to off. A 2-second countdown precedes each race. A natural result triggers the next turn after four seconds until the final scoreboard.

- [Passive launch](unresolved.json) used an unmodified production build. The first two rounds ended. The first had three first-place finishers at tick 3,878. In round three five entrants finished by 36.442 game seconds. P5 still showed “Flag” and “Racing” after 240 seconds of wall observation. The browser closed without ending or scoring the race. No room number was exposed before the final layout export. This observation establishes an unresolved round only. It does not identify a cause or prove permanent failure.
- [Observed launch](production.json) recorded the native generator's first draw during the Demo click, returned it unchanged and immediately restored the generator. No further input occurred until the final result. The game chose room 21726. All six post-match course exports confirm the draw. The fastest labels and every other time on the six scorecards resolve uniquely to 120 Hz ticks. The last finisher of round five took 5,610 ticks, or 46.75 seconds.
- [Parity](parity.json) matched the latter launch to accelerated Demo at `4523736`. All six hashes, all 36 finish ticks, score changes and cumulative totals agreed. Reversing the order and changing parallelism reproduced identical compressed records for this room and engineering fixture 46812. Neither fixture counts toward discovery. The observer stops on the exact step of its observation horizon only when the race is unresolved. It records existing finishes without awarding scores or advancing to unplayed turns.

## What the generated terrain changed

The [independent audit](discovery.json) verified digests, profile order, template contents, seeded speed, correction draws, due ticks, accepted counts, score arithmetic, first finishes, grip alignment and actual chalk landings. Discovery used 21 rooms with 126 scheduled races per arm. All 756 control entrants finished, 43 beyond 45 seconds. There were 22 tied pairs. Ordinary line launches accounted for 218 first ascents, other height tools for 538 and chalk for none. The 2,440 accepted creations produced 2,439 recorded credits.

For each entrant the first confirmed funded grip from a viaduct after the initial ascent identifies the pier. A close race has finishers from both piers within 120 ticks of the first finisher. Counts of all landings are separate from the first choice.

| Geometry | First left | Close races | Actual left / right landings | Bank grip at x3110 |
| --- | ---: | ---: | ---: | ---: |
| Original | 103 | 60 | 598 / 3,804 | 126 |
| Entire tower moved 116 | 188 | 88 | 1,108 / 3,294 | 0 |
| Wider first deck | 118 | 70 | 686 / 3,724 | 126 |
| Wider deck and upper tower moved 92 | 206 | 93 | 1,212 / 3,197 | 126 |
| Wider deck and upper tower moved 116 | 263 | 104 | 1,562 / 2,855 | 126 |

All three whole-tower translations moved both grip bands away from the bank aim and changed three ground bearings from bed to bank. They still completed the discovery sample. The 608-wide first deck retained all original bank grip locations, with two usable elevated grips in every transition tested. The minimum first-deck gap to the adjacent generated crag was 75 units. The second deck bearing fit by 32 units at +92 and 8 at +116. Above that, the minimum inherited margin remained 4. The right world margin at +116 was 226.

[Platforms](../../../../src/games/edition/millwater.ts), [overview](../../../../src/games/edition/courseView.ts), [colliders](../../../../src/games/edition/river.ts) and [grips](../../../../src/games/edition/airspace.ts) all derive positions from terrain. These checks establish geometry and physical access. The wider overhang's readability and appearance require rendered review.

## Failures that constrain the design

Moving the last log farther from the creek left rooms 2065, 32487 and 30310 stalled in round six. The log extended to x3082, forcing the target to at least x3104. [Chalk drafting](../../../../src/games/edition/raceChoices.ts) requires a grounded position within 10 units of x3080. All eighteen stopped on the bank near x3098 with no chalk or launch.

Room 3091 round four had a different failure under the same treatment. In control P1 began a parachute at tick 1920 on the log, used it at 2179 and finished at 4199. Moving the log 34 units eliminated that draft. P5 began the parachute at 1986. P1 arrived on the roof with only bread and balloon credit while all five opponents finished by 4059. All four censored rounds remained unresolved through 57,600 steps in separate replays. These altered-course failures cannot explain the anonymous passive launch without more evidence.

## Compatibility and reproduction

At this baseline [course links](../../../../src/games/edition/raceLink.ts) encode profile, parcel, piece list, switch requirement and snack count under `#race=6.`. They omit geometry. Versions 4–6 reconstruct from seed. A generator change that reuses the same link version can move the flag or invalidate saved placements. Keep prior geometry for old links, distinguish new geometry in new links and check same-seed reopening, copy and results review. The room controls online seeds and turn order.

Use the [UI script](../../../../scripts/initial-qa/demo.mjs) after building the revision to check. A fresh native draw is expected on each launch. The [parity script](../../../../scripts/initial-qa/parity.mjs) compares the observed receipt with the runner's original and repeated outputs. The [audit](../../../../scripts/initial-qa/audit.mjs) reads completed raw journals with the original generator at `b2eb26d`. Re-run the two rooms with ports 4552 and 4553 in opposite orders. For the archived observations, use `GTFM-level-evidence/qa/initial-01` as the QA directory and `GTFM-level-evidence/initial-01` as the study directory.

```powershell
npm run build
node scripts/initial-qa/demo.mjs "$qa/live"
node scripts/initial-qa/demo.mjs "$qa/observed" --observe
# For the archived native draw and fixture only
node scripts/level-study/demo.mjs "$qa/check1" 4552 21726,46812 control 14400 2
node scripts/level-study/demo.mjs "$qa/check2" 4553 46812,21726 control 14400 1
node scripts/initial-qa/parity.mjs $qa "$study/qa3" "$qa/check1" "$qa/check2"
node scripts/initial-qa/audit.mjs "$qa/discovery.json" $study control offset76 offset92 offset116 center mirror narrow wide near far landing terrace92 terrace116 far-long far-3091-long
```
