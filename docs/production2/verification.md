# Proof of concept delivery and debugging

[Production plan](production.md) · [Release workflow](../../.github/workflows/pages.yml)

* **Scope check.** Reject any change that does not resolve a necessary [critical-path](production.md#critical-path) dependency. Two-player mode and local multiplayer are extras. Do not schedule checks for them or count them as milestone evidence.
* **Six-player fit.** Check what six players see and control in one simultaneous match without requiring a shared device. Check ownership, simultaneous outcomes, maker rotation and score agreement. Keep unobserved behavior explicitly unverified.
* **Normal iteration.** Use the automated online match and release checks. Keep unrelated suites, browser matrices and design scans out of the critical path.
* **An error occurs.** Reproduce the failure with the shortest action or one relevant check. Fix the cause and repeat that action. For example, if a floating plank sinks under no load, retry that plank in the same water. Use a focused test only when it helps isolate the error. Stop once that behavior works.
* **Publishing.** Build on main, deploy the output to Pages and confirm the expected SHA at [build.json](https://mcbradd.github.io/GTFM_Party/build.json). A failed build leaves the previous site in place. On a bad deployment, fix forward or revert the offending change and confirm the replacement. A public SHA identifies the release. Only play can establish whether it is fun.
* **Community input.** Continue to validate permissions, reservations, filenames and untrusted data. Keep licensing and secret protections. These safeguards apply throughout development.

## Automated online match

For the shared sandbox, run `node scripts/sandbox-online.mjs` with `RELEASE_SHA` set to the published commit. Six isolated browsers check the loaded revision, a solo start without CPUs, drop-in access to earlier items, simultaneous duplicate builds, shared pickup state, seat replacement and host exit.

The [Online match workflow](../../.github/workflows/online-match.yml) follows successful main releases. It runs independently of publishing and checks the public build against the release SHA. The [runner](../../scripts/online-match.mjs) uses six isolated Chromium sessions, real lobby connections and ordinary game controls. It reads course links and score exports through each page’s clipboard boundary. It never substitutes CPU seats or injects simulation state.

Each seat authors a course and races with both timers off. In round six P1 ends the race after five finishers so the maker records a miss. The runner compares six starting receipts against the requested seed, exercises host and guest claims, checks individual maker-objective credit, then follows the visible obstacle hints. It checks three separate tool uses per finisher, exported layouts, points, totals and the first rematch. The Actions summary records the build and results. Reproduce with `npm run match:online` after installing dependencies and Playwright Chromium. Set `RELEASE_SHA` to pin the expected revision.

Investigate failed runs using the reported round and assertion. Distinguish connection failures from gameplay failures. Fix forward and repeat the affected interaction unattended. Keep physical devices and subjective experience separate from browser evidence.

### Round maps

Follow the [landscape contract and audit](landscape.md). Release runs the following checks against the release source before deployment.

* `node scripts/check-landforms.mjs` checks all supported seeds, normalized course silhouettes, obstacle orders, sky, hill grades, cliffs, lake depth, interactive clusters, start and finish.
* `node scripts/check-landscape-motion.mjs` tests six bodies in one simulation, alternative lake solutions, uphill jumps, gear, rolling, diving, climbable and destructible structures, and attacks on the credit ledger.
* `node scripts/check-landscape-races.mjs` finishes each order with real inputs, then tries bare and single-tool shortcuts.
* `node scripts/check-ecology.mjs` inventories physical stimuli and checks reaction chains, suppression, order independence and credit.
* `node scripts/check-cpu-maps.mjs` opens seeded objectives on the current and preceding generations. `check-round-maps.mjs` and `check-millwater.mjs` preserve earlier course receipts and historical terrain checks.

The Online match workflow checks the published build. Five guests lock
different values before joining. Each device's reported seed and geometry
must agree with regenerated terrain before building and after racing. Check
Ready, exports, scores, six different automatic draws and the rematch.
`node scripts/check-map-seed.mjs` separately controls browser entropy for
lock, one-shot, repeat, explicit replay and rematch cases. It tests a
focused seed edit through refresh, a stale lobby, and landscape Demo
restarts that return to seed 1 after checking 2 and 8. Set `SITE` and
`RELEASE_SHA` for Pages or run it after a local build.
The companion job also checks the actual Demo and race HUD on Pages. It renders cutaways, effect states, live collision edges and the overview from the matching source with `check-landscape-art.mjs`.

### Generated race regressions

The automated match builds ten items each on P1 and P6 and challenges the final claims from the opposite device. `check-build-claims.mjs` exercises shared and private reservations. `check-attachments.mjs` exercises knots, owner and rival climbs, misses and chalk. The explicit older versions in scenery, galleries and flight protect archived course links. Run `node scripts/race-sample.mjs photo-1` for accelerated six-seat simulation. None of these diagnostics replaces the six-client match.

Set `SITE` to the published URL and `RELEASE_SHA` to the revision for `node scripts/check-race-hud.mjs`. Without SITE it previews a local build. This measures HUD clearance and observes normal input, action targets, the runner and map, expanded scores, accepted items, private refusals and off-screen rivals. The portrait check keeps the on-screen keyboard. Screenshots go under `test-results/`.

See [CPU race sampling](race-sampling.md) for the accelerated replay comparison, word counts and family checks.

### Computer typing and unaided terrain

Run node scripts/race-sample.mjs typing 42 for seven seeded matches. Each draw records its phrase, seat, WPM, corrections and scheduled submission tick. The diagnostic checks for active controls during typing and stops a stalled race after 120 simulated seconds. The live race has no such cutoff.

[Dhakal et al., CHI 2018](https://userinterfaces.aalto.fi/136Mkeystrokes/resources/chi-18-analysis.pdf) report 51.56 WPM (SD 20.20), 6.3% correction keystrokes and 1.167% residual errors on a keyboard transcription task. The game samples a normal speed per bot per match, redrawing outside 12–120 WPM. It models slips as an incorrect key and a backspace, normalizes for corrections already included in net WPM and submits a corrected phrase. The host sends only the typing state before submission.
