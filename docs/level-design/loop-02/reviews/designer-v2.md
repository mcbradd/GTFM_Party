# GTFM_Party · Loop 02 · Independent game design SWOT, second review

**Signed off for implementation.** I approve [spec v2](../spec-v2.md) at `999f1e94c76c5647c0d22794ace18b3843c64233`, blob `b765bd81d0549a74f036eb03bdb7d3543f94ff77`. All three [prior concerns](designer-v1.md) are resolved in the specification. I found no new design blocker. This review covers the proposed behavior and tests only. The candidate, unseen panel and public release remain unverified.

## Strengths

- **D1 closed, lines 15–19 and 58–61.** One maker moves the bag on the same course. Racing both actions on each reopened layout must reverse which action finishes earlier or succeeds. At least one comparison must change earned placement or completion. The maker must finish their own challenge. This would catch the [280874 counterexample](../launch.md) where P6 collected 11 ticks earlier and finished 92 ticks later. The obstacle edit and undo test also check whether the preview helps the maker anticipate that choice.
- **D2 closed, lines 27–44 and 62–65.** The losing claimant can read the refusal and still find the winning racer's actual shared bag. The test follows that player through a finish with three personal uses. A private bag cannot attract a rival. The delayed guest, applied press and late deployment distinguish an actionable cue from the one-tick CPU opportunity on 192467. The [ten-step input delay](../../../../src/games/edition/party.ts#L1312-L1316) and [per-racer collision rule](../../../../src/games/edition/river.ts#L4734-L4745) remain intact.
- **D3 closed, lines 48–54 and 64.** Pursuit ends at the first of 480 intervened or 1,200 elapsed steps. Bouncing or opening a draft cannot renew it. The untimed blocked case requires ordinary movement to resume, independent progress by the other five and agreement before host results arrive.

## Weaknesses

One demonstrated reversal establishes a useful choice on those two layouts. It does not estimate how often makers will create such choices. Keeping [ordinary layouts and concentrated challenges](../protocol.md#comparing-a-future-candidate) separate is essential. A pursuit limit bounds the detour without guaranteeing that an alternate launch can finish the course.

## Opportunities

Use the four required runs to show the deciding rival's tick alongside the focal racer's time or miss. Keep [maker adjustment](../../../../src/core/raceScores.ts) separate. This explains when an earlier finish actually changes a score without another experiment.

## Threats

A launch from the [player's suggested position](../../../../src/games/edition/party.ts#L630-L639) can miss a bag the CPU would reach. The measured offset test addresses that risk. For the pursuit test, distinguish a known wall skipped immediately from an attempted route that later stalls. Only the latter exercises the elapsed budget. Preserve individual losses even if the challenge panel improves. These remain implementation checks under the reviewed criteria.
