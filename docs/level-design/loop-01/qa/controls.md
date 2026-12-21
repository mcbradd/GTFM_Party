# Independent player and packet checks on 1b0ca4d

[Spec v2](../spec-v2.md) · [Control receipt](controls.json) · [Runner](../../../../scripts/level-qa/check.mjs)

The receipt covers candidate `1b0ca4d2fec46d5ab46f3c4ee0da85987244c714` with source tree `9153133e2164e919a8401a205e56f808baf36a3d`. All six racers finished in each of the seven focal rounds. A separate negative control intentionally exhausted the maker’s supply.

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

## Depletion and simultaneous cues

An additional [depletion check](depletion.json) deliberately released Up during the sixth chalk ascent on 11551. The dose stayed spent. At tick 3800 P1 and P2 stood 2.74 units apart on the same pier. P1 saw “Need climbing gear” while P2 saw “Both piers · Hold ↑ Chalk ×1”. At 3815 only P2 was climbing. P1 requested stairs again, saw the live rejection and retained two accepted builds. With no other input P1 missed and took −5 as maker. The other five finished. All 5,401 sampled states matched across the two worlds before the guest took the result.

The updated [frame probe](../../../../scripts/level-qa/frames.mjs) records both visible status messages and rejects stale accepted-build instructions. The 80 native captures include 187409 at 2355 and 11551 at 2270 and 4031. The spent pole and stairs instructions identified in the first [art review](../reviews/artist-render.md) disappeared in both viewport sizes. Frames named `11551-empty-3800-P1` and `11551-empty-3800-P2` show the simultaneous cues. The depletion probe keeps P1’s movement neutral after the release.

## Mixed peers

Two independent browser worlds, automated P1 and P2 keyboard inputs, four CPU racers and ordered packet copies exercised profile 80849. The host prepared a step per frame. The guest rendered HUD every third step. Both ran the ordinary ordered simulation at 120 Hz. The test compared all six racers **before** applying each finish update across 26,898 sampled states including four starts. A reset into the following round matched for 91 additional states. The comparison includes unrounded positions, doses, credits, layer, gear, controls, CPU side, recovery phase, walk attempts and the corrected roof and airborne bookkeeping. Earlier setup rounds are scored and retained, including misses.

P5 reached the summit through ordinary CPU movement. The host used its first summit draft to request a sail. It was accepted at tick 4188 and left the racer at 2/3. P5 began typing skis at 4212. P1 submitted skis through the form at 4380. P5's request was refused at 4512. Three accepted builds and two personal uses remained. A bicycle succeeded at 5022. P5 tapped down at 5024, 5048 and 5074, earned credit on the roof at 5099 and finished at 5294. The 60-second diagnostic deadline also covers the earlier setup rounds. All six in this focal race finished before tick 5400.

Only the host marked the first summit draft checked. The guest lacked this private flag, yet the movement and score traces matched. Both peers cleared their state on reset. The earlier intervention at tick 3880 took skis before P5 began typing them. The final replay delayed the rival's submission and subsequent sprint by 500 ticks to restore a real mid-draft refusal. The updated CPU reached the summit without the added upward press used in the first diagnostic.

## Ground choices exhausted

Two additional all-CPU replays exercised the remaining jump before the flag after rivals claimed the available ground gear. These cases were identified in earlier comparisons and are only regression checks. The observer read the recovery advice function separately from drawing. The 45-second host confirmed the proposed item, the actual airborne effect and the third personal key, with no walk or drop order.

| Profile and seat | Accepted | Airborne credit | Finish |
| --- | --- | ---: | ---: |
| 344513 P1 | Anchor at 4332 | 4392 | 4392 |
| 351671 P5 | Brake at 4614 | 4673 | 4682 |

On 344513, the CPU found the anchor through its ordinary draft and earned the final credit on a jump in place. On 351671, P5 jumped one tick earlier than on `57327b8` and finished one tick sooner. P4 missed the 45-second limit on the original and corrected builds. The [equipment checks](guards/README.md) reran independently with the longer timer and recorded that rival at 5888. This evidence is specific to the recorded candidates and does not rule out losses on other profiles.

## Following the summit prompt

A separate [player replay](../../../../scripts/level-qa/summit.mjs) followed the maker through a recorded opening on 344513, earning two uses with fins and stick. Starting at tick 3900 the controller acted only on the displayed advice, with 432 ticks budgeted for the word. In the [previous build](summit-prior.json), `57327b8`, “Need another item use” led to no action. P1 missed and took −5. An informed player could already have jumped with an anchor, as the CPU did.

In the [corrected race](summit-player.json), P1 saw “For jumps · Try equip anchor” at 3899 and “Finish typing” during entry. The form submitted at 4332. “Jump with anchor” appeared at 4344, and the key press reached the simulation at 4354. The brake activated in the air at 4412, earning the third use and finishing in third place. P1 scored 4 including the maker bonus. The other five finish ticks were identical across the two replays. This tests whether following the prompt can work. It does not predict how often players will notice it.

## Reproduce

Run `node scripts/level-qa/check.mjs`, `node scripts/level-qa/frames.mjs` and `node scripts/level-qa/summit.mjs` with installed project dependencies and Playwright Chromium. Optional first argument selects an output directory. The Vite instruments operate in test-results only. Test profiles, recorded openings and CPU word priorities are explicit in inputs.json. The commands use ports 4557, 4554 and 4555 respectively. The first writes compressed activity and traces, with SHA-256 over the uncompressed JSON. The second paints actual composite frames at 1440 × 900 and reduced-motion 390 × 844. A paired view compares the maker and a qualified guest. The third command records four native frames and the player remedy, writing its receipt before asserting that both prompts appeared. The old runtime fails this assertion. These checks use a diagnostic clock and an in-process ordered transport. Publication and six real client connections require separate verification.

The first harness trials exposed word conflicts and an early pole press. A paired capture initially lost the host's controls when the guest focused an adjacent editor. The paired visual script now keeps the guest neutral during those pauses and submits the form without taking host focus. The mixed replay uses actual focus changes. Initial assertions expected a JSON null for a browser undefined and looked for only P2 at the opposite grip. Both were corrected before the recorded run.
