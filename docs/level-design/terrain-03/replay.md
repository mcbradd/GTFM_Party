# Terrain 03 replay

Use Node 24, installed project dependencies and Playwright Chromium. Keep clean
source checkouts for live `7c6144c`, original `b2eb26d`, prior `b2184a26` and
held `d2a9048b`. The observer builds the stock game with an empty test course
hash and passive diagnostics. J, C and K apply only the registered terrain
transform to the held source at test build time. No production source is edited.

Draw the same discovery panel in the tooling checkout. Use a new evidence
directory because the launchers refuse to overwrite existing results.

```powershell
$root = 'C:\Projects\GTFM-level-evidence\terrain-03-replay'
New-Item -ItemType Directory -Force $root | Out-Null
$rooms = (node scripts/level-study/terrain03-draw.mjs discovery 0 6 | ConvertFrom-Json).discovery -join ','
$env:DEMO_TIMEOUT = '600000'
$env:DEMO_CAUSE = '1'
$env:DEMO_SHORE = '1'
$env:DEMO_PATH = '1'
# Run from each corresponding source checkout after copying the observer,
# its geometry checker and piers.mjs into scripts/level-study.
node scripts/level-study/terrain02-accept.mjs "$root/discovery-control" 4720 $rooms live 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/discovery-original" 4721 $rooms original 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/discovery-prior9" 4722 $rooms prior9 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/discovery-trial10" 4723 $rooms trial10 14400 4
node scripts/level-study/terrain03-probe.mjs "$root/probe-C" 4724 $rooms combined 14400 4
node scripts/level-study/terrain03-probe.mjs "$root/probe-J" 4725 $rooms conditional 14400 4
node scripts/level-study/terrain03-probe.mjs "$root/probe-K" 4726 $rooms selective 14400 4
```

The exact observer and checker bytes for each recorded run are archived in
`evidence/observer-versions.json.gz`. Restore them into a disposable source
checkout with the run's manifest and `terrain03-restore.mjs`. J/C used the
earlier probe version. The passive contact repeat records actual post checks
for width index 6. Its source version is also archived.

```powershell
node scripts/level-study/terrain03-restore.mjs docs/level-design/terrain-03/evidence/observer-versions.json.gz "$root/probe-J/manifest.json" scripts/level-study
node scripts/level-study/terrain03-report.mjs $root discovery-control discovery-control probe-K
node scripts/level-study/terrain03-report.mjs $root discovery-control discovery-prior9 probe-K
node scripts/level-study/terrain03-water.mjs $root discovery-control:probe-K discovery-prior9:probe-K
```

The [receipts](evidence/study.receipts.json.gz) record source identities and
SHA-256 hashes of every raw room. [Sampled rounds](evidence/study.rounds.json.gz)
retain routes, landings, supports, water and finishes. The full raw receipts
remain in `C:\Projects\GTFM-level-evidence\terrain-03`. The contact, delay and
stall scripts reproduce the associated diagnostics. The fresh draw remains
unopened.
