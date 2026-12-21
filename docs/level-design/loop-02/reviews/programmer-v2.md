# GTFM_Party · Independent game programmer review · Loop 02 v2

**Signed off for implementation.** I approve [spec v2](../spec-v2.md) at `999f1e94c76c5647c0d22794ace18b3843c64233`, blob `b765bd81d0549a74f036eb03bdb7d3543f94ff77`. All three [v1 concerns](programmer-v1.md) have testable resolutions. The #3 outcome is six racers choosing their own approach to one supply with agreement on actual receipts, expenditure and first finishes.

I checked the revised rules against game `6515e70` and the original discovery records. Implementation, comparison panels and public play remain unverified.

## Strengths

* **P1 · Position.** The reference band is limited to maker context and CPU prediction. The player gets advice for an actual or explicitly advised release, including steering, line priority, clearance and landing. The (3100, 237) raised example compares a measured miss with an aligned launch. Requiring both outcomes makes a 22-unit discrepancy between targets observable.
* **P2 · Identity and timing.** The eligibility rules match the shared props and personal crossings in `river.ts:4728–4743`. An accepted build precedes the next input decision. Physical contact follows movement. That ordering covers the immediate 192467 launch and the later 280874 receipt. The losing claimant can find a shared bag while retaining the refusal and must earn three real uses independently.

## Weaknesses

* A prediction can expire during the ordinary ten-step input delay in `party.ts`. V2 preserves queued commands and requires a slower guest's first visible cue, press and applied step. A late arrival can legitimately miss the supply. Record it even if a CPU reacts successfully.
* Forecasting arbitrary moving obstacles remains uncertain. The permitted location-only response prevents a false instruction. It cannot stand in for the required playable passage beyond the placed stone.

## Opportunities

* **P3 · Bounded pursuit.** I recomputed the two maxima from the [discovery](../findings.md) mixed `trial` arm. Among 17,596 finishers with search and receipt, profile 164149 reached 459 active steps and 42061 took 1,137 inclusive steps from first search to receipt. The proposed 480 and 1,200 ceilings cover these observations. The records provide no guarantee for unseen courses.
* Keep a known blocked route that the CPU skips distinct from a plausible route that subsequently stalls. For the latter, record the first intervened tick, active count, elapsed span, exhaustion and resumed ordinary control. A fresh landing cannot grant another attempt after exhaustion.

## Threats

* The staging broad phase can lag a moved prop. Follow `river.ts::fits` in checking current transforms, omitting the old selection and including the proposed obstacle exactly once. Preserve the legal and denied log-edge edits.
* The guest result packet can hide earlier divergence. Compare pursuit state, receipt source, input edges and finishes at matched ticks before applying results. Preserve the six-client public proof and the separate ordinary and challenge comparisons.

These implementation risks are covered by v2. I found no remaining design blocker.
