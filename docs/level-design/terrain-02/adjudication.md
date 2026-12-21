# Terrain 02 · Comparative adjudication

**Hold the offline candidate `d2a9048b`.** The registered live-relative primary passes, but the comparator scope of the water guard is unresolved. No publication or additional holdout opening is authorized by this result.

## Signed record

[Spec v2](spec-v2.md) explicitly compares v10 with live, original and rejected v9 on identical bare rooms. It names the live first-finish cutoff as a separate sensitivity, requires all independent safeguards, limits long unsupported crossing growth to three percentage points overall and five on any turn, and requires reporting earlier gains lost. The [signed design review](reviews/designer-v2.md) independently gates water, pace, access and stalls. The [programmer review](reviews/programmer-v2.md) calls for paired comparisons with all three baselines. The signed text does not explicitly assign a different water baseline to each comparator. No explicit exemption for rejected v9 appears.

## Evidence

* Live to v10 is 149 to 164 qualifying rounds of 252, +5.95 points, paired 95% interval +2.78 to +9.52. Discovery is 95 to 98 of 126. Both completed 42/42 matches. Wet and long unsupported counts match exactly across all 252 turns. Median first and last move by 11.5 and 5 ticks, mean paired delay +4.30 and slow-start delay +3.61. These pass the live-relative guards.
* At the separately registered live-first cutoff the gain is 149 to 153, +1.59 points, interval −1.59 to +4.76. Of 18 gains at the moving cutoff, 12 survive the fixed cutoff and 14 have a later first finish. This sensitivity weakens the inference about competitive access at a common time. It does not replace the primary or demonstrate artificial delay.
* Rejected v9 to v10 has 242 jointly complete turns and 1,452 paired starts. Long unsupported second crossings rise from 1,014 to 1,109, +6.54 points. Turn increases are +5.69, +3.66, +3.66, +9.17, +7.08 and +10.26. V9 shortened the creek and completed 39/42 matches. V10 retains live's full creek and completes 42/42. This is a lost v9 water benefit, not a water regression against live. The first crossing is unchanged.

[Independent sensitivity](qa/acceptance-sensitivity.md) and its [live](qa/fresh10-sensitivity.json) and [prior v9](qa/fresh10-prior9-sensitivity.json) ledgers preserve both comparisons. The [design verdict](reviews/designer-verdict.md) recommends withholding release.

## Decision and limits

The conservative reading applies the independently binding water limits to every required comparison. On that reading the v9 comparison fails both limits, and the passing primary cannot offset it. A live-only guard is also plausible because live is the release baseline and v9 was rejected for a narrower geometry. The record does not explicitly settle that scope. Neither interpretation should be silently selected after seeing the holdout. Retain the candidate offline while obtaining an independent adjudication of the signed baseline rule. Any future trial must predeclare comparator-specific safeguards before fresh data.

The first loop failed against live. This trial passes the live-relative primary and guard but has a possible disqualifying earlier-comparator harm. A second failed loop is defensible only if the strict guard is established as binding and promising counterexamples are resolved. Otherwise the outcome remains inconclusive for stopping purposes. Do not claim exhaustion, relax a threshold, or open another holdout here.
