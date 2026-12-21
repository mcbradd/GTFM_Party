# Initial 03 replay

The [protocol](protocol.md) defines the untimed six-CPU Demo, signed hypotheses and safeguards. All observations use the actual host and ordinary CPU choices. The observer accelerates rendering, fixes the room draw and stops observation at the censor boundary without scoring or advancing an unfinished round. The production source remains at `483c193`.

## Run

Use a clean checkout of the simulation commit with Node 24, npm dependencies and Playwright Chromium installed. Choose unused output directories and ports. Set the environment variables below in PowerShell.

```powershell
npm ci
npx playwright install chromium
$env:DEMO_CAUSE = '1'
$env:DEMO_SHORE = '1'
$root = 'C:\Projects\GTFM-level-evidence\initial-03-replay'
New-Item -ItemType Directory -Force $root | Out-Null
$rooms = (node scripts/level-analysis-demo-draw.mjs discovery 12 3 | ConvertFrom-Json).discovery -join ','
$named = '17598,18536,47611,48012,42783,40194,36353,48116,34262,20535'
node scripts/level-study/demo.mjs "$root/control" 4661 $rooms control 14400 6
node scripts/level-study/demo.mjs "$root/controlTelemetry" 4670 $rooms control 14400 6
node scripts/level-study/demo.mjs "$root/named" 4661 $named control 57600 6
node scripts/level-study/demo.mjs "$root/cables" 4662 $named control 57600 4
foreach ($arm in 'minus120','minus60','bedlog','log96','log72','log96away') {
  node scripts/level-study/demo.mjs "$root/$arm" 4663 $named $arm 14400 4
  if ($LASTEXITCODE) { throw "Failed $arm" }
}
foreach ($arm in 'minus120','log96','log72') {
  node scripts/level-study/demo.mjs "$root/$arm-discovery" 4663 $rooms $arm 14400 5
  if ($LASTEXITCODE) { throw "Failed $arm discovery" }
}
```

Log96 moves the existing log toward the creek, with an 18-unit upstream overhang. Log72 retains full bearing. Log96away is an unregistered opposite-direction diagnostic. Bedlog moves the existing log into the bed. Width changes retain the creek's near edge and recalculate dependent features. No arm changes CPU choices or scoring.

## Evidence

[Receipts](receipts.json.gz) contain the original manifests and SHA-256 hashes for each completed room receipt. [Round measurements](rounds.json.gz) retain per-seat finishes, credits, water time, cable mode displacement and scores. Raw receipts remain in the external evidence directory. The first control and named runs preceded cable instrumentation. Use controlTelemetry for cable comparisons. Log96support adds the actual ground-ray contact check. Observer hashes differ between early and later runs as passive telemetry was added. Replays with the final observer can differ in serialized fields and hashes while sharing gameplay results.

Cable entries record start and end x during actual Climb mode on the same item, progress direction and step counts. The report clips positive motion to the second creek. It requires at least 120 units and counts close pairs only when both a rider and a nonrider finish within 120 ticks of first. A stationary activation has zero distance. The first creek is excluded.

To validate another set of complete runs and create a compact archive, provide a new output directory and the group names.

```powershell
$out = New-Item -ItemType Directory "$root/report"
node scripts/level-study/initial03-report.mjs $root $out control controlTelemetry named cables minus120 minus60 bedlog log96 log72 log96away
```

The observer uses a wall-clock timeout of 120 seconds per room by default. Set `DEMO_TIMEOUT` to a larger number of milliseconds if the host is busy. A timeout supplies no result. Re-run into a new directory. The original failed opposite-direction run produced no receipts.
