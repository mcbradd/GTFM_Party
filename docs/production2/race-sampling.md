# Six CPU racers and shared word claims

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
| Final | 600 | 1812 | 1809 | 93 | 10.9% |
| New seeds | 600 | 1808 | 1804 | 91 | 12.9% |

Direct weighting still produced boats and ground vehicles in every race. The final version sometimes deprioritizes one family, varies launch points and lets a racer who misses a ride switch to swimming gear. No duplicate claims appeared in either final sample. Tethers, boats and fans appeared in 11, 89 and 90 races respectively, then 16, 92 and 91 on new seeds. Frequent choices remain frequent. No family appeared in every race.

## What the comparison measures

[ISIP Switchboard transcripts](https://www.isip.piconepress.com/projects/switchboard/releases/switchboard_word_alignments.tar.gz) supplied 2,847,507 alphabetic tokens. Count exact lowercase words and adjacent pairs within an utterance, ignoring command prefixes like equip. Add one to every phrase count so unfamiliar tools still have a chance. For each successful build, normalize these counts across the CPU's word-legal candidates for its current task before applying route preferences. Sum the resulting probabilities to get expected builds.

Distance is half the sum of absolute differences between normalized observed and expected shares (total variation). For credited uses it was 10.8% and 12.9%. Equal probability across the same candidate lists would give expected distances of 52.4% and 53.0%. This measures the vocabulary of feasible CPU plans. It cannot estimate unrestricted human preferences, distinguish senses of a word or show that all tools are equally competitive.

## Reproduce

Run from the repository root after installing dependencies and Playwright Chromium. The sampling build instruments Demo in an isolated output directory. It skips drawing and inter-round waits, advances two 120 Hz ticks per accelerated frame and records a miss at 60 simulated seconds. The normal-speed comparison retains the browser frame clock. All six rounds of the first seed matched exactly on recorded builds, assist credits, actions and finish ticks. The 100-race simulation took 13.1 seconds after startup for 2,573 seconds of simulated racing across four workers.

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
| fan | 104.43 | 89 | 89 |
| spring | 92.39 | 82 | 82 |
| board | 86.78 | 80 | 80 |
| boat | 81.74 | 67 | 67 |
| suit | 78.53 | 78 | 78 |
| stick | 77.95 | 82 | 82 |
| shoes | 68.14 | 61 | 61 |
| ski | 64.25 | 76 | 76 |
| football | 57.87 | 44 | 44 |
| pump | 55.83 | 50 | 50 |
| bike | 53.17 | 50 | 50 |
| wheel | 47.93 | 49 | 49 |
| ball | 37.62 | 23 | 23 |
| brake | 36.39 | 53 | 53 |
| road | 35.51 | 27 | 27 |
| steps | 33.50 | 38 | 38 |
| basketball | 33.10 | 22 | 22 |
| tank | 31.05 | 33 | 33 |
| hose | 27.10 | 29 | 29 |
| wing | 25.73 | 40 | 40 |
| bicycle | 23.72 | 22 | 22 |
| flag | 21.57 | 28 | 28 |
| sail | 20.87 | 16 | 16 |
| tire | 19.92 | 12 | 12 |
| gloves | 18.25 | 23 | 23 |
| sheet | 18.09 | 21 | 21 |
| barrel | 18.03 | 18 | 18 |
| ring | 17.37 | 13 | 13 |
| stairs | 17.08 | 20 | 20 |
| milk | 15.28 | 10 | 10 |
| tube | 14.69 | 17 | 17 |
| bread | 14.14 | 17 | 17 |
| cheese | 13.98 | 12 | 12 |
| jet | 13.60 | 16 | 16 |
| ship | 13.50 | 16 | 16 |
| spoon | 13.29 | 19 | 19 |
| balloon | 13.11 | 21 | 21 |
| balloons | 13.11 | 14 | 14 |
| cycle | 11.86 | 16 | 16 |
| blanket | 11.83 | 14 | 14 |
| paddle | 11.63 | 19 | 19 |
| roller | 11.20 | 13 | 13 |
| claws | 10.95 | 9 | 9 |
| truck | 10.64 | 7 | 7 |
| ladder | 10.51 | 25 | 25 |
| boots | 10.29 | 9 | 9 |
| pizza | 10.08 | 5 | 5 |
| umbrella | 10.05 | 18 | 18 |
| wings | 9.72 | 10 | 10 |
| shoe | 8.82 | 6 | 6 |
| snorkel | 8.71 | 15 | 15 |
| apple | 8.13 | 12 | 12 |
| bat | 8.08 | 8 | 8 |
| coffee | 7.80 | 7 | 7 |
| rocket | 7.42 | 10 | 10 |
| anchor | 7.10 | 11 | 11 |
| train | 6.52 | 2 | 2 |
| glove | 6.08 | 7 | 7 |
| bridge | 6.04 | 14 | 14 |
| canoe | 6.00 | 4 | 4 |
| sneakers | 5.39 | 8 | 8 |
| pole | 5.25 | 3 | 3 |
| mask | 5.22 | 9 | 9 |
| orange | 4.88 | 4 | 4 |
| bus | 4.37 | 5 | 5 |
| tea | 4.06 | 6 | 6 |
| skis | 3.93 | 4 | 4 |
| goggles | 3.48 | 5 | 5 |
| parachute | 2.51 | 6 | 6 |
| beam | 2.50 | 3 | 3 |
| sandwich | 2.44 | 3 | 3 |
| feather | 2.14 | 5 | 5 |
| trampoline | 2.10 | 6 | 6 |
| banana | 1.95 | 1 | 1 |
| platform | 1.92 | 3 | 3 |
| surfboard | 1.90 | 2 | 2 |
| swimsuit | 1.69 | 1 | 1 |
| fins | 1.69 | 2 | 2 |
| oar | 1.66 | 2 | 2 |
| zip line | 1.57 | 4 | 1 |
| plank | 1.56 | 1 | 1 |
| raft | 1.50 | 1 | 1 |
| harpoon | 1.30 | 0 | 0 |
| rope gun | 1.30 | 0 | 0 |
| pitons | 1.30 | 1 | 1 |
| climbing claws | 1.30 | 4 | 4 |
| grappling hook | 1.30 | 2 | 2 |
| jetpack | 1.24 | 2 | 2 |
| skates | 0.93 | 3 | 3 |
| flippers | 0.84 | 1 | 1 |
| water gun | 0.82 | 0 | 0 |
| kayak | 0.74 | 1 | 1 |
| snowboard | 0.66 | 0 | 0 |
| tyre | 0.62 | 0 | 0 |
| runway | 0.44 | 0 | 0 |
| propeller | 0.43 | 0 | 0 |
| windmill | 0.43 | 1 | 1 |
| broom | 0.40 | 0 | 0 |
| speedboat | 0.37 | 0 | 0 |
| soccer ball | 0.36 | 1 | 1 |
| pogo stick | 0.35 | 2 | 2 |
| railway | 0.15 | 0 | 0 |
| tree trunk | 0.15 | 0 | 0 |
