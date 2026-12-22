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
stall scripts reproduce the associated diagnostics. The earlier K probe remains
rejected for release.

## Generation 11 diagnostic

The signed [specification](spec-v2.md) registered a diagnostic comparison only.
Native generation 11 ran at `777347b3`, with source tree
`6fb863a6708169d5096e2de40aa7d6764647c7fb`. The
[source patch](evidence/trial-v11.patch) is the exact source diff from
`7c6144c`. Apply it in a disposable checkout and commit the result if the
frozen commit is unavailable. The resulting `HEAD:src` must match the tree
above. Keep the production default and public decoder unchanged.

The test host privately maps the empty generation-7 hash to generation 11.
It verifies the opening has no placed props or objectives and the six stock CPUs
use both timers off. The observer checks actual terrain and bearings at GO.
The 42-room discovery replay matched probe K on all 252 rounds after normalizing
the private header, generation and observer-only fields. The fresh panel was
opened only after that comparison. The contact repeat matched every fresh
generation-11 row after removing the added post coordinates.

Use separate clean worktrees at live `7c6144c`, original `b2eb26d`,
prior `b2184a26`, held `d2a9048b` and diagnostic `777347b3`. Install
dependencies in each checkout. Restore the observer and geometry checker from
the matching version archive and manifest into each checkout's
`scripts/level-study`. Use the tooling checkout for the commands below.
Run each launcher in its corresponding source checkout. Use an unused output
directory and distinct ports for concurrent runs.

```powershell
$root = 'C:\Projects\GTFM-level-evidence\terrain-03-replay-v11'
$doc = 'docs/level-design/terrain-03'
New-Item -ItemType Directory -Force $root | Out-Null
$env:DEMO_TIMEOUT = '600000'
$env:DEMO_CAUSE = '1'
$env:DEMO_SHORE = '1'
$env:DEMO_PATH = '1'
$discovery = (node scripts/level-study/terrain03-draw.mjs discovery 0 6 | ConvertFrom-Json).discovery -join ','
$fresh = (node scripts/level-study/terrain03-draw.mjs fresh 0 6 | ConvertFrom-Json).fresh -join ','
node scripts/level-study/terrain03-manifests.mjs "$root/manifests" "$doc/evidence/diagnostic-v11.receipts.json.gz" "$doc/evidence/contact-v11.receipts.json.gz"
# Restore into each source checkout, using the matching recorded manifest.
node scripts/level-study/terrain03-restore.mjs "$doc/evidence/observer-v11.json.gz" "$root/manifests/discovery-actual11-fixed.json" scripts/level-study
# Run the five commands in their respective source checkouts.
node scripts/level-study/terrain03-accept.mjs "$root/fresh-live" 4730 $fresh live 14400 4
node scripts/level-study/terrain03-accept.mjs "$root/fresh-original" 4732 $fresh original 14400 4
node scripts/level-study/terrain03-accept.mjs "$root/fresh-prior9" 4733 $fresh prior9 14400 4
node scripts/level-study/terrain03-accept.mjs "$root/fresh-trial10" 4734 $fresh trial10 14400 4
node scripts/level-study/terrain03-accept.mjs "$root/fresh-actual11" 4731 $fresh actual11 14400 4
node scripts/level-study/terrain03-accept.mjs "$root/discovery-actual11-fixed" 4731 $discovery actual11 14400 4
# In the prior-v9 checkout, extend only the censored rooms recorded in events.
node scripts/level-study/terrain03-accept.mjs "$root/extended-fresh-prior9" 4733 36375,58361 prior9 57600 2
# Restore the contact observer from its own archive and repeat on the same rooms.
node scripts/level-study/terrain03-restore.mjs "$doc/evidence/observer-v11-contact.json.gz" "$root/manifests/contact-fresh-actual11.json" scripts/level-study
node scripts/level-study/terrain03-native-contact.mjs "$root/contact-fresh-actual11" 4731 $fresh actual11 14400 4
```

The recorded manifests are in
`evidence/diagnostic-v11.receipts.json.gz` and
`evidence/contact-v11.receipts.json.gz`. The extraction command creates
standalone manifests for restoration. Verify source trees and observer hashes
against the receipts before running. The discovery parity command also needs
the earlier probe-K replay described above.

```powershell
node scripts/level-study/terrain03-generation-parity.mjs $root probe-K discovery-actual11-fixed
node scripts/level-study/terrain03-contact-parity.mjs $root fresh-actual11 contact-fresh-actual11
node scripts/level-study/terrain03-report.mjs $root fresh-live fresh-live fresh-actual11
node scripts/level-study/terrain03-effects.mjs $root fresh-live fresh-live:fresh-actual11
node scripts/level-study/terrain03-water.mjs $root fresh-live:fresh-actual11 fresh-prior9:fresh-actual11
node scripts/level-study/terrain03-groups.mjs $root fresh-live fresh-prior9:fresh-actual11
node scripts/level-study/terrain03-posts.mjs $root contact-fresh-actual11 "$root/posts"
node scripts/level-study/terrain03-stalls.mjs $root fresh-prior9:extended-fresh-prior9
node scripts/level-study/terrain03-delays.mjs $root "$root/delays.json.gz" fresh-live:fresh-actual11
```

The full raw files remain under
`C:\Projects\GTFM-level-evidence\terrain-03`. The compressed round archives
retain sampled paths, support, finish, water and draw data. The contact receipt
archive retains hashes for the repeated raw files.
