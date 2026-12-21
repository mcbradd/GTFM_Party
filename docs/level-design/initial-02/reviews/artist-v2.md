# Initial 02 · Game artist review of v2

**Signed off for the implementation trial.** I reviewed [v2](../spec-v2.md) at `27183a2`, blob `4584c4e717c76cecfe7b51f0aa1d437ae2444331`. Lines 15–30 resolve both [v1 objections](artist-v1.md). Candidate render approval still requires native Demo evidence.

## Strengths

The single bright top at y304 identifies a fixed part of the bank. Local suppression of the buried y320 stripe accounts for the [bank drawing order](../../../../src/games/edition/millwater.ts) and [ivory trim depth](../../../../src/chibinauts/art/world.ts). The intact strip beside the crate shows where the step begins.

## Weaknesses

A 16-unit rise can disappear behind feet when racers converge. The required phone and desktop approach and departure frames allow a check against projected edges on either side of that overlap. A visible step after the pack leaves alone would be weak evidence.

## Opportunities

I verified the four cases against the existing [trial ledger](../evidence/trials.jsonl.gz). Room 19855 turn 5 has bare arrivals at ticks 203, 216 and 261. Room 4288 turn 2 retains the flat edge. Together they isolate what the bank treatment adds without changing CPU behavior.

## Threats

At 48116 turn 5 the plank starts at x356.20, level with the stone. Paint bridging the 16.20-unit gap would misrepresent the rescue. At 29968 turn 1 the seated plank starts at x302, leaving 22 units of exposed stone below its y288 top. V2 requires both geometries to read correctly during play. No further design changes requested.
