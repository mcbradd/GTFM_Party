# Loop 02 · Reading and comparing the evidence

The [release comparison](panels.md) covers the three game revisions, every lost finish and the remaining placement and timing cases. The [paired receipts](panels.json.gz) include the two cohorts and both clocks.

The [protocol](protocol.md) was frozen at `1fcd1da`. Discovery uses the six-racer host at `8cb3f26` and the [release](https://github.com/mcbradd/GTFM_Party/commit/6515e701331f46fb97940c3d0ab8874729877351) game source. The [launch diagnostic](launch.md) has its own [preregistered controls](launch-protocol.md) and time record.

## Reconstruct discovery

Use the reporting checkout with Node 24. The CLI reads gzip files under `levels/`. Gameplay fingerprints omit machine-specific wall timing only. The analyzer recomputes the first-loop screens, all pairwise leaders and verdicts, assignment balance, personal contacts, finishes and all six scores from raw starts. `sample` stops after the most recent complete level. `archive` requires terminal records and the full hour.

~~~powershell
$raw = 'C:\Projects\GTFM-level-evidence\loop-02'
$archive = 'docs/level-design/loop-02/evidence'
node scripts/level-analysis-contact.mjs sample $raw
node scripts/level-analysis-contact.mjs summary $raw
node scripts/level-analysis-contact.mjs archive $raw $archive
node scripts/level-analysis.mjs records $archive 280874
~~~

Write archives only to new directories. To replay, use a separate checkout at the recorded host revision with npm ci and Playwright Chromium. Set `$prior` to the first-loop directory containing `events.jsonl`. A byte-for-byte decompression of the [first journal](../loop-01/evidence/events.jsonl.gz) works. Use seed 1860053620 and the desired prefix count, up to the archived level count. Return to the reporting checkout to compare gameplay. A prefix only verifies those cases.

~~~powershell
node scripts/level-study/contact-run.mjs --out $replay --previous $prior --port 4566 --seed 1860053620 --count 17
node scripts/level-analysis-contact.mjs replay $replay $archive
~~~

The compressed event journal retains every prediction, trial, judgment and raw trace digest. `summary.json.gz` separates all rooms from those triggering treatments. Role order is normal, direct, late. A mixed-field improvement relative to `stock` compares the **whole field**, including unaffected assignments. `screenedComparisons` uses each entrant's observations across all three rotations of qualifying rooms. Competitors’ assigned strategies rotate as well. A paired difference cannot establish a pure individual effect without interactions.

For exploratory location counts, group the first physical bag center as left, middle or right of x 3080 with a 32-unit half-width (18 for the bag and 14 for the racer). This is a descriptive bin, **never** a replacement for the game's contact test. An observed launch and receipt on the same step are separate from a receipt known before the press. The host's recorded end-of-step count includes same-step pickups. The analyzer splits those out. The roof measure uses the original top checkpoint. Stage labels identify the last observed checkpoint and credit state. They do not prove why a race ended there.

## Compare a frozen candidate

Use identical collection scripts for all three revisions. Keep separate roots for the original courses and the challenge set. The proposed challenge schedule assigns recipe `index % 8` in original panel generation order, twelve rooms per recipe at 45 seconds. The first twelve reuse the longer timer. Keep the maker objectives, original opening policies and ordinary production movements. The competing experimental steering routines must stay disabled. Final acceptance follows the signed spec.

Run the wrapper once for each baseline, cohort and scope, each time with a new receipts directory. Use `common` or `fresh` and `standard` or `challenge`.

~~~powershell
node scripts/level-analysis-supplies.mjs $original $candidate common standard $standardReceipts
node scripts/level-analysis-supplies.mjs $exposedOriginal $exposedCandidate common challenge $challengeReceipts
~~~

This invokes the [existing comparison](../../../scripts/level-study/compare.mjs) for both timer settings and retains its gameplay fingerprints, room-paired estimates, signed spatial measure, places, ties, scores and exceptions. It then checks layout identity and adds `*-supplies.json` and `*-supplies.json.gz` with the complete paired physical and scoring outcomes. Keep the two exposures, two timers and revisited versus unseen panels separate. Counts conditioned on the original failure stage help locate exceptions and cannot replace the primary estimate.
