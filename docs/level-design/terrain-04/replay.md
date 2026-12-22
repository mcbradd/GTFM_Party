# Terrain 04 replay

The discovery panel has 21 rooms and six untimed stock CPUs per room.
The [receipts](discovery.receipts.json.gz) identify the source trees, observer
hashes and raw room hashes. The [round archive](discovery.rounds.json.gz)
retains sampled paths, finishes, contacts, water and placement decisions.
Raw traces are in `C:\Projects\GTFM-level-evidence\terrain-04`.
Set `$evidence` to the directory containing the retained run folders when
replaying the completion audit. Pass it as the third argument to
`scripts/terrain-qa/terrain12-completion.mjs` after the output filename.
The raw traces remain outside the repository.

Use Node 24, Playwright Chromium and clean source checkouts. Restore the
observer and geometry checker from `observer.json.gz` using the matching
manifest in the receipt archive. The original, live, v9 and v10 source revisions
are `b2eb26d`, `7c6144c`, `b2184a26` and `d2a9048b`. The v11 diagnostic
uses `777347b3` and the Terrain 03 observer and checker. The retained source
patches are linked from the earlier studies. Keep each output directory new.

```powershell
$root = 'C:\Projects\GTFM-level-evidence\terrain-04-replay'
New-Item -ItemType Directory -Force $root | Out-Null
$doc = 'docs/level-design/terrain-04'
node scripts/level-study/terrain03-manifests.mjs "$root/manifests" "$doc/discovery.receipts.json.gz"
node scripts/level-study/terrain03-restore.mjs "$doc/observer.json.gz" "$root/manifests/discovery-live.json" scripts/level-study
$env:DEMO_CAUSE = '1'
$env:DEMO_SHORE = '1'
$env:DEMO_PATH = '1'
$env:DEMO_TIMEOUT = '600000'
$rooms = (node scripts/level-study/terrain04-draw.mjs discovery | ConvertFrom-Json).discovery -join ','
if (!$rooms) { throw 'Missing discovery draw' }
# Run each command in its corresponding source checkout.
node scripts/level-study/terrain04-accept.mjs "$root/discovery-live" 4740 $rooms live 14400 4
node scripts/level-study/terrain04-accept.mjs "$root/discovery-original" 4741 $rooms original 14400 4
node scripts/level-study/terrain04-accept.mjs "$root/discovery-prior9" 4742 $rooms prior9 14400 4
node scripts/level-study/terrain04-accept.mjs "$root/discovery-trial10" 4743 $rooms trial10 14400 4
node scripts/level-study/terrain03-accept.mjs "$root/discovery-actual11" 4744 $rooms actual11 14400 4
# The two probes use the live checkout after hypothesis registration.
node scripts/level-study/terrain04-accept.mjs "$root/discovery-zero24" 4745 $rooms zero24 14400 4
node scripts/level-study/terrain04-accept.mjs "$root/discovery-other104" 4746 $rooms other104 14400 4
```

The test-only empty hashes and passive instrumentation preserve stock in-race
behavior. Each run checks the actual generated geometry and empty opening.
The two alignment probes count as explanatory observations. The invalid empty
dispatch was segregated and contributes no study data. The fresh draw requires
the signed authorization described in the protocol.
