# Loop 03 · Reading the six-player evidence

The [discovery protocol](protocol.md) at `488ab57` was frozen before the timed host began at `b700085`. [Post-launch controls](rising-protocol.md) at `b4839ba` cover a [separate mechanism check](rising.md). [Panel size and spacing](comparison.md) at `f61cb71` fix the larger fresh sample before candidate comparison. All three use issue #3's simultaneous maker race. The control is the game released as `161b435`.

## Discovery records

Use the reporting checkout and Node 24. `sample` processes only complete levels. `archive` requires a complete hour and a **new** directory. The package includes an exact compressed event journal, the selected profiles, per-room gameplay fingerprints excluding wall timing and a compressed report. Each `level-complete` event holds the SHA-256 of its original file in the local `levels` directory. Matches within those files finish out of order. Always sort them by arm and block.

~~~powershell
$raw = 'C:\Projects\GTFM-level-evidence\loop-03'
$archive = 'docs/level-design/loop-03/evidence'
node scripts/level-analysis-flight.mjs sample $raw
node scripts/level-analysis-flight.mjs summary $raw
node scripts/level-analysis-flight.mjs archive $raw $newArchive
node scripts/level-analysis.mjs records $archive 240279
~~~

The analyzer checks the layout, assignments, scores, signed margins, hypothesis order and verdicts directly from the races. To reproduce a prefix, use the separate simulation checkout at `b700085` after `npm ci` and Playwright Chromium installation. Set `$prior` to the local loop 02 evidence root or reconstruct its two required inputs in a fresh folder from the preceding archive. The prior manifest contributes the revision and exclusion list. Its journal supplies the previous discovery rooms. Use the recorded seed and at most the archived profile count. Run the last command from the reporting checkout. A prefix verifies only those profiles.

~~~powershell
node -e 'const fs=require("fs"),z=require("zlib"),p=process.argv[1]+"/",a="docs/level-design/loop-02/evidence/";fs.mkdirSync(p);fs.copyFileSync(a+"index.json",p+"manifest.json");fs.writeFileSync(p+"events.jsonl",z.gunzipSync(fs.readFileSync(a+"events.jsonl.gz")))' $prior
node scripts/level-study/flight-run.mjs --out $replay --previous $prior --port 4572 --seed 3588448343 --count 111
node scripts/level-analysis-flight.mjs replay $replay $archive
~~~

Use `--workers 12 --active-seconds 3600` in place of `--count 111` to time a new full hour. Worker throughput changes how many rooms a timed run reaches. The original source and injected host are pinned by Git tree and instrumentation files. Raw script byte hashes can reflect Windows line endings. Gameplay fingerprints omit only `intervals` and `startedMs`.

## Reading contrasts

Role order is stock, vertical, intercept. `base` and `prior` use the ordinary approach on the original course and the independent eight-recipe challenge. `stock` uses it on the new elevated diagnostic. `trial` changes the mix of approaches on that diagnostic. Compare all randomized entrants before selecting any winners. The three rotations in `crossed` use only rooms with a qualifying contrast. They match the room, block, maker, seat, opening and speed. The rivals’ assignments also rotate. `normalVsStock` measures how a normal entrant fared against that new field.

* `sameLaunch` additionally requires the same first launch tick, position, tool and creator. That subset is descriptive. Launch itself can change after another racer intervenes.
* `fromStockLaunch` groups by the **original** departure. The "inside" group uses a nominal 32-unit half-width, the 18-unit bag plus 14-unit racer. Keep early receipts and lines separate. Actual receipt requires the game’s own eligible contact. A sampled minimum distance can occur after a landing and cannot substitute for a receipt.
* `assignedTicks` is the sum of sampled due-minus-start typing budgets for the assigned phrase even on rejected or pending drafts. `firstAsAssigned` compares the first actual ascent mechanism with that priority. The kit contrasts include every assignment, including unused preferences and shared launches.
* A repeated center mirror can satisfy its arithmetic test. `distinctMirrors` omits these repetitions for the transfer check. A tied first counts for every tied entrant. A race without a finisher has no winner.

Run the paired post-launch study from the separate `4274e64` checkout against the original raw evidence or a reproduced prefix of at least 111 rooms. It rechecks exact stock behavior on every selected layout, then records the requested steering separately. Output goes to another new local directory. The scripted cue never displays or measures a player response.

~~~powershell
node scripts/level-analysis-rising.mjs $raw $newDiagnostic 4573
~~~

## Comparing revisions

Follow the [panel collector](../loop-02/panels.md#controls-and-reproducibility) with the same scripts on all revisions. Use 96-room offsets 0 for common and 576 and 672 for fresh. Keep ordinary `standard` and original `challenge` layouts separate. Each invocation below compares one exposure on one ordered revision pair. Never inspect new fresh profiles before freezing the candidate. Use new output directories.

~~~powershell
node scripts/level-analysis-supplies.mjs $before0 $after0 common challenge $common
node scripts/level-analysis-spacing.mjs $common
node scripts/level-analysis-combined.mjs $before576 $before672 $after576 $after672 challenge $fresh
~~~

The combined command runs the normal per-block verifier, retaining both sets of exceptions under `576` and `672`. It recomputes the paired room intervals from all underlying records, then writes `45-combined.json` and `120-combined.json`. Do not average block intervals. The first twelve **rooms** of each block repeat all twelve races at the longer clock. A challenge recipe is fixed by the room’s original block index, including the longer timer.
