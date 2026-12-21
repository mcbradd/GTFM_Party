# Terrain 01 · Generation 9 acceptance

**Rejected.** Frozen candidate `b2184a2654b32e974ad8d2acbce4a10350984f2a` did not meet the signed +5 percentage point threshold. It also introduced four persistent stalls. The trial stays offline.

## Results

| Panel | Scheduled | Jointly complete | Live close | Candidate close | Full matches live / candidate |
| --- | ---: | ---: | ---: | ---: | ---: |
| Discovery | 126 | 120 | 0 | 4 | 19 / 20 |
| Fresh | 252 | 237 | 0 | 4 | 42 / 38 |

Fresh improvement is 1.59 percentage points, with a paired room-bootstrap 95% interval of 0.40 to 3.17. The original-winner cutoff yields three close candidate rounds on jointly complete turns. Two additional qualifying pairs occurred in censored rounds, 42231 T1 and 65145 T5, and count zero in the scheduled primary. Both the live and original comparisons, including family and eligibility groups, are in [discovery](discovery-acceptance.json) and [fresh](fresh-acceptance.json).

Fresh median first and last times were 3945 → 3926 and 4883 → 4861 ticks. Mean paired delay was −6.56 ticks overall and −9.04 below 30 WPM. Opposite-pier close rounds fell from 153 to 149. Long unsupported second crossings fell from 1061 to 973 of 1422 matched seat starts. The first crossing count remained 208. The report retains per-turn changes, wet ticks, first-to-second and full spreads, seat means, rejections and all delays of at least 360 ticks. [Delay diagnostics](delay-diagnostics.json) show the actual drafts and paths for those ten cases. The [extended diagnostics](stall-diagnostics.json) show five stranded seats across four rooms, all with two credits and unchanged final 70 position samples through tick 57,600.

## Provenance

Live source is `7c6144c`, original source is `b2eb26d`, and candidate source is `b2184a26`. [Trial patch](trial-v9.patch) preserves the exact candidate source change against live. The test launcher opens the empty hash for all three sources. It retains normal in-race creation and exports no scores. The native discovery rows matched the earlier control and trial geometry probe for all 21 rooms after excluding the version header and generation number.

[Receipts](accept-receipts.json.gz) retain source and observer identities and SHA-256 checksums. [Summaries](accept-summary.json.gz) retain per-seat paths, support, cable motion, drafts and finishes. Full raw receipts remain in the external evidence directory. The source worktrees used for original and candidate were detached and kept separate.

## Replay

Use Node 24, npm dependencies and Playwright Chromium. Copy `terrain-accept.mjs`, `terrain-geometry.mjs` and `piers.mjs` into each clean source checkout under `scripts/level-study`. Use the tooling checkout to draw rooms and analyze results. The trial patch can recreate the candidate on the live source in a separate checkout.

```powershell
$env:DEMO_TIMEOUT = '600000'
$env:DEMO_CAUSE = '1'
$env:DEMO_SHORE = '1'
$env:DEMO_PATH = '1'
$root = 'C:\Projects\GTFM-level-evidence\terrain-01-replay'
New-Item -ItemType Directory -Force $root | Out-Null
$discovery = (node scripts/level-study/terrain-draw.mjs discovery 0 3 | ConvertFrom-Json).discovery -join ','
$fresh = (node scripts/level-study/terrain-draw.mjs fresh 0 6 | ConvertFrom-Json).fresh -join ','
# Run each command from its corresponding source checkout.
node scripts/level-study/terrain-accept.mjs "$root/liveAcceptance" 4700 $discovery live 14400 4
node scripts/level-study/terrain-accept.mjs "$root/candidateDiscovery" 4701 $discovery candidate 14400 4
node scripts/level-study/terrain-accept.mjs "$root/originalDiscovery" 4702 $discovery original 14400 4
node scripts/level-study/terrain-accept.mjs "$root/liveFresh" 4700 $fresh live 14400 4
node scripts/level-study/terrain-accept.mjs "$root/candidateFresh" 4701 $fresh candidate 14400 4
node scripts/level-study/terrain-accept.mjs "$root/originalFresh" 4702 $fresh original 14400 4
node scripts/level-study/terrain-accept.mjs "$root/candidateExtended" 4703 42231,55428,65145,65448 candidate 57600 4
# Run from the tooling checkout.
node scripts/level-study/terrain-accept-parity.mjs <historical-evidence-root>
node scripts/level-study/terrain-accept-report.mjs $root liveFresh candidateFresh originalFresh
node scripts/level-study/terrain-accept-stalls.mjs $root
```

The primary counts missing and censored rounds as zero. The separate observed-pair field retains qualifying pairs in censored rounds. Resampling uses 2,500 paired whole-room draws within modulo-seven strata. The original-winner sensitivity uses jointly complete turns. Long unsupported crossings use over 36 wet ticks with no observed support overlapping the crossing. Paths and support records remain available for inspection.
