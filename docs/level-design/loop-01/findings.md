# Loop 01 findings

**The race offers two supports, yet every recorded second launch with chalk used the right one.** The six automated racers frequently finished close together with different tools. They converged on the same part of the mill. A faster ascent often came down to the distance between a landing and the next usable grip.

## What ran

The [protocol](protocol.md) and [ascent addition](ascent.md) were committed before the run. On December 21, 2026, the production host from study revision `8949e2f` ran 615 randomly drawn profiles in sequence. Each used one room seed, a generated course and a maker layout. Two balanced sets of six simultaneous races repeated that layout. Unlike a normal match this separated role from terrain. The optional 45-second timer made a miss explicit.

[Independent QA](qa/README.md) measured 3,601.091 seconds of active racing in 3,628.832 seconds overall. The hour contained 7,380 baseline races and 21,912 intervention races, totaling 175,752 racer starts. Discovery, the extended timer comparison and targeted QA use separate records. No holdout was used.

* The [index](evidence/index.json) records the generator seed, source tree, script fingerprints and deterministic race fingerprints. The [profile list](evidence/profiles.json) preserves draw order.
* The [event ledger](evidence/events.jsonl.gz) preserves predictions, paired tests, notes, verdicts and raw file hashes. The [reader and replay instructions](../README.md) cover each profile. Every level's results were recorded before moving on.
* The [summary](evidence/summary.json) and [timing breakdown](steps.json) were recomputed from the raw files. The independent decision calculation matched all 1,198 predictions. The [QA receipt](qa/hour.json) covers order, clock, scores and file integrity.

## Baseline

| Measure | Result |
| --- | ---: |
| Finished | 42,004 / 44,280 |
| Maker finished | 6,998 / 7,380 |
| Everyone finished | 5,407 races |
| Nobody finished | 1 race |
| Shared first | 419 races |
| At least two different channel or ascent sequences within a second of first | 6,778 races |
| First place with at least five chalk doses used | 7,807 / 7,807 winners including ties |
| Second launch with chalk from the right grip | 34,253 / 34,253 |

The mean gap between the best two openings on each course was 0.351 beaten opponents. The fastest typist averaged 3.84 opponents beaten and the slowest 0.38. By physical seat the means ranged from 2.45 to 2.51. Automated typing speed is a major confound. The distribution says nothing about a particular human player's skill.

On profile 103175, second block, maker P1, the host accepted P3's chalk at tick 1962. Nobody recorded contact with it and nobody reached the roof. All six finished in the other eleven races on that profile. A decision made only on an elevated chalk launch cannot explain the missing contact.

## Predictions

An opening qualified on 29 courses. Coffee led on 20, car on seven and fins on two. Observed first-ascent tactics qualified on 285 courses. The groups overlapped on 22 courses, leaving 323 with neither. All courses remain in the baseline. Results below concern the specified contrasts in the qualifying groups.

| Prediction | Held | Failed | Interpretation |
| --- | ---: | ---: | --- |
| H1, opening benefits from a wider or narrower basin | 0 | 29 | No opening met both predicted rank and bank-arrival changes. |
| H2, opening length shifts the lead | 19 | 10 | Equalizing first-draft cost often changed rank and early arrival together. |
| H3, waiting for chalk compresses the first launches | 214 | 71 | Waiting can erase an early approach advantage. |
| H4, compression favors the observed leader | 63 | 222 | Many fields compressed without rewarding that tactic as predicted. |
| H5, the leading kit keeps its advantage after reassignment | 86 | 199 | Assignment and actual use both matter. |
| H6, the mill bag beats a bag just beyond the first crossing | 207 | 78 | A favorable comparison between placements does not establish improvement over the original course. |

Preplacing the mill bag reduced completion by 1.24 percentage points and close races with distinct routes by 37.75 points against the same unmodified profiles. Early placement reduced completion by 22.80 points. A longer draft added 2.98 points of close races but delayed first place by 0.65 seconds. These tradeoffs argue against simply forcing a pickup or wait.

## Why step stood out

Of 153 observed step leaders, 69 survived both reassignment tests. The other retained leaders were bounce on 13 courses, vault on three and line on one. Among the 84 step failures, 16 missed only the actual-use threshold, 41 missed only the rank margin and 27 missed both.

In the [matched follow-up](step-analysis.md), 230 courses offered step in the crossed schedules. The 5,520 paired assignments included all substitutions and misses. The host accepted 5,462 step drafts and 4,433 first launches actually used step. A line went first in 1,061 cases. Step beat 0.738 more opponents on average but completed five fewer races. Below 30 WPM its mean advantage was −0.013 opponents. This comparison also changes rival assignments.

In 3,592 pairs with both assigned launches, six further chalk climbs, both finishes and takeoffs within two horizontal units, step took 24.9 extra ticks to type and launched 14.3 ticks later. It saved 34.0 ticks between launches and finished 17.4 ticks earlier. Among 271 pairs also starting on the same tick with identical other builds, step finished earlier in 269.

The step advantage over steered launchers was larger on leftward targets in 128 of 128 rooms with comparable cases on both sides, by 53.0 ticks on average between launches. Applying the same target labels to launchers without that steering yielded the same sign in 33 of 84 rooms and a difference of 0.7 ticks. These are post hoc associations. The trace shows launch positions and timing, not every point along the trajectory.

[QA's paired intervention](qa/README.md#does-a-forced-detour-favor-steps) found a partial cause. Moving toward the nearer legal pier reduced the left-targeted delay in all 24 selected rooms but lost two previously successful racers. A later decision after three earned credits kept all original finishes and added one. In 198 of 576 races, both supports produced finishers within a second of first, compared with zero originally. The original tool and water measure stayed at 522 races. The unguarded earlier lock also avoided losses, so a credit check has not been shown necessary. These selected cases cannot substitute for a fresh comparison.

## What time limits conceal

The [extended run](extended/summary.json) repeated the [first 48 profiles](extended/profiles.json) with a 120-second timer. [Paired outcomes](extended/sensitivity.json) show 3,323 of 3,456 finished by 45 seconds, 130 later and three missed both windows. All 19 late makers finished. Of the 130 late finishes, 126 came from racers below 30 WPM.

The three persistent misses on 165103, 243839 and 80849 reached the summit with two of three earned uses. [Independent recovery probes](qa/README.md#three-arrivals-short-of-finish-credit) found a route back. The racers dropped through the upper ledges and actually used ground equipment on the deck. All three finished under the long timer. Two could do so under the short timer. No rival's result changed in the long probes. Waiting alone failed.

The observations support investigating the visible choice of grip and the last opportunity for ground equipment. They provide no human preference estimate, proof of network agreement or evidence of a plateau. This is the first cycle.
