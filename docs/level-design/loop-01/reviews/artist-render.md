# Game art check · Rendered mill approaches

**Signed off for the corrected render on `2bcd64d`.** The conflicting tool instruction documented below is resolved. I compared native 390 × 844 and 1440 × 900 composites at the same ticks. All 70 records in `qa/mill-2bcd64d/frames/frames.json` and the three in `empty.json` match the revision's source tree `10868a37115076a7aa55df5f6b87208fd71665cc`. None carried a stale status message.

- **One action.** Both viewport sizes show “Hold ↑ Chalk ×6” at 187409 tick 2355 and 11551 tick 2270, and “Try equip skis” at 11551 tick 4031. The former pole and ladder instructions are gone. The overview remains clear. A tiny empty status background remains visible without covering a cue.
- **Independent views.** At 11551-empty tick 3800 the two racers overlap at the same grip. P1 sees “Need climbing gear” and 2/3. P2 sees both piers and one chalk dose. At 3815 only P2 is climbing. Both local numbers stay readable.
- **Transitions.** I rechecked the portrait rope handoff, stop and release, crowded return, open draft, all three tap and release pairs, roof walk and 3/3 jump. Each current instruction remains readable with the goal. This sign-off covers the supplied corrected frames. The earlier preview below records the original defect.

## Original review

**Changes required on `cfca820`.** The [signed v2 guidance](../spec-v2.md#what-each-racer-sees) calls for one current action. The goal bar passes the sampled transitions. A second, persistent instruction contradicts it.

## Blocking observation

The accepted-build status still prints [`buildHint(built)`](../../../../src/games/edition/party.ts) after the one-use tool has been spent. At `187409-portrait-2355` the player sees “Hold ↑ Chalk ×6” and “Jump to pole vault · Stop first”. At `11551-portrait-4031` the same line tells a racer at the flag to jump up a ladder while the task calls for skis. The six-client preview repeats the conflict in `P3-ready.png` with the fan and `P4-ready.png` with steps. On portrait the outdated text also crosses the overview.

Retire obsolete action text during mill guidance. Keep current rejection feedback and a factual build receipt if needed. Recheck the cited frames, the rope transition and the three recovery taps on the corrected build. Only the currently usable action should issue a control instruction.

## What remained readable

- **A1** Both choices are named with a cropped pier on 11551 at tick 2231. On 187409 the separate grips at 2410, midpoint at 2662 and crowded return at 2729 preserve the local number and goal. Even where a body covers the chalk, the bright platform edge stays intact.
- **A2** On 187409 the goal switches from rope to shared climb at 2056–2057. On 11551 the approach, stop, hold and climb read distinctly at 2231–2281, followed by release and another hold at 2514–2524.
- **A3** On 11551 the open draft at 4100 leaves the objective visible. Three tap and release pairs precede the roof walk at 4276, the 3/3 jump at 4286 and the finish at 4500. At paired tick 4276 P1 sees a 2/3 ski walk and P2 sees its own 4/3 flag guidance.

Inspected native composites in `qa/mill-controls/frames` (390 × 844 reduced motion and 1440 × 900 wide, using `paired.json` for simultaneous seats) and `release/preview-1797857657550` in the external evidence archive. These observations concern visible instructions. Human comprehension and public deployment were outside this review.
