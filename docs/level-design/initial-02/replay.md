# Replaying the first inlet study

Issue [#3](https://github.com/mcbradd/GTFM_Party/issues/3) requires all six racers to clear a contested departure so an untimed match can score and rotate its maker. The [plan](protocol.md) defines the cohorts and tests. [Freight](freight.md) is the last preregistered diagnostic.

## Reproduce the paired courses

Use a clean checkout of `cb1b586`, which includes all these generator probes on the exact source tree `6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95` from `7c6144c`. The original host used Node 24.16.0 and Playwright 1.66.1. Choose a free port and a new output directory. These transforms apply only to this source revision. A later release comparison should run its ordinary `control` with the same room draws.

```powershell
npm ci
npx playwright install chromium
$root = New-Item -ItemType Directory -Path 'test-results/inlet-replay'
$main = (node scripts/level-analysis-demo-draw.mjs discovery 3 3 | ConvertFrom-Json).discovery
$extra = (node scripts/level-analysis-demo-draw.mjs discovery 6 6 | ConvertFrom-Json).discovery
$old = 48116,47611,48012,42812
$pressure = 8801,23342,30974
$env:DEMO_SHORE = '1'
$env:DEMO_WINDOW = '0'
$env:DEMO_INLET = '0'
function Invoke-InletReplay($folder, $arm, $rooms, $limit = 14400) {
    node scripts/level-study/demo.mjs (Join-Path $root $folder) 4660 ($rooms -join ',') $arm $limit 7
    if ($LASTEXITCODE) { throw "Replay failed for $folder" }
}
foreach ($arm in 'control','sill16','sill32','start75','start105','start165','wide16','wide32','cap12','cap1','lip12','cap4','cap8','freight') {
    Invoke-InletReplay $arm $arm $main
    Invoke-InletReplay "$arm-regression" $arm $old
    if ($arm -in 'control','freight') {
        Invoke-InletReplay "$arm-extra" $arm $extra
    } else {
        Invoke-InletReplay "$arm-pressure" $arm $pressure
    }
}
```

The pressure rooms are three of the 42 extra rooms. Repeated arms, larger observation windows and exact reruns never add independent draws. The historical four are separate. The [observer](../../../scripts/level-study/demo.mjs) fixes the room draw and clicks Demo on a fresh page. It skips rendering and shortens the result display. The ordinary six CPUs share an untimed 120 Hz race. Live word selection, corrections, movement, claims, physical credit, automatic templates and scores run normally. Every completed round checks personal credits, finish ticks, points including the maker bonus, and accumulated totals. On an incomplete observation the score and totals stay null and the next turn never starts.

## Diagnose stalls and channel tools

Continue in the same shell. A 57,600-step observation runs the entire room again through the same prefixes. The separate historical check used a checkout of `2875963` with original `b2eb26d` source. Its command in that checkout was `node scripts/level-study/demo.mjs <new-folder> 4660 23342,30974,48116,17598,18536 control 14400 5`.

```powershell
Invoke-InletReplay control-long control (17598,19855) 57600
Invoke-InletReplay control-extra-long control 18536 57600
$env:DEMO_INLET = '1'
Invoke-InletReplay sill16-long sill16 (17140,28647,1182,48116) 57600
Invoke-InletReplay sill32-long sill32 (17598,29968,48116) 57600
Invoke-InletReplay start75-long start75 (28647,42812) 57600
Invoke-InletReplay wide16-long wide16 (17140,28647,1182,48116,23342) 57600
Invoke-InletReplay wide32-long wide32 (17598,29968,48116,30974) 57600
Invoke-InletReplay freight-long freight (48116,17598,18536,47611,48012) 57600
$env:DEMO_WINDOW = '12'
$env:DEMO_INLET = '0'
Invoke-InletReplay control-window control ($main + $old + $pressure)
$env:DEMO_INLET = '1'
foreach ($arm in 'control','cap1','cap4','cap8','cap12','lip12') {
    Invoke-InletReplay "$arm-ray" $arm (48116,20263,22108) 57600
}
```

* `draws[].placed` records the accepted position. For a fixed piece reaching the inlet, `pressure` contains all six body centers and remaining jump grace at acceptance. `supports` records physical standing or riding by name, owner, first tick, count and horizontal extent. Use the first contact tick against `farTick` when classifying crossings. `waterTicks[0]` counts steps with the feet at or below the water surface inside the first channel.
* `inlet` stores the pre-integration tick, center, velocity, grace, direction, jump, ground ray distance and touching bodies. `bankUse` measures actual surf and ferry actions with tick, center, grounded state, role and credit counts before and after. The default window covers the projection only. The 12-unit setting also measures the original bank in the same x range. A grounded continuation of an earned tool can have equal before and after counts.
* In 48116 turn 5 P4, the ordinary and one-unit cases miss the ground ray and settle near x 342. The four-, eight- and twelve-unit projections hit at tick 399 near x 343.22, distance 26.39. Freight hits the raised stone at tick 394 near x 338.00, distance 24.93. P4 has ten grace ticks on the next step and reaches the far bank at tick 532. P6 occupied x 342.20 at the earlier plank placement. All six finish and score.
* All 276 overlapping freight turns match the assigned single-layout reference on every recorded round field after excluding cumulative totals and the newer `shore.walkEnd` field. The other 117 observed freight turns lack a single-layout reference. The four remaining censored rooms, 17598, 18536, 47611 and 48012, each have one racer at the roof with two credits. For every such racer the final 70 samples spaced 600 steps apart repeat the same position, layer, credits and chalk count through 57,600 steps.

## Receipt identity

The 58 original journals have terminal completion records. All 547 compressed room receipts passed SHA-256 verification, covering 3,109 turn observations including repeated diagnostics and incomplete turns. Sorting directories by name and rooms numerically, the SHA-256 of lines `<directory> <room> <compressed-sha256>\n` is `5816795ac19dcaf71c0ddf5c4ad00db3ed2a96abca18069c5a001477e38e4586`. Replaying older arms on the final observer adds telemetry such as `shore.walkEnd`, so compare shared fields for gameplay equality.

| Original collection | Observer |
| --- | --- |
| Original build focal rooms | `2875963` |
| Controls and extended controls | `cb7ea4e`, `6c4ac6f` |
| Sills, common starts and broadened sills | `60e7685`, `f9b42b3` |
| Initial projections and matched channel window | `8416320`, `7ef83f4` |
| Shorter projections and ray traces | `cfb7cbb`, `861d243` |
| Profile-specific terrain and its extensions | `cb1b586` |
