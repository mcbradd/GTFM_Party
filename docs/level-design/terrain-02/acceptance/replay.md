# Native acceptance replay

Use Node 24, installed dependencies and Playwright Chromium. Keep four clean
source checkouts at `7c6144c`, `b2eb26d`, `b2184a26` and `d2a9048b`.
The [trial patch](trial-v10.patch) applies to the live source and recreates the
trial source tree. Its reverse check was verified against the frozen trial.
Copy the tooling checkout's `terrain02-accept.mjs`,
`terrain02-accept-geometry.mjs` and `piers.mjs` into each checkout's
`scripts/level-study` directory. The launcher checks clean production source.
Use a new output directory for each replay.

```powershell
$env:DEMO_TIMEOUT = '600000'
$env:DEMO_CAUSE = '1'
$env:DEMO_SHORE = '1'
$env:DEMO_PATH = '1'
$root = 'C:\Projects\GTFM-level-evidence\terrain-02-accept-replay'
New-Item -ItemType Directory -Force $root | Out-Null
$discovery = (node scripts/level-study/terrain02-draw.mjs discovery 0 3 | ConvertFrom-Json).discovery -join ','
$fresh = (node scripts/level-study/terrain02-draw.mjs fresh 0 6 | ConvertFrom-Json).fresh -join ','
# Run in each corresponding source checkout using its assigned arm.
node scripts/level-study/terrain02-accept.mjs "$root/discovery-control" 4720 $discovery live 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/discovery-original-v1" 4721 $discovery original 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/discovery-prior9-v1" 4722 $discovery prior9 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/discovery-trial10" 4723 $discovery trial10 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/fresh-control" 4720 $fresh live 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/fresh-original" 4721 $fresh original 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/fresh-prior9" 4722 $fresh prior9 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/fresh-trial10" 4723 $fresh trial10 14400 4
node scripts/level-study/terrain02-accept.mjs "$root/extended-prior9" 4722 54613,64981,64602 prior9 57600 3
```

The archive contains exact observer and geometry-checker bytes. Restore them
in the disposable source checkout when line endings differ, using
`terrain02-restore.mjs` with `observer-versions.json.gz`, a run's manifest and
the destination `scripts/level-study` directory. The earlier discovery control
and trial used the pre-normalization checker, while fresh used the corrected
legacy-generation check. Both are archived.

```powershell
node scripts/level-study/terrain02-parity.mjs $root control:discovery-control original:discovery-original-v1 prior9:discovery-prior9-v1 rightShift:discovery-trial10
node scripts/level-study/terrain02-report.mjs $root fresh-control fresh-trial10
node scripts/level-study/terrain02-report.mjs $root fresh-original fresh-trial10
node scripts/level-study/terrain02-report.mjs $root fresh-prior9 fresh-trial10
node scripts/level-study/terrain02-stalls.mjs $root fresh-prior9 extended-prior9
node scripts/level-study/terrain02-harms.mjs $root fresh-control fresh-trial10 "$root/harms.json"
```

The parity command uses the historical discovery probe groups from the preceding
section's replay. The signed fresh panel uses 2,500 paired room-bootstrap draws
within modulo-seven strata. Censored or absent turns count zero in the scheduled
primary. Extended observations do not replace their capped prefixes.
