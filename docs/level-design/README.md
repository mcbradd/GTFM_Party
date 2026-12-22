# Six-player level experiments

[Issue #3](https://github.com/mcbradd/GTFM_Party/issues/3) covers this prototype. The bare-terrain study below examines whether six racers can use competing routes on one generated course.

Both products use the [shared environment and course tools](shared-system.md).

## Current decision

[Starting terrain decision and developer guide](terrain-04/closeout.md) retains live v7.
[Terrain 04](terrain-04/replay.md) records the independent confirmation and
[registered rules](terrain-04/protocol.md). The tower trial failed the persistent
stall safeguard. Earlier studies remain available below.

## Bare starting terrain · Six-CPU Demo

The active study uses the system-generated empty course with six stock computer
racers, both timers off and no maker, building phase, pre-placed props or
objectives. Ordinary in-race creation and the natural finish remain enabled.
The live terrain is `7c6144c`. These experiments study physical access, pace,
water and stalls. They do not measure human enjoyment or online delivery.

| Study | Decision and evidence |
| --- | --- |
| Terrain 01 | [Rejected v9 closeout](terrain-01/closeout.md) · [Replay](terrain-01/replay.md) · [Local v9 patch](terrain-01/trial-v9.patch) |
| Terrain 02 | [Held v10 evidence](terrain-02/acceptance.md) · [Comparator adjudication](terrain-02/adjudication.md) · [Replay](terrain-02/replay.md) · [Local v10 patch](terrain-02/acceptance/trial-v10.patch) |
| Terrain 03 | [Cross-build comparison and decision](terrain-03/comparison.md) · [Discovery findings](terrain-03/findings.md) · [Protocol](terrain-03/protocol.md) · [Diagnostic spec](terrain-03/spec-v2.md) · [Replay](terrain-03/replay.md) · [Local diagnostic v11 patch](terrain-03/evidence/trial-v11.patch) |
| Terrain 04 | [Final decision and developer guide](terrain-04/closeout.md) · [Independent design verdict](terrain-04/reviews/designer-verdict.md) · [Replay](terrain-04/replay.md) |

On the same 168 rooms, original, live and tower candidate had 390, 577 and
626 fixed-cutoff close turns out of 1,008. Full matches were 160, 161 and 160.
The tower failed the new persistent-stall guard. Retain live v7 and stop the
tested sequence. Earlier studies and their holds remain historical evidence.
The corrected moving-flag diagnostic normalized the verified +24 offset and
passed two complete local rehearsals. Rejected runtime changes remain offline.

## Historical starting-terrain studies

These studies remain historical context for the bare-terrain series above.
The public six-player match checks delivery separately. Earlier maker experiments
do not count toward the bare-terrain stopping rule.

| Study | Baseline | Evidence |
| --- | --- | --- |
| Initial 01 · Two ways up | [b2eb26d](https://github.com/mcbradd/GTFM_Party/commit/b2eb26d6eb43b889f1b44d43ecde6b391654ab06) | [Protocol](initial-01/protocol.md) · [Hypotheses](initial-01/hypotheses.md) · [Findings](initial-01/findings.md) · [Landing](initial-01/landing.md) · [Rotation](initial-01/rotation.md) · [Replay](initial-01/replay.md) |
| Initial 01 · Reviewed change | [1d54414](https://github.com/mcbradd/GTFM_Party/commit/1d5441485b857fd744ff17773bb796ac96810764) | [Spec](initial-01/spec-v2.md) · [Design](initial-01/reviews/designer-v2.md) · [Programming](initial-01/reviews/programmer-v2.md) · [Art](initial-01/reviews/artist-v2.md) · [Rendered courses](initial-01/reviews/artist-render.md) · [Wall access](initial-01/qa/wall.md) · [Compatibility](initial-01/qa/acceptance.md) · [Paired results](initial-01/acceptance.md) |
| Initial 02 · Inlet footing | [7c6144c](https://github.com/mcbradd/GTFM_Party/commit/7c6144c15a85e4c24368f471262357aeff13e4aa) | [Protocol](initial-02/protocol.md) · [Clearance](initial-02/clearance.md) · [Overhang](initial-02/overhang.md) · [Short extensions](initial-02/shorter.md) · [Profile family](initial-02/freight.md) · [Findings](initial-02/findings.md) · [First spec](initial-02/spec-v1.md) |
| Initial 02 · Review and evidence | [Revised spec](initial-02/spec-v2.md) | [Design](initial-02/reviews/designer-v1.md) · [Programming](initial-02/reviews/programmer-v1.md) · [Art](initial-02/reviews/artist-v1.md) · [Replay](initial-02/replay.md) · [Independent checks](initial-02/qa/README.md) |

## Earlier maker experiments

| Loop | Starting revision | Design and evidence |
| --- | --- | --- |
| 01 | [a8dddaf](https://github.com/mcbradd/GTFM_Party/commit/a8dddaf643a884286489020ef97e6d45395f59d0) | [Findings](loop-01/findings.md) · [Opening tactics](loop-01/protocol.md) · [Ascent tactics](loop-01/ascent.md) · [First-launch timing](loop-01/step-analysis.md) · [QA](loop-01/qa/README.md) |
| 01 · Mill approaches | [1b0ca4d](https://github.com/mcbradd/GTFM_Party/commit/1b0ca4d2fec46d5ab46f3c4ee0da85987244c714) | [Approved spec](loop-01/spec-v2.md) · [Design review](loop-01/reviews/designer-v2.md) · [Programming review](loop-01/reviews/programmer-v2.md) · [Art review](loop-01/reviews/artist-v2.md) · [Rendered cues](loop-01/reviews/artist-render.md) · [Player controls and replay](loop-01/qa/controls.md) · [Equipment and credit](loop-01/qa/guards/README.md) · [Paired results](loop-01/panels.md) |
| 02 · Access to shared chalk | [6515e70](https://github.com/mcbradd/GTFM_Party/commit/6515e701331f46fb97940c3d0ab8874729877351) | [Findings](loop-02/findings.md) · [Protocol](loop-02/protocol.md) · [Launch timing](loop-02/launch.md) · [QA](loop-02/qa/README.md) · [Replay](loop-02/README.md) |
| 02 · Placing and finding chalk | [bfdeee9](https://github.com/mcbradd/GTFM_Party/commit/bfdeee952fa5f27ebdf580ca983d2f79516e8a90) | [Approved spec](loop-02/spec-v2.md) · [Design review](loop-02/reviews/designer-v2.md) · [Programming review](loop-02/reviews/programmer-v2.md) · [Art review](loop-02/reviews/artist-v2.md) · [Rendered cues](loop-02/reviews/artist-render.md) · [Maker and player controls](loop-02/qa/controls.md) · [Contact and pursuit limits](loop-02/qa/guards.md) · [Paired results](loop-02/panels.md) |
| 03 · Raised chalk and first launches | [161b435](https://github.com/mcbradd/GTFM_Party/commit/161b4359ed8f94a21cdf9665f144409a8e0f8d23) | [Findings](loop-03/findings.md) · [Protocol](loop-03/protocol.md) · [After launch](loop-03/rising.md) · [QA](loop-03/qa/README.md) · [Comparison](loop-03/comparison.md) · [Replay](loop-03/README.md) |
| 03 · Steering during the first ascent | [db80b12](https://github.com/mcbradd/GTFM_Party/commit/db80b12d36dbddfca7eac9465a0a699292f97808) | [Approved spec](loop-03/spec-v2.md) · [Design review](loop-03/reviews/designer-v2.md) · [Programming review](loop-03/reviews/programmer-v2.md) · [Art review](loop-03/reviews/artist-v2.md) · [Rendered cues](loop-03/reviews/artist-render.md) · [Maker and player controls](loop-03/qa/players.md) · [Launch timing and multiplayer agreement](loop-03/qa/authority.md) · [Paired results](loop-03/panels.md) |

The simulation owner runs `scripts/level-study/` and writes append-only events and compressed race records outside the deployable game. The analysis owner maintains this directory and `scripts/level-analysis.mjs`. The shared interface is the profile ID, the ordered six-seat race records, arm and block labels, and the hypothesis and verdict events. Independent QA checks fidelity against the real game. Runtime changes require a reviewed spec, a separate owner and the [public six-client proof](../production2/verification.md). No change to scoring, inputs or the lobby is implied by an experimental control.

A recorded race is an automated observation. Calling a route readable or interesting is a design judgment. These runs cannot measure human enjoyment, typing or network behavior.

## Read and reproduce a study

Use the repository's Node version, npm ci and Playwright Chromium. Run commands from the checkout root. The example paths use the first loop. Each run and archive writes a **new** directory. Leave earlier evidence intact.

```powershell
$raw = 'C:\Projects\GTFM-level-evidence\loop-01'
$archive = 'docs/level-design/loop-01/evidence'
node scripts/level-analysis.mjs sample $raw
node scripts/level-analysis.mjs summary $raw
node scripts/level-analysis.mjs archive $raw $archive
```

The `sample` and `sample-steps` commands report through the last completed level and ignore any later work. Final summaries and archives require a terminal record, enough active time, matching record hashes and complete paired blocks. The analysis independently derives both dominance decisions and the six hypothesis outcomes from raw races. Independent QA covers host fidelity, clock accounting and scoring.

The archive stores the exact chronological event ledger in `events.jsonl.gz`. It includes every hypothesis, test observation, note, verdict and raw file digest. The index identifies the source, seed, settings, script hashes and gameplay fingerprints. Detailed traces remain in the local raw directory under `levels/<profile>.jsonl.gz`. Read an individual case or regenerate it from its profile.

```powershell
$profiles = Get-Content "$archive/profiles.json" -Raw | ConvertFrom-Json
$profile = $profiles[0]
node scripts/level-analysis.mjs records $archive $profile
New-Item -ItemType Directory -Force test-results | Out-Null
"[$profile]" | Set-Content test-results/replay.json
```

Run the production simulator at the archived revision. If working in another checkout, use absolute paths for the profile file and new output directory. For an archived benchmark, add `--baseline`. Use the timer recorded in the index. Pass the entire archived profile list to regenerate every case.

```powershell
node scripts/level-study/run.mjs --profiles test-results/replay.json --seconds 45 --out test-results/replay --port 4551
node scripts/level-analysis.mjs replay $archive test-results/replay
```

Use the analysis script from the reporting checkout for the second command. It checks the source tree and all supplied gameplay fingerprints. The fingerprint sorts arm and block order and omits only the machine-dependent wall timestamps and active intervals. The original raw digest still covers those fields. A single case establishes replay for that case alone.

## Compare two builds

Use identical profile files and timer settings on both revisions. Build each panel once. Reuse the common panel across all loops and allocate disjoint fresh offsets. Reserve later panels until the spec and implementation are frozen.

```powershell
node scripts/level-analysis.mjs panel 0 96 > test-results/common.json
node scripts/level-analysis.mjs panel 96 96 > test-results/fresh-01.json
node scripts/level-analysis.mjs panel 96 12 > test-results/long-01.json
node scripts/level-study/run.mjs --profiles test-results/fresh-01.json --baseline --seconds 45 --out test-results/before --port 4552
```

Repeat on the candidate in its own checkout, using another port and output path. Repeat for the common panel and the fixed 12-room subsets of both panels at 120 seconds. Compare each pair of output directories with `node scripts/level-analysis.mjs compare <before> <after>`.

The comparison refuses different timers, opening sets, layouts, seats, typing speeds or profile lists. It reports candidate minus reference, with 2,500 paired whole-room bootstrap resamples and a central 95% interval. Positive completion or close-route deltas and negative top-gap deltas point in the desired direction. Inspect changes in both directions, including outlier IDs. A zero interval on an unchanged sample cannot rule out rare effects elsewhere.

All ratios are fractions. The baseline belongs to all rooms. Each diagnostic effect compares only rooms with that intervention against their paired baseline. Both `slow` and `slowFinished` use all seats in the denominator. Divide the latter by the former for the finish rate among racers below 30 WPM. Speed ranks run from slowest to fastest. Winner counts include ties. `closeRoutes` requires two different realized routes finishing within one second of first. `topGap` uses mean strict opponents beaten. The protocol specifies the other conditions and controls.
