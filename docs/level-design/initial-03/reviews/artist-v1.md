# Initial 03 · Independent artist review of v1

Reviewed [spec v1](../spec-v1.md) and [findings](../findings.md) at `eb7797df`. **Approve the offline geometry trial with the visual checks below.** Publication remains unapproved. The log is a visible landing landmark for six racers sharing the same course. The evidence supports a fallback opportunity, with no demonstrated long cable ride.

## Strengths

* The 72-unit move keeps the existing log fully on its bank on both orientations. From [terrain](../../../../src/games/edition/terrain.ts), the upstream center becomes 72 units before the near lip. With a 132-unit log, six units of bank remain between its edge and the lip. Downstream the center becomes 104 units beyond the far lip, leaving 38 units between lip and log. The bank, bed and upper approaches stay fixed.
* The [renderer](../../../../src/games/edition/millwater.ts) draws the log from its physical bounds, and [log art](../../../../src/chibinauts/art/items.ts) gives it a distinct cut end. Moving the solid and its section marker together preserves recognizable terrain without inventing a new visual affordance.
* All six racers see the same geometry and flag. The unchanged summit and upper ledges retain their existing silhouettes and finish destination.

## Weaknesses

* Six units of exposed bank upstream can disappear at narrow-phone scale or under the log outline. The rounded end can make the apparent footing shorter than the rectangular collision bounds. Avoid suggesting a floating log or a separate body-sized landing strip.
* A log on the bank does not visually bridge the creek. A cable credit or a static screenshot cannot establish an actual crossing. The candidate has zero measured long eastward rides in the discovery evidence.
* The 72-unit shift completed only 5/10 targeted rooms. A visible fallback does not ensure every racer can reach a third use. The 21/21 discovery result versus 20/21 control is small and includes differing observed turn counts.

## Opportunities

* Retain the actual water edge and uninterrupted bank top wherever uncovered. Keep the log's visible top and ends aligned to its solid, with the section marker at its new center. Use the existing water and flag treatment to orient the viewer through the approach, crossing and climb.
* Capture stock untimed six-CPU Demo at native desktop and narrow-phone framing in both log orientations. Compare adjacent frames with projected solid bounds, racer feet and water edges. Include crowded approaches, a swimmer, a log landing and the departure toward the bluff. Record build, room, turn, seat and tick.
* Inspect both P1 and P3 in 42783 and the independent third uses in 17598 and 18536. Follow each racer to the visible summit flag and actual finish, including borrowed lines on the second deck. These are targeted diagnostics, not population estimates.

## Threats

* A bright log outline or water highlight may suggest a continuous bridge across open water. Fail visual review if any painted walkable edge extends over unsupported water, or if swimmers appear to stand on the bed without contact. Compare visible lip, log bounds and actual support at boarding and departure.
* Overlapping racers may conceal the short bank strip or a log contact. Inspect frames immediately before and after overlap at both viewport sizes. Fail if the marker remains at the old position or if the apparent log top differs from physical support.
* The bluff and upper ledges can hide the flag or make a two-use roof arrival look complete. Check the normal racer camera on the upper approach and actual finish tick for every seat, including the last legal tick. Confirm equal starts and nonexclusive finish access. A visible flag alone cannot certify a finish.
* Check 36353, 40194, 47611 and 48012 for the known stalled cases, plus 48116 and 34262 for regressions and 16064 for displaced stalls. Fail the candidate if a new physical obstruction or lost viable route transfers the stall to another seat. Check full six-turn rotation and the registered pace and access safeguards on the paired panels before release.

## Decision

The fully bank-supported shift is readable in principle using the existing renderer. The remaining visual uncertainty is the narrow upstream separation and contact under crowded camera framing. The offline trial may proceed with the above evidence required before release. No art capture or fresh-panel result is claimed by this review.

