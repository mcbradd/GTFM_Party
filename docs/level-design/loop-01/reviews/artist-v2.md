# Game artist review · Loop 01 · v2

**Signed off for implementation.** I approve [spec v2](../spec-v2.md) at `7763f14`, blob `3d2af9fee265a1dfe0cd27a6a5be2b202b24bdeb`, for [#3](https://github.com/mcbradd/GTFM_Party/issues/3). I independently rechecked the [v1 concerns](artist-v1.md) against the unchanged edition source. All three are resolved in the design. No further specification changes are required for game art.

## Strengths

- **A1 resolved, lines 27–33 and 74.** At portrait follow zoom, the other grip can lie 686.4 logical pixels away. “Both piers” survives that crop and a direct landing inside a band. Matching marks and an unbroken platform edge give the two piers equal standing. Only the current seat's advice changes when equipment runs out. A fresh choice on each landing supports deliberate crossovers.
- **A2 resolved, lines 35–46 and 72.** The stop target precedes a 100 ms crossing. The contact sequence distinguishes sideways movement, release, a funded upward hold and a climb already in progress. It respects [actual launch conditions](../../../../src/games/edition/river.ts) and removes conflicting flag directions. A player following the visible instruction must be able to launch.
- **A3 resolved, lines 58–64 and 74.** Each safe upper landing calls for a fresh tap, matching [the Down edge](../../../../src/games/edition/party.ts#L3181). The real roof has its own location and action. A racer short of credit can see how to recover while a qualified rival still sees a clear path to the flag.

## Weaknesses

The narrow goal bar carries a number, location, task, personal count and action. Its text can wrap at the instant “Stop” changes to a hold instruction. On stacked grips the [number badges and connectors](../../../../src/games/edition/draw.ts#L4901) can obscure the stone. The required composite check addresses both risks. Source and simulation alone cannot establish legibility.

## Opportunities

In the required 390 × 844 sequence, compare the same patch of masonry before contact, during overlap and after a rival leaves. The outlined strokes should stay recognizable against the existing seams. The fascia notch should leave the bright walking surface visually continuous. Inspect this at native scale with motion reduced.

## Threats

A correctly computed cue can still arrive too late to use. Reject a first stopping cue at the band, a lost task under an open draft or a lingering descent order on the roof. Compare the simultaneous wide and compact frames with the recorded controls, doses and footing as v2 requires. The review approves the specification only. Rendered evidence, live verification and any claim about human comprehension remain outstanding.
