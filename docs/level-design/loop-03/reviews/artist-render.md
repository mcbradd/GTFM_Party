# Game art check · First ascent

**Art sign-off on `db80b12`.** The overlap is resolved. I reviewed the 28 changed native images and ten lower-left touch frames in `player-db80b12/fe5c0c5b`. All 156 frame records match source `fe5c0c5bf6017ae9e4efaf0c8a2922bff2fc5004`.

- In `visible-1774-P2` the stone label clears the full racer, badge and ball. It sits below the bank in both grip and both adjusted rope frames cited below. The maker's four wide placements keep the sack, bracket and alignment label visible. The six-client preview `preview-1797878908109` also shows P2's launch order, side and height in a crowd, then the ball and six doses.
- Clearing the portrait draft removes the match suggestion. A drag across the racer at y278 can still mask the number. Repeating at y460 keeps it visible through the release cue at 2252, pointer-up at 2258 and contact at 2280.
- I excluded the first wide P1 still in each of the 12 paired race sequences. In each, all 6,080 sampled header pixels match the paired P2 view shifted right by 75 pixels. These captures cannot verify a separate P1 camera.

## Original review

**Changes required on `3c4146f`.** I checked selected native frames against [v2](../spec-v2.md). All 146 PNGs in `test-results/p3/aeb1b58f` have metadata matching source `aeb1b58fe39685c9eb019a0a81d3e0169cb61f7a`.

## Blocking overlap

The [item label](../../../../src/games/edition/draw.ts#L5140) for the stone covers P2 from the eyes down, including the ball, at receipt in `visible-1774-P2`. It clips the local number in `grip` at 1744 and 1759 and `adjust` at 2116 and 2119. In the maker's `wide-placed-launch`, `wide-placed-left` and `wide-placed-right`, the chalk label covers almost the entire sack. Keep the label clear of the local racer and number during ascent and the marked sack during placement. Recheck these exact views.

## Other observations

- Both widths show the bank locator and distinguish mirrored starts during drag and after reopening at fit scale. Blockage, denied release, undo and restoration give distinct feedback.
- Guided P2 sees the launch order, rightward correction, release and six doses at 1720, 1741, 1759 and 1789. Center and steps stay straight. Grip names the pier. The shared rope replaces steering in the crowded pending sequence and the adjusted rider receives six doses at 2/3.
- Portrait typing and refocus work. “Choose a match or keep typing” persists with an empty draft through landing. The primary action remains readable. One drag at y278 places the stick over P1's badge at release. This depends on thumb placement. Repeat lower left. The visible release at 2252 precedes pointer-up at 2258, scheduled release at 2268 and contact at 2280.

These local captures establish neither human response time nor public delivery.
