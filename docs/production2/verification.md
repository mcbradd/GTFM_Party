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

Each seat authors a course and races with both timers off. In round six P1 ends the race after five finishers so the maker records a miss. The runner checks generated courses, personal builds, shared field seeds, ground crossings, one-shot grapple aliases, ladder climbs and spring jumps using three distinct creations, upward landings, a downward layer change, water recovery, handoffs, device use, pickups, a maker miss, per-round points, cumulative totals and a new match. The Actions summary records the build and results. Reproduce with `npm run match:online` after installing dependencies and Playwright Chromium. Set `RELEASE_SHA` to pin the expected revision.

Investigate failed runs using the reported round and assertion. Separate connection failures from gameplay failures. Fix forward and repeat the affected interaction unattended. Never require a person to test, review or unblock a release. Keep claims about physical devices and subjective experience separate from browser evidence.

[Pre-pivot archive](https://github.com/mcbradd/GTFM_Party/blob/8cb846300122133b1f04493228a928b7b6470d6a/docs/production2/verification.md) · Historical reference only.

Run `node scripts/check-build-claims.mjs` for class conflicts across maker placements, equipment, modified items, containers and both visibility settings. Replay the six-CPU fan and pump case with `node scripts/race-sample.mjs builds 1 3`. The sampler fails on duplicate build announcements or a second ascent using the same item.

Run `node scripts/check-attachments.mjs` for coil physics, reach, ties and shared climbs. The online match requires a personal launch and at least four balcony jumps per remaining unassisted bay from each finisher. Count a shared rope or chalk climb only when observed on that racer's client. Both can help the same racer, as on seed 242035. It observes at least one use of the maker’s chalk across the match and rejects a second use of a bag in any round. In the rematch P2 ties a climbing rope on the quay, retrieves it, fails to climb with the loose end alone, then builds climbing chalk, climbs and fastens the other end.

Run `node scripts/check-flight.mjs` to compare six seats on six seeds. The former diagonal flight attempt must hit terrain, recover and finish without beating the mean grounded time by more than 5%. The diagnostic also checks bare hands, spent gloves, interrupted climbs, chalk depletion, clear-air ascent, distinct impact responses and early jump presses before touchdown.

The [Photo 1 checks](photo-1.md) run alongside the six-client match on every successful main release. They exercise the original landscape failure, simultaneous pickup, interrupted use, both sides of the mill, CPU refusal and actual routes. Keep these diagnostics separate from the real lobby proof.

### Round maps

Follow the [round map specification and review](round-maps.md). The Release
build runs these focused diagnostics before publishing.

* `node scripts/check-round-maps.mjs` compares individual generated features
  on 256 seeds with the same legacy maker index and freezes prior receipts.
  It also compares the actual pattern of supports across 1,024 seeds,
  rejecting the retired crag, pine, crag start, a dominant pattern,
  a fixed tower height or insufficient variation in obstacle order.
* `node scripts/check-millwater.mjs` checks the banks, movement limits,
  supported structures, launch access and summit. For generator changes run
  this and `node scripts/check-galleries.mjs` with `--all-seeds` to exercise
  every supported map, including the two balcony paths.
* `node scripts/check-cpu-maps.mjs` admits the generated maker course under
  the actual placement rules, checks the tower hit, both grips and six starts.

The Online match workflow checks the published build. Five guests lock
different values before joining. Each device's reported seed and geometry
must agree with regenerated terrain before building and after racing. Check
Ready, exports, scores, six different automatic draws and the rematch.
`node scripts/check-map-seed.mjs` separately controls browser entropy for
lock, one-shot, repeat, explicit replay and rematch cases. It tests a
focused seed edit through refresh, a stale lobby, and landscape Demo
restarts that return to seed 1 after checking 2 and 8. Set `SITE` and
`RELEASE_SHA` for Pages or run it after a local build.
`node scripts/check-map-scenery.mjs` compares isolated canvas layers at the
same time, revisiting a seed before and after cache eviction. The accelerated
Photo 1 sampler injects its historical sequence in a diagnostic bundle only.

### Generated race regressions

Follow the [race specification and review](race-creation.md). The automated match builds ten items each on P1 and P6, then challenges the final claims from the opposite device. It checks pickup completion separately from flag eligibility and requires the three personal uses before each final ascent. All six clients must agree on the results.

The companion job runs `node scripts/check-build-claims.mjs` through eleven builds per seat in each sharing mode. `node scripts/check-galleries.mjs` rejects a shortcut from a rock and checks the upper route. For changes to the movement envelope or generator, add `--all-seeds` to check every current profile. `node scripts/check-flight.mjs` exercises the bare run and simultaneous summit contacts, including deliberately inconsistent use counts.

Set `SITE` to the published URL and `RELEASE_SHA` to the revision for `node scripts/check-race-hud.mjs`. Without SITE it previews a local build. This measures HUD clearance and observes normal input, action targets, the runner and map, expanded scores, accepted items, private refusals and off-screen rivals. The portrait check keeps the on-screen keyboard. Screenshots go under `test-results/`.

See [CPU race sampling](race-sampling.md) for the accelerated replay comparison, word counts and family checks.

### Computer typing and unaided terrain

Run node scripts/race-sample.mjs typing 42 for seven seeded matches. Each draw records its phrase, seat, WPM, corrections and scheduled submission tick. The diagnostic checks for active controls during typing and stops a stalled race after 120 simulated seconds. The live race has no such cutoff.

[Dhakal et al., CHI 2018](https://userinterfaces.aalto.fi/136Mkeystrokes/resources/chi-18-analysis.pdf) report 51.56 WPM (SD 20.20), 6.3% correction keystrokes and 1.167% residual errors on a keyboard transcription task. The game samples a normal speed per bot per match, redrawing outside 12–120 WPM. It models slips as an incorrect key and a backspace, normalizes for corrections already included in net WPM and submits a corrected phrase. The host sends only the typing state before submission.
