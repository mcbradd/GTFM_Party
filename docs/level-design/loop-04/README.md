# Loop 04 · Replaying the last personal use

[Protocol](protocol.md) `f4ae3d5`, amended at `b609d35`, controls the timed study on `b2eb26d`. The final observation scripts are pinned at `2afbc91`. Only the simultaneous six-racer study counts toward this hour. No pilot, independent replay or prior comparison adds to the timer.

## Pilot notes

The first historical screen retained 18 complete old rooms after instrument checks. Five pairwise comparisons met the original threshold. The subsequent twelve-room pilot found five rooms with eight qualifying pairs. No joint explanation passed. The x 500 conveyor had 147 riders among 864 assignments. Even with 17,770 summed ticks saved to the first far bank, it cost eight net finishes. This prompted a second placement on the route to the mill. The protocol records both tests and the rule for rooms with no slow seat.

The final eight-room pilot compared 864 races before the timed study. Four rooms and six pairs triggered. In order, the four timing checks held for 0, 5, 6 and 6 pairs. No joint explanation held. In that selected subset only eight of the roof tactic’s 96 starts actually drafted between bank and roof after the earlier opening became possible. Eligibility alone did little to change the comparison there.

On all 576 pilot assignments, the early conveyor gained two finishes but lost ten. All ten losses were below 30 WPM. Six involved a changed sequence of attempted phrases. Four involved changed corrections on the same phrases. On 197692 in block 0, P5 making, P6 reached the first far shore 630 ticks sooner but spent 1,296 more ticks typing, reached the mill marker 1,192 ticks later and missed. The later conveyor gained two finishes and lost none. These historical checks cannot predict the general result. The [typing rule](../../../src/games/edition/typing.ts) uses the [host draft tick](../../../src/games/edition/party.ts) in the correction draw. Holding the speed fixed cannot freeze the realized cost after a route changes.

## Recompute and replay

Use Node 24 in a reporting checkout. `sample` handles completed levels only. `summary` needs a complete journal. `archive` also requires a full non-pilot hour and a new destination. The report independently checks actual placements and positions, opening and role assignments, signed effects, first-use traces, points and decision order. The replay digest sorts arms and blocks, excluding only `startedMs` and `intervals`. Each `level-complete` event includes the original raw file’s SHA-256 including those clock fields.

~~~powershell
$raw = 'C:\Projects\GTFM-level-evidence\loop-04'
$prior = 'C:\Projects\GTFM-level-evidence\loop-03'
$archive = 'docs/level-design/loop-04/evidence'
node scripts/level-analysis-credit.mjs sample $raw
node scripts/level-analysis-credit.mjs summary $raw
node scripts/level-analysis-credit.mjs archive $raw $newArchive
node scripts/level-analysis.mjs records $archive 106298
~~~

For replay, use the separate `2afbc91` simulation checkout with lockfile dependencies and Playwright Chromium. If the prior raw directory is absent, the first command reconstructs the inputs in a new `$prior` folder. The final command uses the reporting checkout. A prefix checks only the rooms supplied. Regenerate the full set with the length of the archived profile list. Use `--pilot --seed 42 --count 8` instead of the timed seed and count to reproduce the second pilot. For a new timed study, replace the count with `--active-seconds 3600`. Throughput changes the number of completed levels.

~~~powershell
node -e 'const fs=require("fs"),z=require("zlib"),p=process.argv[1]+"/",a="docs/level-design/loop-03/evidence/";fs.mkdirSync(p);fs.copyFileSync(a+"index.json",p+"manifest.json");fs.writeFileSync(p+"events.jsonl",z.gunzipSync(fs.readFileSync(a+"events.jsonl.gz")))' $prior
node scripts/level-study/summit-run.mjs --previous $prior --out $newReplay --workers 12 --port 4656 --seed 1050542058 --count 4
node scripts/level-analysis-credit.mjs replay $newReplay $archive
~~~

## Read the report

* `overall.trial` includes every assigned start in the mixed field. Policy IDs 0, 1 and 2 mean normal, bank and roof. `planned`, `accepted` and `activated` count entrants with at least one qualifying event. `planCount` counts attempts. `planDuration` includes sampled budgets for attempts still pending when the clock expired. `typing` counts actual typing ticks.
* `thin` means fewer than three personal uses on first resting on the roof. `short` means still short at the deadline after getting there. `thirdTicks` sums first qualifying ticks with missing times capped at 5,400. `shared` counts receipt of the shared maker canopy. `sharedFirst` counts entrants sharing first place. Ties never score against each other.
* `overall.crossed` is restricted to rooms where a pair qualified. The original mixed race and two role rotations let every seat, opening and maker combination play every tactic. Competitors change too. `normalVsStock` measures that rival effect. One bag placement deliberately repeats the trial with identical simulation records.
* `overall.timing` compares each aid against the original mixed field, then the later placement against the early one. A positive number of ticks saved means earlier arrival in the second condition. `gained` and `lost` are gross counts. Intervals resample paired room means. Breakdowns by standing on a conveyor or a changed draft describe observed behavior after intervention. They cannot identify an isolated causal effect of riding or retyping.
* `examples` uses [profile, block, maker, seat] with all indices from zero. Tick arrays record first far shore, mill marker, third personal use, roof and finish. For `aid` and `runway` the comparison is `trial`. For `trial` it is `stock`. Other map examples locate missed racers only.
