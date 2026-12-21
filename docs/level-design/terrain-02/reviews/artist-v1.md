# Terrain 02 · Independent artist review of v1

Reviewed [v1](../spec-v1.md) and [findings](../findings.md) at `07294918` against [field generation](../../../../src/games/edition/collapse.ts), [terrain](../../../../src/games/edition/terrain.ts) and [rendering](../../../../src/games/edition/millwater.ts). **Sign off for offline implementation and comparison with the specified physical and visual checks.** No release approval.

## Strengths

* The first landing stays fixed. Offsets 24, 104 and 124 move the upper tower and flag together, preserving a stable initial landmark and shared six-racer access.
* The existing field generates bearing coordinates from the same geometry used for the deck. The largest offset places the upper bearing edge at 124 + 180 = 304 units from the first landing center, exactly its 608-unit half-width.
* Discovery shows both first-climb sides physically used, 121 both-side rounds versus 116 live. The small increase in close finishes is a reason to inspect motion, with substantial uncertainty.

## Weaknesses

* At 124 the bearing has zero horizontal margin. Outlines and rounded corners can make an exact mathematical contact appear unsupported. The bright lip and dark face must retain a clear shared contact.
* A rightward shift can make a grip visually inviting while the racer cannot reach or clear it. The previous mirrored alignment failed badly despite nominal support. A surface count cannot establish competitive access.
* The +2.38-point discovery change has an interval spanning zero. Two close rounds were lost even though both sides landed. No visual claim of a general improvement is justified.

## Opportunities

* Capture native desktop and narrow-phone sequences at the bank, first landing, both upper grips, successive landings and actual flag contact. Compare adjacent frames with projected feet, collision tops and bearing footprints, including crowded arrivals.
* At 124 inspect the outer edge of the 180-unit bearing on the 608-unit landing. Verify the full bearing lies within the physical landing and the renderer shows the actual supporting face. Check 24 and 104 and all six profiles and seven widths as well.
* Track all six actual approaches and landings with stock choices. Revisit 17332 T5 and 600 T4 at the common live cutoff to distinguish slower finishes from a physically blocked grip. Inspect zero-offset predecessor cases and delayed arrivals.

## Threats

* [Millwater](../../../../src/games/edition/millwater.ts) currently applies its special viaduct face treatment to generation 7. Extend that treatment to generation 10 so the new deck retains the same bright walkable lip and subdued structural face. Check the actual rendered version, not only the generator.
* The tower supports and HUD can hide the first landing or a racer at a grip, especially on a phone. Inspect consecutive native frames before and after occlusion; reject a false edge, missing contact cue or hidden finish contact.
* Moving the upper deck can transfer a stall to a later climb or make one side uncompetitive. Verify clearance and landed support through the entire climb and actual finish for every seat. Reject new persistent stalls, blocked swimmers, lost routes or artificial leader delays.

## Decision

The specified boundary is geometrically valid if the exact bearing check passes. The prescribed motion and access checks address the remaining visual risks for an offline trial. Require actual candidate evidence before any release decision. No fresh panel or candidate render is claimed here.
