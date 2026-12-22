# Terrain 04 · Independent artist review of v1

Reviewed [spec v1](../spec-v1.md), [protocol](../protocol.md), [discovery verdict](../discovery-verdict.md) and the [retained v10 patch](../../terrain-02/acceptance/trial-v10.patch) at `9ee2a55a`. **Sign off for isolated v12 implementation and prospective comparison.** Publication remains subject to the signed acceptance and release checks.

## Strengths

* The proposed full-width creek, log, bluff and first landing preserve the familiar six-racer approach and swimming alternative. Only the upper tower and flag move with the three-phase alignment.
* The 608-unit first landing and 368-unit higher decks preserve existing silhouettes. At +124 the 180-unit half-bearing ends exactly at +304, the first landing's edge. The higher decks have four units of bearing margin per side.
* The retained patch extends the viaduct face treatment beyond generation 7. Reproducing it preserves the distinction between a bright walkable lip and the dark structural face.

## Weaknesses

* At the +124 boundary the bearing has no spare margin. Rounded outlines and overlapping racers can make a supported contact appear suspended. A mathematical containment check cannot establish visual clarity.
* A visible grip may be unreachable from a particular arrival. A shifted upper route can delay a racer even when both sides eventually land. Discovery had six fixed-cutoff gains and five losses, with a wide interval.
* Full-width water preserves live exposure in discovery, while v9 reduced long unsupported crossings. The lost benefit remains relevant to the tradeoff even with live as the hard comparator.

## Opportunities

* Compare generated world coordinates with the retained v10 patch for every profile, width and phase. Include shelves, colliders, bearings, ledges and flag, and retain the patch's generation-aware face rendering.
* Capture adjacent native desktop and phone frames at both crossings, bank recovery, first landing, both grips and flag approach. Match feet and visible edges to collision and actual finish events. Mark obscured contact unverified.
* Follow all six stock racers through delayed and crowded arrivals. Compare fixed live and own cutoffs, actual grip and landed support, wet exposure and first/last finish. Keep the discovery ablations explanatory.

## Threats

* A version-only dispatch can silently produce live geometry or the wrong face treatment. Verify v12 world coordinates and the bright lip, riveted face and bearing against the patch before accepting motion evidence.
* HUD, overview and tower faces can conceal a grip or the flag on a phone. Inspect neighboring frames through overlap. Reject false ledges, hidden physical obstruction and a finish inferred from a visible flag.
* A close pair can conceal a third racer stalled at the roof. Reject transferred stalls, blocked swimmers, lost viable routes and artificial leader delays under the registered live safeguards.

## Decision

The geometry and visual verification requirements address the identified risks sufficiently for the isolated trial. Actual motion, contact and all-seat access remain unverified for v12. No fresh sample or candidate render was inspected for this specification review. The earlier v10 hold remains recorded.

