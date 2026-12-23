# Terrain 01 replay

The [protocol](protocol.md) defines the registered comparisons. The production source tree is `6381dfd` from live `7c6144c`. The test launcher substitutes the empty course hash for the CPU opening. All six CPUs then use the stock race loop. The finish flag remains mandatory. No score or maker result is exported.

## Reproduce

Use Node 24, npm dependencies and Playwright Chromium. Run from the simulation checkout with unused ports and new output directories.

```powershell
npm ci
npx playwright install chromium
$env:DEMO_TIMEOUT = '600000'
$env:DEMO_CAUSE = '1'
$env:DEMO_SHORE = '1'
$env:DEMO_PATH = '1'
$root = 'C:\Projects\GTFM-level-evidence\terrain-01-replay'
New-Item -ItemType Directory -Force $root | Out-Null
$rooms = (node scripts/level-study/terrain-draw.mjs discovery 0 3 | ConvertFrom-Json).discovery -join ','
foreach ($arm in 'control','v6','mirrorUpper','compactUpper','minus120','log72','wideUpper') {
  node scripts/level-study/terrain-demo.mjs "$root/$arm" 4696 $rooms $arm 14400 5
  if ($LASTEXITCODE) { throw "Failed $arm" }
}
```

Each room uses the same draw across arms. The drawing script excludes earlier observed profiles and partitions discovery and fresh rooms. The fresh panel stays sealed until the candidate is frozen. The 14,400-step boundary is an observation limit. It does not end a game round. The `extended` group observes 15318 and 6174 through 57,600 steps.

## Evidence and verification

[Receipts](receipts.json.gz) identify each original manifest and compressed room checksum. [Summaries](summaries.json.gz) retain finishing order, drafts, failed placements, credited items, route actions, physical cable motion and sampled paths. Paths retain every fourth 30-tick sample plus mode or layer changes. Full traces remain in the external evidence directory.

```powershell
$out = New-Item -ItemType Directory "$root/report"
node scripts/level-study/terrain-report.mjs $root $out control v6 mirrorUpper compactUpper minus120 log72 wideUpper
node scripts/level-study/terrain-metrics.mjs $root control minus120
```

The report verifies checksums, empty openings and emitted physical dimensions. The metrics script measures a rider only with positive cable progress, no reverse progress and at least 120 units of eastward movement inside the second creek. A close pair requires a rider and nonrider within 120 ticks of first. The matched comparison also applies the original winner's cutoff.

The original `wideUpperPath` was a no-op because the Vite transform discarded the edited source. All 122 rounds failed the 440-width preflight. It is excluded. The corrected `wideUpperVerified` has six verified decks, with the upper five at 440 and the first at 608. It completed 19 of 21 matches, with the same two censored rooms as control, and zero qualifying riders or close pairs. The other archived groups pass physical preflight.

The path-enabled control and mirror reruns matched their earlier gameplay rows exactly after removing the passive path field. The targeted input captures for 15318 likewise matched after removing targets and controls. Earlier observer hashes differ because passive instrumentation was added over time. The manifest records each original hash and source revision. The first control observer is preserved in `terrain-demo-v1.mjs` with its original line endings. Current replay adds preflight checks and can produce different serialized hashes.

## First control observer

The [archived observer](terrain-demo-v1.mjs) preserves all 21,434 original bytes, including 484 CRLF line endings. Its SHA-256 is
`bf81bf55137c61a927d37e135147cb7e74addb7b57845c35b6a748c777ff059b`. The [runnable source](../../../scripts/level-study/terrain-demo-v1.mjs) keeps the same command and imports. Its manifest records the digest of the formatted source.

To reproduce the original digest and resolve `./piers.mjs`, restore the archive beside that helper in a separate, complete checkout of the recorded simulation. Run these commands from the repository root with an unused output directory and port.

```powershell
$history = 'test-results/terrain-01-original'
$archive = 'docs/level-design/terrain-01/terrain-demo-v1.mjs'
if (Test-Path $history) { throw 'Choose a fresh checkout path' }
node --test tests/unit/studio/level-study.test.ts
if ($LASTEXITCODE) { throw 'Observer integrity check failed' }
git clone --no-checkout . $history
if ($LASTEXITCODE) { throw 'Clone failed' }
git -C $history checkout --detach 9c20eb783afe37e22fa0c6670c218f28f673d27a
if ($LASTEXITCODE) { throw 'Historical source unavailable' }
Copy-Item -LiteralPath $archive -Destination "$history/scripts/level-study/terrain-demo-v1.mjs" -ErrorAction Stop
Push-Location $history
try {
  npm ci
  if ($LASTEXITCODE) { throw 'Dependency installation failed' }
  npx playwright install chromium --only-shell
  if ($LASTEXITCODE) { throw 'Browser installation failed' }
  New-Item -ItemType Directory -Force test-results | Out-Null
  node scripts/level-study/terrain-demo-v1.mjs test-results/control 4192 15318 control 14400 1
  if ($LASTEXITCODE) { throw 'Control replay failed' }
} finally {
  Pop-Location
}
```

With the optional Demo environment flags unset, the original and formatted observers both recorded four rounds for room 15318. The fourth reached the 14,400-step observation limit. Their compressed room records matched byte for byte.
