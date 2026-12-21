# Terrain 02 · Findings

The 21 new bare rooms completed all 126 rounds on live, original and rejected prior v9. Live had 199 left and 557 right verified first upper climbs, with 57.5 and 68.5 fractional firsts. Left supplied 45.6% of firsts from 26.3% of starts. Neither side dominated after exposure. Live had 95 close opposite-pier rounds and 116 with both sides used. Original had 69 close rounds and prior v9 had 91. These are actual routes and finish times, with ties shared.

| Probe | Complete / 21 | Close opposite / 126 | Verdict |
| --- | ---: | ---: | --- |
| Live | 21 | 95 | Reference |
| Log 72 toward creek | 21 | 92 | −2.38 pp, interval −7.94 to +3.17. Prior panel gain did not repeat. |
| First landing 48 east on nonzero offsets | 21 | 93 | −1.59 pp, interval −3.17 to 0. Reject. |
| First landing 24 lower | 21 | 95 | No gain. Reject. |
| Upper offsets 24, 104, 124 | 21 | 98 | +2.38 pp, interval −1.59 to +5.56. Weak candidate for offline trial. |

Log 72 raised observed log contacts from 595 to 602 but reduced both-side rounds from 116 to 112. The right-shifted arrangement raised both-side rounds to 121, with 242 left and 514 right starts. Fractional firsts were 65 and 61. No new rules or objects were used. The offset boundary at 124 requires physical bearing checks.

The initial lower-24 preflight had a sign error. Its failed output was excluded and the corrected run is `lower24v1`. All hypotheses and failure criteria were registered before probes in [protocol](protocol.md). The [trial spec](spec-v1.md) retains the practical threshold. The selected result does not establish a general gain. No holdout has been opened.

## Direct route losses

The right-shifted probe gained five and lost two close opposite-pier rounds. At 17332 turn 5, the live left finisher was at 4,362 and the first at 4,270. The trial left finisher was at 4,370 and the first at 4,232, outside the 120-tick window. At 600 turn 4, the live left and right finished at 3,684 and 3,734. The trial left finished at 3,710 and the earliest right at 3,917. Both sides physically landed, but their finishes separated. These are missed close catches, not proof of a physical grip failure. All 756 first-climb records classified on each arm. No failed climb was recorded in either arm. Inspect these losses again on the implemented candidate.

[Independent sampling](qa/sampling.json), [log](qa/log72.json), [landing](qa/landing48.json) and [native parity](qa/parity14150.json) record checks on the bare setup and physical probe. The native check uses 14150. Keep all six stock racers and their individual routes in the comparison. The result does not establish enjoyment or prove a general route improvement.

## Interval reconciliation

The archived [comparison](rightShift-comparison.json) uses the canonical report PRNG and gives −0.79 to +6.35 percentage points. The earlier exploratory paired script used a different seed and gave −1.59 to +5.56. Both use 2,500 paired whole-room draws within modulo-seven strata and both are inconclusive. [V2](spec-v2.md) pins the report seed, ordering and quantiles for future comparisons. The point estimate remains +2.38 points.
