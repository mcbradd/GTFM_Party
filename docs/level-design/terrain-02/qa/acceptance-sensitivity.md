# Generation 10 independent sensitivity review

The [live comparison](fresh10-live.json) has 149 versus 164 qualifying rounds out of 252, a gain of 5.95 percentage points with a paired 95% interval of 2.78 to 9.52 points. Discovery gained 2.38 points. Both versions completed 42 of 42 fresh matches. The candidate retains the same live wet exposure and unsupported crossing counts in every jointly completed round.

## Fixed cutoff and pace

Applying the live first finisher's tick plus 120 to both versions gives 149 versus 153, a gain of 1.59 points with interval −1.59 to 4.76. The registered primary uses each version's own first finisher. The fixed cutoff is the separately registered sensitivity. Of 18 newly qualifying rounds, 12 still qualify at the live cutoff. Fourteen of the 18 have a later candidate first finish. The median shift among gains is +7 ticks and the largest is +119. Three rounds lose qualification. The [ledger](fresh10-sensitivity.json) identifies each round.

Median first finish changes from 3,967 to 3,978.5 ticks and median last from 5,001 to 5,006. Mean paired finish delay is 4.30 ticks overall and 3.61 for starts below 30 WPM. The code changes only generated geometry and its version dispatch. The timing sensitivity shows dependence on the moving cutoff. It does not establish an artificial delay mechanism. The registered pace guards pass against live.

## Water comparison

Against live, all 252 turns are jointly complete. Long unsupported counts are 212 and 1,152 in the first and second crossings respectively, identically for both versions. Against the rejected offline v9, 242 turns are jointly complete. The second crossing changes from 1,014 to 1,109 long unsupported traversals among 1,452 paired starts, or +6.54 points. The per-turn changes are +5.69, +3.66, +3.66, +9.17, +7.08 and +10.26 points. The first crossing is unchanged. V9 shortened the creek and completed 39 of 42 matches. V10 retains the original width and completes all 42. See the [v9 ledger](fresh10-prior9-sensitivity.json).

There are two readings of the guard. With live as the water reference, v10 passes the zero-change water check, and the positive registered primary and discovery direction pass. Applying the stated water limits to every earlier comparison makes v10 fail the +3-point overall limit and exceed +5 points on several turns against v9. The spec requires comparisons with earlier trials and says no aggregate gain offsets a failed safeguard. It does not expressly exempt a rejected shorter-creek comparator. The geometric reason for the v9 difference explains the observation without resolving that scope ambiguity. The fixed-cutoff sensitivity further limits the strength of the claimed improvement, although it is not a separately stated admission threshold.
