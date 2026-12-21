# Terrain 02 discovery replay

The seven arms use the same 21 rooms and the test-only empty course hash. Each
room runs the six stock CPUs through the normal untimed Demo. No props, goals,
maker actions or scores are introduced. The observer records physical contacts,
actual paths and finishes. The raw evidence is under
`C:\Projects\GTFM-level-evidence\terrain-02`.

Use Node 24, installed project dependencies and Playwright Chromium. Keep source
checkouts separate. The live source is `7c6144c`, the original is `b2eb26d`, and
the prior rejected source is `b2184a26`. The manifest records each exact source
tree and observer checksum. Copy `scripts/level-study` tooling into each clean
source checkout. Run the commands below from the corresponding source checkout.
Use a new output directory for replay because the launchers refuse to overwrite.

```powershell
$env:DEMO_TIMEOUT = '600000'
$env:DEMO_CAUSE = '1'
$env:DEMO_SHORE = '1'
$env:DEMO_PATH = '1'
$root = 'C:\Projects\GTFM-level-evidence\terrain-02-replay'
New-Item -ItemType Directory -Force $root | Out-Null
$rooms = (node scripts/level-study/terrain02-draw.mjs discovery 0 3 | ConvertFrom-Json).discovery -join ','
# Live, original and prior rejected source respectively
node scripts/level-study/terrain-accept.mjs "$root/control" 4710 $rooms live 14400 5
node scripts/level-study/terrain-accept.mjs "$root/original" 4711 $rooms original 14400 5
node scripts/level-study/terrain-accept.mjs "$root/prior9" 4712 $rooms candidate 14400 5
# Remaining probes run on live source
node scripts/level-study/terrain-demo.mjs "$root/log72" 4713 $rooms log72 14400 5
node scripts/level-study/terrain02-probe.mjs "$root/landing48" 4714 $rooms landing48 14400 5
node scripts/level-study/terrain02-probe.mjs "$root/lower24v1" 4715 $rooms lower24 14400 5
node scripts/level-study/terrain02-probe.mjs "$root/rightShift" 4717 $rooms rightShift 14400 5
```

The exact historical probe and geometry checker bytes are in
`observer-versions.json.gz`. To reproduce an observer checksum on a different
checkout or line-ending configuration, restore those files in the disposable
source checkout using the relevant historical manifest before launching.

```powershell
node scripts/level-study/terrain02-restore.mjs docs/level-design/terrain-02/observer-versions.json.gz "$root/landing48/manifest.json" scripts/level-study
```

Restore `lower24v1` or `rightShift` versions in the same way when replaying those
arms. The failed preliminary `lower24` and `lower24check` preflights are excluded
from evidence. The corrected `lower24v1` is the only valid V run.

Analyze the paired rounds from the tooling checkout.

```powershell
node scripts/level-study/terrain02-report.mjs $root control rightShift
node scripts/level-study/terrain02-catches.mjs $root control rightShift
node scripts/level-study/terrain02-routes.mjs $root control rightShift
node scripts/level-study/terrain02-archive.mjs $root <new-existing-output-directory> control original prior9 log72 landing48 lower24v1 rightShift
```

The primary counts scheduled rounds with different left- and right-pier
finishers within 120 ticks of the first finish. Censored and missing rounds count
zero. Whole-room paired bootstrap draws are stratified by room modulo seven.
The comparison reports also retain joint completion, original-winner cutoff,
timing, water, draft rejections and severe delays. `catches.json` records actual
alignment-specific exposures and fractional firsts. The archived rounds retain
full contact evidence and sampled paths. Receipt hashes identify the full raw
files, which remain external to the repository.
