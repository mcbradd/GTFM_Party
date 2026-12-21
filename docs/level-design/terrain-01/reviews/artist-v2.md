# Terrain 01 · Independent artist review of v2

Reviewed [v2](../spec-v2.md) at `aa87b57a`, [findings](../findings.md) and the existing terrain and water renderer. **Sign off for offline implementation and comparison.** The v2 specification resolves the earlier review's ambiguity about actual travel, shared physical coordinates and visual verification. Release remains unapproved.

## Strengths

* The fixed near lip anchors the approach. Moving the far lip 120 units west changes the visible crossing from 610–790 to 490–670 units. The existing surface line and bank top provide clear reference edges.
* The specification explicitly recomputes the creek center, dependent solids and bed-sensitive shelf bearings. All six share the same layout. The unchanged mill, tower and natural flag preserve the destination.
* Native motion checks now cover both cable posts, the swimmer, bank contact and upper climb. The measurement clips actual uninterrupted travel to the creek, making a stationary ride or a distant cable insufficient evidence.

## Weaknesses

* A shorter channel can still leave the far lip outside the camera at launch. On a narrow screen, the water highlight, log outline and another racer can mask contact. Geometry alone cannot certify readability in motion.
* The policy boundary changes on some widths. Any visible increase in a route could come from different stock choices as well as the new distance. Preserve the combined-intervention interpretation and inspect within-policy cases.
* Six observed forward rides and four close pairs are limited discovery evidence. Room 15318 still stalls. No candidate motion capture or fresh result has been reviewed.

## Opportunities

* Use the specified desktop and narrow-phone sequences, with adjacent frames and projected physical bounds at approach, launch, both posts, swimmer passage, far bank and downstream jump. Include crowded arrivals and both log orientations.
* Check all seven widths and six profiles with the three upper alignments. At a straddling shelf bearing, compare the actual collider, surface highlight and water line. Follow a swimmer beneath a span and verify visible bank recovery.
* Trace all six through the upper climb to actual finish contact. Inspect 6174 and 15318 separately, and follow borrowed supports on the second deck. Record the exact geometry and policy group for each route.

## Threats

* A stale bank highlight or old collider can make water appear solid. Reject any mismatch between painted edge, collision and feet, including the first unchanged crossing. Rebuild the bed-dependent geometry for v9.
* Moving the downstream log or upstream bluff can obscure departure or deny the next jump. Check actual bearing and contact through the jump in adjacent frames. Reject snagging, blocked swimming or a transferred stall.
* A visible flag can imply success before the actual finish. Confirm each seat's finish event and access from both sides, including delayed arrivals. Reject lost alternatives or a close race created by delaying leaders.

## Decision

The prescribed checks address the visual risks sufficiently to proceed with the offline trial. Require actual candidate motion and collision evidence before release. Withhold release on any false edge, inaccessible finish or newly obstructed route. No fresh panel was opened for this review.
