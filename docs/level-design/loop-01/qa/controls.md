# Independent player and packet checks on cfca820

[Spec v2](../spec-v2.md) · [Control receipt](controls.json) · [Runner](../../../../scripts/level-qa/check.mjs)

The receipt covers candidate source tree `e0e4e02095808d376d474e1fe9779af208aee055`. Recheck after gameplay changes. The seven focal rounds each produced six valid finishes.

| Profile and deliberate action | P1 finish tick | Credit earned on roof |
| --- | ---: | --- |
| 187409, P2 maker, nearer left after shared line and pole | 4048 | Skis |
| Same approach, crossover on next landing | 4170 | Skis |
| 41795, P2 maker, nearer left after shared line and pole | 4261 | Bicycle |
| Same approach, deliberately right | 4363 | Bicycle |
| 11551, P1 maker, suggested right and first return | 4288 | Skis |
| Same maker, continuing to the flag short of credit then returning through all three layers | 4500 | Skis |

The controller uses physical key bindings via DOM events, including the ten-tick online input delay, and the crossing form. A recorded opening supplies timed directions and submissions until the first ascent. It combines the baseline CPU traces with deliberate adjustments. Human words do not reserve a private CPU draft. On 11551 the player submitted stairs earlier to beat a rival. On 41795 a later upward press let the line settle before vaulting. The exposed trials keep P4’s rope, P1’s pole and the two credits, then wait to choose new ground gear until the displayed remedy. From that point [the reader](../../../../scripts/level-qa/read.mjs) sees goal text and its own action history. Physics recording is separate. Timing and decisions are automated, with no measurement of human reaction or perception.

The crossover demonstrates simultaneous chalk ascents at similar heights on opposite sides (tick 2410, P1 and P4) and the same side (2729, P1 and P2). The clipped support stays named. Every player chalk press in this panel spent a single dose and reached the intended floor. 11551’s bank has only a valid right center. Both are available on the elevated floor. The midpoint checks call the production selector on that geometry.

## Mixed peers

Two independent browser worlds, human P1 and P2 inputs, four CPU racers and ordered packet copies exercised profile 80849. The host prepared a step per frame. The guest rendered HUD every third step. Both ran the ordinary ordered simulation at 120 Hz. The test compared all six racers **before** applying each finish update across 26,318 sampled states including four starts. A reset into the following round matched for 91 additional states. The comparison includes unrounded positions, doses, credits, layer, gear, controls, CPU side and recovery phase. Earlier setup rounds are scored and retained, including misses.

To exercise returning from above even when the CPU would wait on the roof, one extra legal upward press on both peers sent P5 up one layer at tick 3642. The regular CPU then attempted skis. P1 claimed them through the form at 3880. P5's rejected request at 4056 left two accepted builds. A bicycle succeeded at 4458. P5 dropped once at 4460, earned credit at 4485 and finished at 4694. The 60-second diagnostic deadline also covers the earlier setup rounds. All six in this focal race finished before tick 5400.

## Reproduce

Run `node scripts/level-qa/check.mjs` and `node scripts/level-qa/frames.mjs` with installed project dependencies and Playwright Chromium. Optional first argument selects an output directory. The Vite instruments operate in test-results only. Test profiles, recorded openings and CPU word priorities are explicit in inputs.json. The commands use ports 4557 and 4554 respectively. The first writes compressed activity and traces, with SHA-256 over the uncompressed JSON. The second paints actual composite frames at 1440 × 900 and reduced-motion 390 × 844. A paired view compares the maker and a qualified guest. These checks use a diagnostic clock and an in-process ordered transport. Publication and six real client connections require separate verification.

The first harness trials exposed word conflicts and an early pole press. A paired capture initially lost the host's controls when the guest focused an adjacent editor. The paired visual script now keeps the guest neutral during those pauses and submits the form without taking host focus. The mixed replay uses actual focus changes. Initial assertions expected a JSON null for a browser undefined and looked for only P2 at the opposite grip. Both were corrected before the recorded run.
