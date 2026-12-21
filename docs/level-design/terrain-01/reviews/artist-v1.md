# Terrain 01 · Independent artist review of v1

Reviewed [v1](../spec-v1.md) at `69a80dc9` against [terrain](../../../../src/games/edition/terrain.ts), [water rendering](../../../../src/games/edition/millwater.ts) and [physical terrain](../../../../src/games/edition/river.ts). **Approve the offline terrain trial with the visual checks below.** The observed discovery signal warrants a trial. Publication remains unapproved.

## Strengths

* The fixed near lip preserves the approach landmark. Moving the far lip 120 units west makes the crossing visibly shorter. Both banks and water remain readable using the existing surface line and bank top.
* Recomputing the log and bluff from the existing formulas preserves their relationship to the relevant bank. All six racers encounter the same ground and the same natural finish.
* The unchanged mill and flag retain a recognizable destination. Existing physical coordinates drive the terrain drawing, giving the reviewer a direct contact check.

## Weaknesses

* Shorter water can look easy while a rider still falls short of usable support. The visible span, actual support and swimmer path must be checked together. A cable or use credit alone cannot establish forward passage.
* The far bank moves while the camera follows the racer. A tightly framed approach can hide the departure edge, especially on a phone. Overlapping racers and creations can obscure the true landing.
* The changed width can cross the 760 policy boundary. Apparent route variety may reflect changed eligibility as well as visible geometry. The discovery close-race interval includes zero and 15318 remains stalled.

## Opportunities

* Capture adjacent native desktop and narrow-phone frames at approach, launch, mid-channel, bank contact and departure. Compare projected water edges, body feet, log bounds and any created support with recorded physical positions. Include crowded arrivals and both log orientations.
* Inspect widths 490 through 670 in 30-unit steps and all terrain profiles. Keep the bright water line at the actual lip, the log seated on its bank and the bluff distinct from the water. Regenerate the bed and its support against the new boundary. Keep the first crossing unchanged.
* Follow each observed route through the upper climb to the actual finish. Inspect 6174 and 15318 separately and include within-policy comparisons. Preserve ordinary swimming and natural creation; leave stock racers untouched.

## Threats

* The moved far lip may put a visible top over a physical gap or leave a bed collider under apparently open water. Reject any mismatch. Check both edges from above and below, including a swimmer passing beneath a created span.
* The regenerated downstream log and bluff may hide the departure or impede the next jump. Inspect collision and bearing at each profile and width, with adjacent frames through contact. Reject a false ledge, snag or lost alternative.
* The flag can be visible before the finish is reachable. Verify real contact and the finish event for each seat, including a stalled upper approach. Reject a displaced stall, obstructed swimmer or a route gain obtained by slowing the leaders. Follow borrowed supports onto the second deck.

## Decision

The shorter channel is a plausible, legible shared terrain change. Approve implementation for comparison with the checks above. No new render capture or holdout evidence is claimed. Withhold release if actual geometry, route access or finish contact fails these checks.
