# Loop 03 · First ascent comparison

**The broad benchmark fell short.** The frozen controller gained 66 finishes in 13,824 fresh challenge starts against `161b435`. That is **+0.477 percentage points** with a paired 95% interval of **+0.145 to +0.890**. The common direction was positive. Even the upper bound is below the signed two-point target. The one-sided 95% upper estimate was +0.810 points. This is the first qualifying [diminishing-return loop](../loop-01/protocol.md#when-to-stop). Loop 02's broad gain reset the count. A separate adoption decision depends on [matched player evidence](spec-v2.md#comparison-and-release-decision) and the guardrails below. This test cannot establish player preference or exhaustion of all useful designs.

## Matched competition

The [comparison plan](comparison.md) fixes 96 common rooms and two consecutive fresh blocks of 96 starting at offsets 576 and 672. Each room kept its original objective, maker schedule, six opening policies, typing speeds, live tool claims and released movement. Six racers competed together twelve times per room on each layout. The elevated discovery grid and altered steering probes are excluded. The challenge repeats the same eight recipes by panel index. We used the shared 120 Hz clock and exact finish ticks, independent credit and maker scoring.

Both earlier common controls came from the [previous comparison](../loop-02/panels.md). Fresh control jobs collected prior versions independently. Their outcomes remained sealed until the frozen build passed common and named checks. The two fresh blocks were evaluated together. Intervals use 2,500 paired whole-room draws, preserving all rivals, turns and seats of a room. They quantify uncertainty for these courses and policies.

Each cell shows valid finishes / maker finishes at 45 seconds. Common totals are out of 6,912 / 1,152, fresh totals out of 13,824 / 2,304.

| Layout | Original a8dddaf | Loop 01 6515e70 | Loop 02 161b435 | Loop 03 3c4146f |
| --- | ---: | ---: | ---: | ---: |
| Common ordinary | 6,539 / 1,089 | 6,563 / 1,093 | 6,563 / 1,093 | 6,563 / 1,093 |
| Common challenge | 2,805 / 472 | 2,851 / 478 | 6,436 / 1,068 | 6,508 / 1,080 |
| Fresh ordinary | 13,100 / 2,186 | 13,134 / 2,192 | 13,144 / 2,194 | 13,147 / 2,195 |
| Fresh challenge | 5,332 / 897 | 5,426 / 911 | 13,012 / 2,177 | 13,078 / 2,189 |

Against original and loop 01, the fresh challenge gains were +56.03 [50.24, 61.93] and +55.35 [49.55, 61.26] points. Most arose before this loop. The **incremental** common challenge gain was +1.042 [0.159, 2.214] points. Fresh maker completion rose +0.521 [0.130, 0.998] points on challenge. Fresh ordinary gained +0.022 [0, 0.065] points overall. A room event absent from 192 independent observations has a one-sided 95% upper rate of 1.55%, distinct from the effect interval.

## Where the gains came from

* The 66 fresh challenge gains all included new pickups. The two blocks contributed 30 and 36. The centered raised recipe added 44, the two umbrella placements added 21 and one. The other five recipes had no completion change. First mechanisms were 29 vault, 13 lift, 13 fan and 11 flap. Thirteen rooms improved. Nobody lost a receipt, finish, third use, successful route or checkpoint against loop 02 in either population or clock.
* Common challenge recovered all 64 previously missed centered pickups and seven more on umbrella layouts. Another P3 on 374939, block 0, P6 making, received chalk four ticks later, still reached the roof at 3986 and used a flag at 4032 for a third credit and a finish at 4181. Common gains by first mechanism were 27 vault, 27 lift, 17 fan and one flap.
* Fresh ordinary gained three on 327813, block 0, P2 making. P1, P2 and P3 collected and finished using flap, fan and lift. Ordinary common gained none. On fresh challenge all 3,258 first-line starts and 3,020 finishes among them held. Shared ropes still select a path before the ascent.
* The first 12 rooms of common and each fresh block also ran at 120 seconds. Both recent versions finished 864/864 per common layout and 1,727/1,728 per fresh layout. These smaller, unchanged subsets cannot estimate late recovery on every 45-second course.

## Fairness and race order

The two route measures count races with distinct water or tool sequences within one second of first and races with independently verified opposite-pier landings among those close finishers. The opening gap is in strict opponents beaten.

| 45 seconds vs loop 02 | Coarse close races | Opposite piers | Opening gap | First to second change | Closest change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Common ordinary | 1,020 → 1,020 | 412 → 412 | 0.3924 → 0.3932 | +0.003 | −0.001 |
| Common challenge | 674 → 683 | 183 → 185 | 0.3116 → 0.3003 | −4.209 | −2.467 |
| Fresh ordinary | 2,129 → 2,130 | 900 → 901 | 0.3312 → 0.3329 | 0 | 0 |
| Fresh challenge | 1,430 → 1,433 | 456 → 462 | 0.3394 → 0.3381 | −0.705 | −0.431 |

Spacing changes are mean matched differences in ticks, with ties included. All 1,152 common and 2,304 fresh races matched except one additional ordinary fresh race with at least two finishers. On fresh challenge the strict gap changes were −0.617 and −0.388 ticks. All five common and three fresh coarse losses reappeared at the old leader's cutoff. The window moved earlier. Fresh challenge close-route changes were +0.130 [−0.043, 0.347] and +0.260 [0, 0.608] points. The opening gap changed −0.0013 [−0.0139, 0.0087] beats.

No new wipeouts. Rejections and pending requests held at 243 / 53 for fresh challenge and 241 / 66 for ordinary. There were 13 earlier and 35 later finishes among 13,012 prior fresh challenge finishers. The largest delay was ten ticks. The one new first tie, 312871 block 0 with P1 making, came from P4's pole vault. Contact stayed at 2419. P4 reached the roof six ticks later, tying P1 on 4216. Neither earned a beat against the other. On ordinary common 379989 P5's three bat vaults reached the roof six ticks later and each lost a beat, including one non-leading tie. The same three uses and receipt times held. No fresh ordinary paired finisher slowed.

Under 30 WPM, fresh challenge completions rose from 884 to 887 of 1,596 and ordinary held at 953. Slower racers lost 12 net challenge points as rivals improved. Fresh gains by seat were 15, 18, 8, 11, 7 and 7. P5's speed-rank-adjusted incremental beats were negative on common (−0.031) and fresh (−0.011, interval −0.022 to −0.001). Of 41 lost P5 comparisons on fresh, 40 involved newly finishing rivals. The absolute P5 residual changed sign between panels, from −0.136 common to +0.056 fresh. This warrants continued tracking. The replays show no systematic denial of access or new advantage in input order.

## Guard cases and outstanding losses

On 147731, block 0 with P2 making, P1 committed to lift at 2073. The [coarse cue probe](rising.md) could alternate. The loop 02 controller steered left and missed. The new controller used neutral only through the pickup at 2155, landed on 2217 and finished at 3869. The 301712 vault and lift finished at 3984 and 4024. The 81603 fan finished at 3889. The 140843 shared line still collected at 2190 and finished at 3864. The 240279 bounce collected at 2229 and finished at 3940. The immediate shared-line choices on 91918 and 185536 still missed. In separate screening a 12-tick rightward adjustment before Up recovered both on the same rival lines. QA owns the visible-input test.

Across 168 targeted ascent races on two clocks, 174 starts gained pickups and finishes. All earlier supply statuses held in 216 races, including 103175, 192467, 280874 and 134267. Seventeen earlier mill control matches retained 592 finishers. The earlier pier choices, deliberate release and credit recovery checks passed.

**Historical loss audit.** No previously credited pickup was lost against any release. The following deadline losses were already present in loop 02. P numbers start at one. Blocks start at zero. Each 120-second extension retained all six active racers and verified the 45-second prefix.

| Challenge profile | Block | Maker / racer | Loop 01 finish | Loop 03 extended finish | Observation |
| --- | ---: | --- | ---: | ---: | --- |
| 321104 | 1 | P4 / P6 | 5294 | 5415 | Earlier receipt, launch 121 ticks later |
| 367239 | 1 | P5 / P4 | 5346 | 5778 | Roof unchanged, late third use via snowboard |
| 357143 | 0 | P4 / P4 | 5357 | 5822 | Earlier roof, late cycle use |
| 357143 | 1 | P6 / P4 | 5367 | 5455 | Same launch, roof 88 ticks later |
| 371355 | 0 | P2 / P6 | 4813 | 5653 | Same roof, late bicycle use |
| 371355 | 1 | P5 / P4 | 5311 | 6098 | Same roof, late use |

Five of the six were also losses against original. P6 on 371355 already missed in original. Two further losses against original alone persisted at 120 seconds, both inherited from loop 01. On common challenge 390929 block 1 P4 maker stalled on two uses after sail. On fresh ordinary 338945 block 0 with P4 making, P3 reached the roof on 4152. The same parachute was accepted on 4800 across builds. Original earned the use and finished at 4992. All later releases stopped at two uses. Fresh challenge 318809 block 1 P1 making, P2 never drafted a third item in any version.

**Next experiment.** Challenge the value of earlier personal-use opportunities against racing directly to the summit. The fresh challenge still has 678 misses after a receipt. Of the extended exceptions on 386005, four different racers reached the summit with an accepted sail and only two uses even at 120 seconds. A claim or an equipped item does not establish use. Keep all players active and test real eligibility, available space and the cost of earning credit. Separate ordinary time pressure from failures that persist with the longer clock.

## Reproduction and retained attempts

The [compact archive](panels.json.gz) contains 26 comparisons, block and pooled estimates, route and seat checks, loss ledgers, longer replays, controls and matching fingerprints. SHA-256 is `116797c28d9be7f2af70f958f35de2da654bad6137f9ce4fff429293e77b49bf`. Raw records are under `C:\Projects\GTFM-level-evidence\loop-03-panels`. The common baselines for original and loop 01 remain under `loop-02-panels`. A preliminary `f250fe4` common challenge and named replays are retained separately. The first named launch observer failed before results because its racer variable was outside the CPU branch. The corrected observer reads the shared seat index. No failed run contributed a race. The 32 exploratory input schedules on earlier layouts are under `screen-1`.

The frozen candidate is `3c4146f`. Later `db80b12` only clears a stale empty prompt and moves item labels. All 168 focused races on both clocks have identical full match fingerprints after excluding wall-clock intervals. It did not require another fresh sample.

Use a separate clean source checkout with installed lockfile dependencies per revision. Copy the study scripts and analysis modules from this revision for earlier checkouts. The following are examples from those checkouts. Each output directory must be new.

```powershell
node scripts/level-study/panels.mjs $candidateCommon 3c4146f 4624 576 0 common challenge
node scripts/level-study/panels.mjs $candidate576 3c4146f 4624 576 0 fresh challenge
node scripts/level-study/panels.mjs $candidate672 3c4146f 4624 672 0 fresh challenge
node scripts/level-analysis-supplies.mjs $beforeCommon $candidateCommon common challenge $commonReport
node scripts/level-analysis-combined.mjs $before576 $before672 $candidate576 $candidate672 challenge $freshReport
node scripts/level-study/supply-cases.mjs $rise 3c4146f 4623 rise
node scripts/level-study/supply-cases.mjs $supplies 3c4146f 4623
node scripts/level-study/supply-cases.mjs $extended 3c4146f 4623 $blockReport
node scripts/level-study/cases.mjs $loop01 $mill 4623
node scripts/level-study/checkcases.mjs $previousMill $mill $oldCasesJson supply
node scripts/level-study/rise-receipts.mjs $panelsDirectory $outputGzip 3c4146f db80b12
```

Repeat with `standard` and each earlier revision. Use `report-<before>-<candidate>-<common|fresh>-<standard|challenge>` under the panel directory, raw directories `<revision>-<common|fresh576|fresh672>-<scope>`, `rise-<revision>`, `cases-<revision>` and `old-cases.json`. The longer challenge exceptions use `losses-3c4146f-common` against original and `losses-3c4146f-fresh576` and `losses-3c4146f-fresh672` against loop 01. The [receipt script](../../../scripts/level-study/rise-receipts.mjs) checks every referenced digest and reconstructs the one-sided bounds from the same room draws. Rebuilding raw runs on another machine changes clock and raw archive hashes. Compare normalized gameplay fingerprints.
