# Terrain 02 · Independent game programmer SWOT · v2

**Signed off for one offline implementation trial** of [spec-v2](../spec-v2.md) at `595d9683`. The milestone is competitive access to both upper approaches for six simultaneous stock racers on the shared bare terrain. Publication remains unapproved.

## Strengths

* The existing phase in `terrain.ts` can select 24, 104 or 124 for v10. `field` receives the offset, and the ledges and flag follow it. The first landing, full creek and stock choices remain unchanged. No new random draw is necessary.
* At 124 the 180-unit half-bearing spans center + 124 ± 180, ending exactly at center + 304 on the 608-unit landing. The strict containment check in `collapse.ts` accepts equality. Higher 368-unit viaducts leave four units on each side. V2 specifies exact containment and a negative diagnostic.
* V2 pins the canonical bootstrap seed and draw order. Its −0.79 to +6.35 interval and the older interval both include zero. The reported 98 versus 95 close rounds justify an offline comparison only.

## Weaknesses

* A geometrically supported deck can still have an unreachable or slow approach. The 17332 turn 5 and 600 turn 4 losses demonstrate successful landings outside the close-finish window. The first-climb classifier does not establish every part of a route. V2 requires all six paths and actual finish times.
* The selected gain is below five points. More both-side usage is insufficient. Sparse differences and a moved formerly zero-offset group make alignment-specific checks important.

## Opportunities

* Decode the full `10` header explicitly before constructing bodies. Existing `raceLink.ts` recognizes one-digit versions and maps non-7 to 6. Preserve old geometry and reject 8 and 9. Audit all 7-only generation branches for landing width, upper offset and `millwater.ts` fascia. Test same-seed rebuild and all specified link and shared-start paths.
* Verify emitted v10 geometry against the probe before collecting results. Enumerate six profiles, seven widths and three alignments; check real bearings, collision, grips and finish contact. The native adjacent-frame checks cover edge occlusion and the exact 124 contact.
* Use the canonical room-stratified 2,500-draw bootstrap and its specified indices. Run paired comparisons against live, original and rejected v9 on identical rooms. Retain the original live cutoff and all six times, including failures.

## Threats

* Zero margin forbids any positive bearing overrun. Test inclusive equality and deliberately invalid overrun without rounding or widening. A rendered face is not evidence of a collider or reachable grip.
* A delayed leader can create apparent closeness. V2 independently gates matched pace, slow starts, water, access and stalls. Inspect both named losses and all new harms. A pair of finishers cannot excuse another stranded racer.
* The interval may remain inconclusive. Preserve each independent panel, preregister expansion before opening it and require independent confirmation. Apply the stopping rule only to distinct implemented comparisons with an upper bound below +5 or disqualifying harm, after resolving counterexamples.

The revised specification resolves the earlier implementation and inference concerns. Sign-off covers the offline trial only. Release requires qualifying actual v10 evidence, all safeguards and published six-client verification.
