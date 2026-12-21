# GTFM_Party · Loop 03 · Independent game design SWOT, second review

**Signed off for implementation.** I approve [spec v2](../spec-v2.md) at `d3fb3bd4316306b265acc7a3d0b0a23752c561dd`, blob `455760016f66f13be9abb527b4e56b904d4bf612`. All three [prior objections](designer-v1.md) are resolved in the design. I found no new blocking issue. Candidate play, unseen panels and publication remain unverified.

## Strengths

- **D1 closed, lines 36, 45–46 and 55.** Aligning steps before launch avoids asking someone to release near the [24-unit limit](../../../../src/games/edition/river.ts#L3896-L3911) with [ten ticks of input delay](../../../../src/games/edition/party.ts#L1319-L1322). The delayed guest must stay supported under neutral guidance and still be able to detach deliberately. Free launches separately require a visible sideways success through an actual landing and finish.
- **D2 closed, lines 35 and 56.** The rider must have a useful choice on one unchanged course. A rival's [rideable rope](../../../../src/games/edition/river.ts#L4193-L4208) is present at the decision in both runs. The successful adjustment must lead to genuine pickup, a funded climb, three personal uses and a finish. The maker's separate placement reversal still has to change an earned place. The five rivals keep racing in both tests.
- **D3 closed, lines 62–67.** A smaller release now requires a reproducible gain from the new instruction under the same scheduled controls as `161b435`. The policy and fallback are fixed before comparison. A miss must become a finish, or an earlier finish must improve strict placement. The [unchanged challenge comparison](../comparison.md) retains its two-point threshold and separate verdict. A narrow release cannot restart the practical gain count.

## Weaknesses

The neutral fallback measures the benefit to a player who follows displayed instructions. An experienced racer might anticipate the maneuver unaided. Limit the result to that tested policy. A recovered rider on another course also leaves any unresolved 91918 or 185536 stall open.

## Opportunities

Use the paired captures to show the earliest actionable cue, what changed in the applied input and which rival the racer beat. Report the maker bonus separately. One such sequence can explain the competitive consequence without another experiment.

## Threats

The [pilot's 396 gains](../rising.md) came from elevated diagnostics with a controller that could reverse. The revised one-way correction still needs its own result. In the delayed pilot a line user gained a finish from a slight change in takeoff position despite receiving no steering input. Check the actual launch and rival actions before attributing a gain to the display. Even a conclusive sub-threshold panel can establish only one loop under the [stopping rule](../protocol.md#comparison-and-exhaustion).
