# Proof of concept delivery and debugging

[Production plan](production.md) · [Release workflow](../../.github/workflows/pages.yml)

* **Scope check.** Reject any change that does not resolve a necessary [critical-path](production.md#critical-path) dependency. Two-player mode and local multiplayer are extras. Do not schedule checks for them or count them as milestone evidence.
* **Six-player fit.** Check what six players see and control in one simultaneous match without requiring a shared device. Check ownership, simultaneous outcomes, seed changes and agreement on [times and places](scoring.md). Keep unobserved behavior explicitly unverified.
* **Normal iteration.** Use focused [story checks](../studio/schedule.md), automated online matches and required release checks. Run complete sweeps at the integrated slice, content freeze and candidate. The [release spec](../studio/spec.md) governs new modes, live review and commercial comparison.
* **An error occurs.** Reproduce the failure with the shortest action or one relevant check. Fix the cause and repeat that action. For example, if a floating plank sinks under no load, retry that plank in the same water. Use a focused test only when it helps isolate the error. Stop once that behavior works.
* **Publishing.** Build on main, deploy the output to Pages and confirm the expected SHA at [build.json](https://mcbradd.github.io/GTFM_Party/build.json). A failed build leaves the previous site in place. On a bad deployment, fix forward or revert the offending change and confirm the replacement. A public SHA identifies the release. Only play can establish whether it is fun.
* **Community input.** Continue to validate permissions, reservations, filenames and untrusted data. Keep licensing and secret protections. These safeguards apply throughout development.

## Pin Ferry route checks

Run `node scripts/maker-online.mjs` with SITE and RELEASE_SHA. Each client moves after the same count. Rotate the spring user and steer the other five by their own camera at both turns. Keep all 36 finishes, score comparisons, recap and rematch. Earlier results with staggered starts cannot measure the shortcut advantage.

Set CHECK_WALL=1 in a separate run for six unassisted approaches. Compare two walkers, two holds and two repeated presses at the post. Require a return to ground between arcs and six finishes after reversing. The release gate checks intermediate physics ticks in travel.test.ts and ferryWall.test.ts.

## Six-player Estuary return

Run `node scripts/check-studio-board-entry.mjs` with SITE and RELEASE_SHA for the published game, plus ALT_SITE and ALT_RELEASE_SHA for a mixed room. The test opens the board from both menus, edits a malformed invitation with an emulated controller, rejects both wrong-mode attempts, returns the code for correction and checks that reload clears it. It verifies a Quick player and observer separately before six players enter Orders. Run the home, join and access checks alongside this test to retain the earlier Race and Sandbox routes.

Run `node --test tests/unit/studio/district.test.ts tests/unit/studio/districtRoom.test.ts` for the input clock, six confirmations, contested supply, incorrect guest edits, an edit immediately followed by Go, duplicate controls and divergent movement with equal scores. Hold and tap checks also cover the shared travel rules.

Run `node scripts/estuary-online.mjs` for travel, defaults, reveal privacy and supply votes. Then run `node scripts/district-online.mjs` with SITE and RELEASE_SHA pinned to the deployed game. Set ALT_SITE and ALT_RELEASE_SHA together to use three clients of each product. Set EVIDENCE to an empty directory for the results, screenshots and public action log. Run again with `DISTRICT_EXIT=host` to close the host during the first results screen and check the confirmed totals on all five guests.

The second test plays six turns between Pin Ferry and Moth Hollow and locks a seventh order. It tests all six confirmations, a guest vote that changes the supply, movement on both roads, a real Pull and persistent ownership on later Fen visits. It records the common public orders, opening receipts, changes and input batches from a test room. The replay reverses order submission, advances one tick at a time and compares every finish, score, digest and next board. Invites, rejoin tokens and private drafts stay out of the log.

This is a two-course trial with one voted supply to position. A full party must opt into each crossing. A disconnected racing group stops on its last agreed scores. Other destinations keep the trip review. These checks do not qualify the remaining courses, full board lengths or a recovery with replacement racers.

## Moth Hollow field checks

Run `node scripts/studio/panelScreen.mjs` for all three supplies. The screen checks 20 seeds per supply and retains the first bright and shadowed openings. Check the aperture, swarm and carriage at 1, 4, 10 and 60 seconds. Each group of three should catch a different window. A lamp offsets the carriage. Shading it or blocking the light restores the original timing. Remove the swarm, cable or bark to check the effect on actual landings. Replay both windows and the supply route for all six seats. The raft jump requires a recorded landing. The ordinary Post Road must match its complete trace on each opening.

Run `node --test tests/unit/studio/panelPack.test.ts tests/unit/studio/panelReturn.test.ts` for field agreement, refusals, stock, scoring and the first three contests. These tests run the six seats in simulation.

Run `node scripts/studio/fenScreen.mjs` for the two returning encounters. Each combination of pad or wayflower and Gear, Leaf or Sail checks 20 seeds. Race both selected starts, then replay the early and late approaches as well as the supply crossing. Remove the shower, hopper escape or pad to test the lift. For the bloom, remove the shadow, growth or petal. Neither cut may disturb the Post Road. A held press cannot spend the rinse valve or shutter.

Run `node --test tests/unit/studio/fenPack.test.ts tests/unit/studio/fenReturn.test.ts` for exact admission, shared use and a full rotation. On board seed 21, P2 spends the nectar and all six racers encounter the empty socket on both returns. On seed 1 they reach the wayflower before the pad. Confirm the new maker can lock another order after P6. These are simulation checks.

## Pin Ferry field checks

Run `node scripts/studio/spillScreen.mjs` for Gear at the repair leak. Repeat with `SPILL_SUPPLY=L` and `SPILL_SUPPLY=S`. Use separate EVIDENCE directories or the separate defaults. Run `node --test tests/unit/studio/spill.test.ts tests/unit/studio/spillPack.test.ts` to check the last uncollected twig, simultaneous grips, spending at another landing and commitment of the final seal. An intact rack lets the beavers plug the leak before the bucket fills. Divert the twig or clear the plug and the loaded bucket hauls the ferry back. The punt can push the ferry even with a sealed leak or a broken hoist line. On the last step a sealed leak sends Millwater back to the wheel. An open leak selects the sorting fork.

Run `node scripts/studio/wheelScreen.mjs` for Gear at the return wheel. Repeat with `WHEEL_SUPPLY=L` for Leaf and `WHEEL_SUPPLY=S` for Sail. Leave EVIDENCE unset for separate output directories or give each run a distinct directory. Each supply checks 20 seeds, both landings and activity at 1, 4, 10 and 60 seconds. At the two retained starts, the first return changes which three of the six riders catch the deck. Replay the controls and compare every position, contact, finishing tick and final shaft speed. Removing fish, flow or the return line must prevent the ordinary ferry crossing. Jamming the wheel must leave the Post Road open. The punt can rescue the ferry without restarting the wheel.

Run `node --test tests/unit/studio/pinWheel.test.ts tests/unit/studio/wheelPack.test.ts` to check the six confirmations, fallback and the last valid use of each part. Only a fresh grounded pull at the correct grip can act. Spent supplies stay gone at the other machine. Changing the voted kit cannot restore a used peg or pin. A ferry with its pin already removed starts free. Only a new board restores the stock.

Run `node scripts/studio/forkScreen.mjs` for Gear. Repeat with `FORK_SUPPLY=L` for Leaf and `FORK_SUPPLY=S` for Sail. Use a different EVIDENCE directory per supply or keep the separate defaults. For each supply the screen tests the first 20 unsigned seeds and checks the full motion of the raft and any punt against the Post Road and gates. It keeps the first qualifying wheel-first and spill-first starts for Great Wheel and Repair Berth. Each site has its own pair of receipts. Compare inputs, millimetre positions, raft and punt contacts, final gauge readings, finish ticks and a minute of water and fork movement.

Check all six takeoffs together. On the first approach the early jump reaches the raft. In the second opening the same jump misses. Wait on the upper deck before jumping to make the crossing. Removing the water feed breaks both shortcuts. Blocking the beaver leaves a stopped log. A fresh pull at the hammer frees it. Holding the control from spawn cannot. With no log, the hammer alone cannot carry the raft. The unassisted road takes 1,686 steps in either opening.

Leaf needs six metres of spill flow to saturate the live willow and wedge the latch. The log still has to push the fork. With Sail the first grounded pull at the mooring line casts off the punt. Its bow can push the raft even with no log. The gauge must then read zero. No rider can stand on the punt until it launches. A cast into another rider fails without spending the class. After a contested release all six can cross on the same decks. A return trip checks the installed template first, removes spent stock, then seals the exact scene all six must reproduce.

Run `node --test tests/unit/studio/fork.test.ts tests/unit/studio/forkPack.test.ts tests/unit/studio/forkSupply.test.ts tests/unit/studio/forkVote.test.ts` for contested ownership, time and reconstruction boundaries. In an installed field only the simulation may report the observed angle and finish the race. A projected trip can use a C3 fixture. It cannot issue an installed field result.

## Single jump regression

Each of six racers can start one ordinary jump from a supporting face up to 42° from horizontal. Holding Jump cannot repeat it. A new press can take effect on landing. Touching a wall, turning, equipping a tool or sitting on a board cannot grant another impulse. Powered transport uses a separate action.

Run `node scripts/check-studio-single-jump.mjs` for movement changes. The required `check-landscape-motion.mjs` release step runs this automatically. Keep the 42° ride control alongside the steeper board and bike cases. In the accepted 45° setup, use a fast skateboard at tick 3, steer from tick 15 and jump at tick 25. Before J09 every seated driver could gain 271 px on the board alone. Require the board to stay inside its single-jump envelope and return to the bank, including under repeated input. The type and placement checks run in simulation.

Run `npm run qa:test-interactions` to compare equipped and unequipped trajectories every tick and reject injected one-frame boosts. The original rope fixture uses generation 8. Keep the live Demo and the current wall separate. Set `SITE` and `RELEASE_SHA` for `node scripts/check-studio-wall.mjs` and `node scripts/check-studio-demo-flight.mjs`. The first measures held and repeated presses against a real wall. The second checks for visible equipment during powered ascent. Run the online match below for route and scoring regressions.

## Automated online match

For the shared sandbox, run `node scripts/sandbox-online.mjs` with `RELEASE_SHA` set to the published commit. Six isolated browsers check the loaded revision, a solo start without CPUs and drop-in access to earlier items. Six simultaneous requests must yield one bucket. Check that aliases, a duplicate inside a chest and a conflict later in a list leave the entire draft editable. Accept repeated colors on distinct items. Verify all 18 numbered carryables on every client through a guest exit, rejoin and tab replacement. Closing the host ends the session. A new session can claim the crate again. Keep the separate contested pickup and release check.

The [Online match workflow](../../.github/workflows/online-match.yml) follows successful main releases. It runs independently of publishing and checks the public build against the release SHA. The [runner](../../scripts/online-match.mjs) uses six isolated Chromium sessions, real lobby connections and ordinary game controls. It reads course links and match results through each page’s clipboard boundary. It never substitutes CPU seats or injects simulation state.

For all six rounds, compare every client's Ready map and objectives with the authoritative seed. Check that P1 and guests race immediately after Ready without an editing phase. Exercise contested claims, individual tasks and three different effective personal creations per finisher. Compare first valid finishes, countdown, placements, misses, exported results and the first rematch. A valid round can have one to six finishers. Check that competing claims cannot leave everyone without a legal route. Report the observed finish count. Reproduce with `npm run match:online` after installing dependencies and Playwright Chromium. Set `RELEASE_SHA` to pin the expected revision.

Use focused checks for simultaneous first arrivals, the final inclusive tick and early completion by all six. An invalid flag contact must leave the clock counting up. Confirm the deadline at twice the first qualifying tick. A diagnostic timeout signals a failed probe and must never end a live race.

Investigate failed runs using the reported round and assertion. Distinguish connection failures from gameplay failures. Fix forward and repeat the affected interaction unattended. Keep physical devices and subjective experience separate from browser evidence.

### Room recovery and compatibility

Use the target site's build.json to set SITE to its base URL and RELEASE_SHA to its deployment sha. Pass RELEASE_UPSTREAM from the upstream field for the extension match. A client must load the exact deployment bundle. Invitations bind to the shared source. Repeat admission in both directions when that contract changes. The compatibility publisher owns its shell, release automation and default appearance. Its game source comes from main.

Run the relevant scripts serially with Node to avoid competing for browser time.

* [Guest](../../scripts/check-studio-guest.mjs) covers explicit departure, connection loss, silence, return before expiry, review, Resume, closed claims and watching through settlement.
* [Standby](../../scripts/check-studio-standby.mjs) checks all ten guest connections and replaces the returning seat's links. A backup connection grants no input authority.
* [Stop](../../scripts/check-studio-stop.mjs) checks that five survivors recover the same course without exposing the invitation, awarding a finish or saving private text. The maximum interruption is 13 seconds.
* [Touch](../../scripts/check-studio-touch.mjs) covers cancellation, focus changes and navigation. [Gamepad](../../scripts/check-studio-gamepad.mjs) uses simulated devices. Run the [keyboard and pointer checks](../../scripts/check-studio-access.mjs) separately.

* [Partition](../../scripts/check-studio-partition.mjs) tests a delayed finish acknowledgment and expired presence. An isolated host must stop. An authenticated returning player may confirm contact while reviewing CPU cover. Only current controllers can approve a result.
* [Focus](../../scripts/check-studio-focus.mjs) delays the queued close event after Stay. [Viewport](../../scripts/check-studio-viewport.mjs) checks simultaneous movement, draft retention, cancellation, composition and the shared course at phone sizes.

### Round maps

Follow the [landscape contract and audit](landscape.md). Release runs the following checks against the release source before deployment.

* `node scripts/check-landforms.mjs` checks all supported seeds, normalized course silhouettes, obstacle orders, sky, hill grades, cliffs, lake depth, interactive clusters, start and finish.
* `node scripts/check-landscape-motion.mjs` tests six bodies in one simulation, alternative lake solutions, uphill jumps, gear, rolling, diving, deliberate flight, destructible structures, and attacks on the credit ledger.
* `node scripts/check-landscape-races.mjs` finishes each order with real inputs, then tries bare and single-tool shortcuts.
* `node scripts/check-ecology.mjs` inventories physical stimuli and checks reaction chains, suppression, order independence and credit.
* `node scripts/check-cpu-maps.mjs` opens seeded objectives on the current and preceding generations. `check-round-maps.mjs` and `check-millwater.mjs` preserve earlier course receipts and historical terrain checks.

The Online match workflow checks the published build. Five guests lock
different values before joining. Each device's reported seed and geometry
must agree with regenerated terrain at Ready and after racing. Check
exports, finish times, six different automatic draws and the rematch.
`node scripts/check-map-seed.mjs` separately controls browser entropy for
lock, one-shot, repeat, explicit replay and rematch cases. It tests a
focused seed edit through refresh, a stale lobby, and landscape Demo
restarts that return to seed 1 after checking 2 and 8. Set `SITE` and
`RELEASE_SHA` for Pages or run it after a local build.
The companion job also checks the actual Demo and race HUD on Pages. It renders cutaways, effect states, live collision edges and the overview from the matching source with `check-landscape-art.mjs`.

### Single jump measurements

The required landscape motion check imports `scripts/check-studio-single-jump.mjs`. It drives six real capsules against both faces of steep props. The 455 px/s launch under 1,300 px/s² gravity gives a theoretical rise of 79.625 px. Confirm one impulse on hold, no extra rise on rapid presses and a new launch only after a real landing. Reject climbing with chalk, gloves, ladders, ledges and Jump-assisted equipment. Each release also runs `node --test tests/unit/studio/travel.test.ts` for Quick. It covers steering, grip, edge departures, rotation, repeated input and six racers sharing moving support.

For the [public checks](#single-jump-regression), set `RELEASE_UPSTREAM` as well for Chibinauts. Measure P1 under continuous steering at the 798 px cliff on seed 1. Match six active devices to six racer positions and check an unpowered landing on seed 151343. Repeat after changes to controls, contact, equipment, terrain or replay. Keep per-build traces under `test-results/` outside `playwright/`. The browser runner clears only its own subdirectory at startup.

### Generated race regressions

Test late builds on P1 and P6 and challenge claims from the opposite device. `check-build-claims.mjs` exercises shared and private reservations. `check-attachments.mjs` exercises knots, misses and powered travel. Separate historical shared-line fixtures from current personal flight. Probe bare walls, repeated jumps, corners, trees, buildings, rival tools and midair attempts to reuse a grounded launch. Verify ascent with legal equipment and reject one-item finishes across all obstacle orders. The explicit older versions in scenery, galleries and flight protect archived course links. Run `node scripts/race-sample.mjs photo-1` for accelerated six-seat simulation. None of these diagnostics replaces the six-client match.

Set `SITE` to the published URL and `RELEASE_SHA` to the revision for `node scripts/check-race-hud.mjs`. Without SITE it previews a local build. This measures HUD clearance and observes normal input, action targets, the runner and map, expanded standings, accepted items, private refusals and off-screen rivals. The portrait check keeps the on-screen keyboard. Screenshots go under `test-results/`.

See [CPU race sampling](race-sampling.md) for the accelerated replay comparison, word counts and family checks.

### Computer typing and unaided terrain

Run node scripts/race-sample.mjs typing 42 for seven seeded matches. Each draw records its phrase, seat, WPM, corrections and scheduled submission tick. The diagnostic checks for active controls during typing and stops a stalled race after 120 simulated seconds. The live race has no such cutoff.

[Dhakal et al., CHI 2018](https://userinterfaces.aalto.fi/136Mkeystrokes/resources/chi-18-analysis.pdf) report 51.56 WPM (SD 20.20), 6.3% correction keystrokes and 1.167% residual errors on a keyboard transcription task. The game samples a normal speed per bot per match, redrawing outside 12–120 WPM. It models slips as an incorrect key and a backspace, normalizes for corrections already included in net WPM and submits a corrected phrase. The host sends only the typing state before submission.
