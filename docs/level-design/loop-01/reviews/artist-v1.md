# Game artist review · Loop 01 · v1

**Changes required.** Issue [#3](https://github.com/mcbradd/GTFM_Party/issues/3), [spec v1](../spec-v1.md) at `0c52a0e`, blob `d5dd6815d19e68287ba46ba69b0bc5ba16f30cb8`. Reviewed independently against `b868a2c` with the same edition runtime as `a8dddaf`.

The maker and five rivals need to recognize a choice, stop on a usable face and recover missing credit from six independent views. A passing CPU comparison could still leave a player seeing just one route or pressing the wrong control.

## Strengths

- Using the real bearings protects the open arch. Equal marks on both piers teach a repeatable landmark. Keeping personal instructions local lets two racers share one grip while a third changes sides.
- The [discovery record](../findings.md) has 34,253 right-side second chalk launches out of 34,253. The [paired probes](../qa/README.md) establish a playable alternative and actual recoveries. Neither measures a player's ability to see them.

## Weaknesses

**A1 · Both options can exist while one is invisible** (lines 27–31, 53). At 390 × 844 with zero safe-area insets, the arena spans the width. [Follow](../../../../src/games/edition/courseView.ts) uses zoom 2.6 and puts the player at logical x 335–420. The other grip is 264 × 2.6 = 686.4 logical pixels away. From either center its counterpart is outside the 1,000-pixel frame. At the midpoint even the left center can clip. The overview draws one bearing per level. A nearer-side arrow alone reinforces the impression of one route.

Require a compact, neutral indication of both legal faces on approach even if one is cropped or hidden, for example “Both piers” alongside the existing distance. Distinguish it from an instruction to move. At contact give the local action priority, with no horizontal order. Never change camera framing. Recompute on the next landing and on a return from above. Remove any unavailable option.

**A2 · Contact and launch are different moments** (lines 30–32). At 280 units/s an unimpeded walk crosses the 28-unit band in 100 ms. [Ascent](../../../../src/games/edition/river.ts) requires neutral horizontal input. An immediate “Hold ↑” while running risks an ordinary jump. Show where to stop *before* entry. Within the band show “Stop” while steering, release if Up is already held, then the fresh hold with actual doses when eligible. An ascent, rope action or higher-priority tool must supersede the entire instruction. Suppress the default flag bearing too.

## Opportunities

**A3 · Make the roof unmistakable on a second visit** (lines 43–46). [The HUD](../../../../src/games/edition/party.ts) currently calls negative-y layer zero “Heights”. Three foreground ledges and the roof share the [ivory platform edge](../../../../src/chibinauts/art/world.ts). “Down to the mill roof” gives no clue that each layer requires a new Down press. Use the existing goal bar to name the actual roof on arrival. Prompt a tap on each grounded upper ledge, release if held, then replace that instruction with the real ground action on the roof. Clear recovery immediately upon earning credit. Keep the maker task visible throughout.

Reuse the [muted supports](../../../../src/games/edition/millwater.ts) and draw the paired marks near the foot of the uprights, with a dark keyline against the cap. Put the notch on the fascia below the continuous walkable edge. Preserve that silhouette so a mark cannot read as a hole. Reserve an upward arrow for a valid action.

## Threats and acceptance

[Props, bodies, connectors and badges](../../../../src/games/edition/draw.ts) can cover a mark in that order. A world-space point inside the canvas proves little. Add these observations to the existing unattended checks, retaining actual composite frames with seat, tick, course, viewport and input state.

- **A1** Compare independent 390 × 844 and wide views of the same six-racer landing. Include opposite grips, midpoint and a stacked grip. Check that both choices are discoverable before commitment, even with a clipped pier. Confirm one racer's depleted kit cannot extinguish a rival's action. Check the next landing after changing sides.
- **A2** Capture a continuous approach, moving contact, stop, held-Up landing, release and second launch. Read the HUD and inspect the composite at native size, including reduced motion. Fail if the action first becomes apparent only during the crossing, a badge hides the sole cue, or the prompt contradicts the input state. Check the local number, maker task and action remain legible with the draft open.
- **A3** Follow a documented 2/3 recovery down through the ledges, onto the roof and back to the flag. Check each new press, the location change, and removal of the drop cue after credit. Compare a qualified rival's concurrent view for stale or shared instructions.

These are specification findings from source, projection arithmetic and archived play evidence. The proposed marks have yet to be rendered. Human comprehension and enjoyment remain unmeasured.
