# Replay starting courses in Demo

Run from a separate checkout at `8bddd9d` with its locked dependencies and Playwright Chromium. That revision includes all diagnostic arms and uses the production source tree `fe5c0c5bf6017ae9e4efaf0c8a2922bff2fc5004` from `b2eb26d`. The observer used Node 24.16.0 and Playwright 1.66.1.

```powershell
npm ci
npx playwright install chromium
$draw = node scripts/level-analysis-demo-draw.mjs discovery 0 3 | ConvertFrom-Json
$rooms = $draw.discovery -join ','
$root = New-Item -ItemType Directory -Path 'test-results/initial-replay'
$arms = 'control','offset92','offset76','offset116','center','mirror','narrow','wide','near','far','landing','terrace116','terrace92','varied','rotation'
foreach ($arm in $arms) {
    node scripts/level-study/demo.mjs (Join-Path $root $arm) 4650 $rooms $arm 14400 7
    if ($LASTEXITCODE) { throw "Replay failed for $arm" }
}
node scripts/level-study/demo.mjs (Join-Path $root 'far-long') 4650 '2065,32487,30310' far 57600 3
node scripts/level-study/demo.mjs (Join-Path $root 'far-3091-long') 4650 '3091' far 57600 1
```

Choose an unused output path and port. The final argument sets concurrent independent matches. Each match has six simultaneous competitors. To compare implemented releases, run only `control` in each release checkout with the same rooms and a separate output location. A treatment transform belongs only on its original source.

## What the records mean

The [observer](../../../scripts/level-study/demo.mjs) pins just the initial room draw and clicks Demo on a fresh page. It skips drawing, shortens the result display and feeds frames without waiting. The 120 Hz simulation, six CPU scripts, in-race word attempts, default sharing, untimed rules and maker rotation remain in effect. Each arm uses the same 21 independent rooms. None of the 15 runs adds new seeds to that set. The three original discovery blocks and the untouched controls remain the reference.

Every arm writes a manifest, a gzip JSON receipt for each room and a flushed event journal with SHA-256 digests and a final completion record. Match by room and maker. A layout hash identifies the opening and profile. Verify the actual generated coordinates in `geometry`, since the same opening hash can refer to different terrain across probes. The [pier classifier](../../../scripts/level-study/piers.mjs) requires a funded ascent, actual grip and confirmed landing. The runner checks completed scores, first finish ticks, credits and all six cumulative totals. For either alternating sequence, compare the full round to the corresponding fixed-offset arm excluding only cumulative totals from earlier rounds.

The 14,400-step observation limit leaves an unresolved round open. The runner retains individual results through the step, leaves scores and totals null and never advances the room. Only `far` triggered it. Rooms 2065, 32487 and 30310 stopped at turn six with all six below the tower. Room 3091 stopped on turn four with seat one at the roof on two credits. Each extension reproduced every earlier 600-step sample. All 19 affected racers still lacked a finish at 57,600 steps, with identical coordinates, layer, credit count and chalk count across their final 70 samples. Treat these as persistent observed stalls. No time limit applies inside the game.

| Original collection | Observer checkout |
| --- | --- |
| Control | `766251bf` |
| Whole column, upper ledges, creek, log and extended log cases | `d261a3b5` |
| First landing and two upper offsets | `affc855b` |
| Two-position alternation | `550136b6` |
| Three-position rotation | `8bddd9d8` |
