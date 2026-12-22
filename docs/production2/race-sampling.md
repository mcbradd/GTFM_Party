# Six CPU racers and shared word claims

> These samples describe earlier courses and claim rules. For current generated races follow the [landscape](landscape.md), [timing and results](scoring.md) and [online proof](verification.md). Measure actual paths and successful finishes. A six-finisher sample does not make six finishes mandatory.

For the current tower use the [Photo 1 checks](photo-1.md). Count actual landings and powered motion after the first launch. Early jumps at the river cannot identify an upper route.

## Historical family and course refactor

Issue #3 covers the host claims in `words.ts` and `raceFamilies.ts`, inherited vehicle traits in `transport.ts`, ownership and movement in `river.ts`, generated approaches in `terrain.ts` and CPU choices in `raceChoices.ts` and `party.ts`. The host orders builds as before. A placement must succeed before it consumes its claims. The planner groups the resolved phrases by primary action and checks every claim again at build time. A hybrid can consume several families. Equipment slots still govern replacement on a single racer.

Each match shuffles the family order and rotates which families get first pick each round. Speech counts weight the initial order of siblings. Later turns rotate the words. This trades a closer match to ordinary speech for less repetition. The second channel varies in width. One racer plans to use the built-in tower fixtures without a personal ascent kit. Every upper gallery offers two physical approaches. The six racers aim for different sequences of those approaches, independent of build order. Missed placements, collisions and shared ropes can change what they actually use.

| Six-CPU sample | Finishes | Races with six distinct upper routes | Most frequent exact build | Distinct normalized names |
| --- | ---: | ---: | --- | ---: |
| 8e60af4, match index 0 | 600/600 | 0/100 | equip fan, 88 | 93 |
| Refactor, same seeds | 600/600 | 95/100 | equip anchor, 41 | 104 |
| Refactor, match index 40 | 600/600 | 99/100 | equip brake, 38 | 104 |

The sampler records the ascent state 140 units above each gallery floor. The route comparison omits the opening ascent, where most single-use kits fire. Unassisted ballistic motion is grouped with springs. The baseline used the same sampling instrumentation. All six remaining races in the two new samples had five distinct upper routes. Both batches had zero overlapping claims among racer builds. All six CPUs built on tick zero in every race. The host rotates priority within the tick so racers can leave together. The most common winning family appeared on 24 winning racers in the first batch and 27 in the second. Several families contribute to each finish. Ties count each winner. These observations measure variety and outcomes, not universal strategy balance or enjoyment.

Use the reproduction commands below with tags `final` and `holdout`. The online workflow separately checks real host ordering, conflicts, finish times and seed changes with six clients.

## Earlier sampling

The previous Demo (7395d8d) created 700 tether-family items in 100 races, including zip lines. Every racer had a climbing kit. The revised host reserves all the requested nouns, modifiers and functional families together, including equipment in containers. Removing or consuming the item leaves the claim in force. Sharing one creation remains legal.

## Results

Each row covers 100 races with six seats. The first batches repeat the same seeds. The last batch starts at match index 40. Names count distinct normalized phrases. Used counts a creator's builds that earned game assist credit, once per build. This can include equipping a pickup. The raw action list also records use of other racers' creations.

| Policy | Finishes | Built | Used | Names | Distance for builds |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previous Demo | 600 | 2000 | 2000 | 26 | unavailable |
| Uniform exploration | 411 | 1959 | 1619 | 106 | unavailable |
| Square root of phrase frequencies after movement fixes | 600 | 1813 | 1803 | 102 | 27.5% |
| Direct phrase frequencies | 600 | 1808 | 1802 | 93 | 7.1% |
| Rotate two families and vary crossings | 580 | 1826 | 1813 | 94 | 20.7% |
| Rotate one family | 599 | 1820 | 1810 | 90 | 16.4% |
| Route tuning | 600 | 1812 | 1809 | 93 | 10.9% |
| With shared ropes and single-use tools | 600 | 1808 | 1807 | 93 | 11.1% |
| New seeds | 600 | 1808 | 1805 | 91 | 13.0% |

Direct weighting still produced boats and ground vehicles in every race. The final version sometimes deprioritizes one family, varies launch points and lets a racer who misses a ride switch to swimming gear. No duplicate claims appeared in either final sample. Tethers, boats and fans appeared in 12, 88 and 90 races respectively, then 15, 92 and 91 on new seeds. Frequent choices remain frequent. No family appeared in every race.

## What the comparison measures

[ISIP Switchboard transcripts](https://www.isip.piconepress.com/projects/switchboard/releases/switchboard_word_alignments.tar.gz) supplied 2,847,507 alphabetic tokens. Count exact lowercase words and adjacent pairs within an utterance, ignoring command prefixes like equip. Add one to every phrase count so unfamiliar tools still have a chance. For each successful build, normalize these counts across the CPU's word-legal candidates for its current task before applying route preferences. Sum the resulting probabilities to get expected builds.

Distance is half the sum of absolute differences between normalized observed and expected shares (total variation). For credited uses it was 11.1% and 13.0%. Equal probability across the same candidate lists would give expected distances of 52.4% and 53.1%. This measures the vocabulary of feasible CPU plans. It cannot estimate unrestricted human preferences, distinguish senses of a word or show that all tools are equally competitive.

## Reproduce

Run from the repository root after installing dependencies and Playwright Chromium. The sampling build instruments Demo in an isolated output directory. It skips drawing and inter-round waits, advances two 120 Hz ticks per accelerated frame and records a miss at 60 simulated seconds. The normal-speed comparison retains the browser frame clock. All six rounds during route tuning matched exactly on recorded builds, assist credits, actions and finish ticks. The 100-race simulation took 11.3 seconds after startup for 2,791 seconds of simulated racing across four workers.

```powershell
$env:PARITY = '6'
node scripts/race-sample.mjs final 100 0
Remove-Item Env:PARITY
node scripts/race-sample.mjs holdout 100 40
$env:STRICT = '1'
node scripts/race-report.mjs final holdout
```

Find per-race JSON lines, replay evidence and aggregate counts under `test-results/races`. To regenerate the checked-in counts, run `python scripts/spoken-counts.py path/to/switchboard_word_alignments.tar.gz` with archive SHA-256 `7bbc4dd5edc82b000078a028cc0a7f705e764da17cdf5027fe7888907578b106`.

## Final sample by phrase

| Phrase | Expected | Built | Used |
| --- | ---: | ---: | ---: |
| car | 104.76 | 81 | 81 |
| fan | 100.19 | 88 | 88 |
| spring | 92.80 | 81 | 81 |
| board | 84.67 | 80 | 80 |
| boat | 81.19 | 67 | 67 |
| suit | 80.44 | 77 | 77 |
| stick | 76.72 | 80 | 80 |
| shoes | 68.55 | 61 | 61 |
| ski | 64.24 | 76 | 76 |
| football | 59.34 | 42 | 42 |
| pump | 55.54 | 49 | 49 |
| bike | 52.68 | 50 | 50 |
| wheel | 48.16 | 49 | 49 |
| ball | 38.57 | 25 | 25 |
| brake | 36.24 | 54 | 54 |
| road | 35.51 | 27 | 27 |
| steps | 34.06 | 38 | 38 |
| basketball | 33.94 | 22 | 22 |
| tank | 30.52 | 32 | 32 |
| hose | 26.95 | 30 | 30 |
| wing | 25.95 | 39 | 39 |
| bicycle | 23.51 | 22 | 22 |
| flag | 21.57 | 28 | 28 |
| sail | 20.87 | 16 | 16 |
| tire | 20.01 | 12 | 12 |
| gloves | 18.29 | 22 | 22 |
| sheet | 18.09 | 21 | 21 |
| barrel | 17.77 | 17 | 17 |
| stairs | 17.37 | 22 | 22 |
| ring | 17.11 | 13 | 13 |
| milk | 15.27 | 10 | 10 |
| tube | 14.48 | 19 | 19 |
| bread | 14.14 | 17 | 17 |
| cheese | 13.97 | 12 | 12 |
| jet | 13.65 | 17 | 17 |
| ship | 13.41 | 16 | 16 |
| balloon | 13.40 | 20 | 20 |
| balloons | 13.40 | 13 | 13 |
| spoon | 12.83 | 16 | 16 |
| blanket | 11.83 | 14 | 14 |
| cycle | 11.75 | 16 | 16 |
| roller | 11.26 | 13 | 13 |
| paddle | 11.22 | 18 | 18 |
| claws | 10.97 | 7 | 7 |
| ladder | 10.69 | 25 | 25 |
| truck | 10.64 | 7 | 7 |
| boots | 10.36 | 9 | 9 |
| pizza | 10.07 | 5 | 5 |
| umbrella | 10.04 | 17 | 17 |
| wings | 9.82 | 11 | 11 |
| shoe | 8.88 | 6 | 6 |
| snorkel | 8.45 | 16 | 16 |
| apple | 8.12 | 12 | 12 |
| bat | 7.95 | 11 | 11 |
| coffee | 7.80 | 7 | 7 |
| rocket | 7.44 | 9 | 9 |
| anchor | 7.07 | 10 | 10 |
| train | 6.52 | 2 | 2 |
| glove | 6.10 | 8 | 8 |
| bridge | 6.04 | 14 | 14 |
| canoe | 5.96 | 4 | 4 |
| sneakers | 5.42 | 8 | 8 |
| pole | 5.17 | 4 | 4 |
| mask | 5.07 | 9 | 9 |
| orange | 4.87 | 4 | 4 |
| bus | 4.37 | 5 | 5 |
| tea | 4.06 | 6 | 6 |
| skis | 3.93 | 4 | 4 |
| goggles | 3.38 | 5 | 5 |
| parachute | 2.51 | 6 | 6 |
| beam | 2.50 | 3 | 3 |
| sandwich | 2.44 | 3 | 3 |
| feather | 2.16 | 4 | 4 |
| trampoline | 2.11 | 7 | 7 |
| banana | 1.95 | 1 | 1 |
| platform | 1.92 | 3 | 3 |
| surfboard | 1.85 | 2 | 2 |
| swimsuit | 1.73 | 1 | 1 |
| fins | 1.73 | 3 | 3 |
| oar | 1.60 | 2 | 2 |
| zip line | 1.57 | 4 | 3 |
| plank | 1.53 | 1 | 1 |
| raft | 1.49 | 0 | 0 |
| harpoon | 1.31 | 0 | 0 |
| rope gun | 1.31 | 0 | 0 |
| pitons | 1.31 | 1 | 1 |
| climbing claws | 1.31 | 4 | 4 |
| grappling hook | 1.31 | 3 | 3 |
| jetpack | 1.24 | 3 | 3 |
| skates | 0.93 | 3 | 3 |
| flippers | 0.86 | 1 | 1 |
| water gun | 0.82 | 0 | 0 |
| kayak | 0.74 | 1 | 1 |
| snowboard | 0.66 | 0 | 0 |
| tyre | 0.63 | 0 | 0 |
| runway | 0.44 | 0 | 0 |
| propeller | 0.41 | 1 | 1 |
| windmill | 0.41 | 1 | 1 |
| broom | 0.40 | 0 | 0 |
| soccer ball | 0.37 | 1 | 1 |
| speedboat | 0.37 | 0 | 0 |
| pogo stick | 0.35 | 2 | 2 |
| railway | 0.15 | 0 | 0 |
| tree trunk | 0.15 | 0 | 0 |
