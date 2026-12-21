# Game art check · Shared chalk at the mill

**Changes required on `49cf1dd`.** I checked the [v2 requirements](../spec-v2.md#what-each-racer-sees-and-controls) against selected native composites from `test-results/p2/frozen` and the [control record](../qa/controls.md). The metadata beside all 100 PNGs matches source tree `b8d6395a5189e9b978895ed379696f1bec3b8246`. There are 24 portrait and 76 wide frames.

## Blocking observation

In `outside-1753-P1`, the generic climbing chalk label covers most of the sack and the top of P1's number. Only the vertical stroke of the digit is left. The label also covers the sack throughout `aligned` at P1 ticks 1705, 1717, 1732 and 1747 and on P2's view at 1753. “Pickup · Held · Rigidity 10/10” describes attachment metadata. It can be mistaken for possession while the local racer still has zero doses.

[Drawing](../../../../src/games/edition/draw.ts) reserves space for the sack when arranging numbers, then draws the [generic label](../../../../src/games/edition/itemIdentity.ts) over both. Suppress the redundant chalk label during this interaction or move it clear and avoid the possession ambiguity. Recheck the outside miss and both aligned views at 1753. The unsupplied seat needs a recognizable active sack and a readable badge. The supplied seat needs the faded body, its own count and no search order.

## Other observations

- The portrait opening points to the bank. The lens, ground bracket and labels distinguish launch from detour, reject overlap through release and restore the original placement after cancellation or undo. Moving only the stone changes the observation. The wide detour preview agrees.
- On 113150 the cropped portrait at 2856 gives distance, height and obstacle. Typing takes priority at 2914 and the directional jump returns by 2960. The retained partial draft still has a secondary typing suggestion. The primary direction and local digit remain readable.
- On 192467 P2 sees the refusal and “Chalk → 184” together at 1987. The view switches to the mill and six doses by 2092. The late sequence at 1975, 1978 and 1981 changes from launch guidance to the deployed supply and then to the committed wing climb. The trace records a miss. No return order interrupts that climb.

This review covers local automated captures. Human comprehension and public delivery remain unverified here.
