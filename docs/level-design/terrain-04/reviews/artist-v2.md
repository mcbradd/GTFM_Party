# Terrain 04 · Independent artist review of v2

Reviewed [v2](../spec-v2.md) at `f83c567c`, the [v1 review](artist-v1.md), [discovery verdict](../discovery-verdict.md) and [retained v10 patch](../../terrain-02/acceptance/trial-v10.patch). **Sign off on v2 for isolated v12 implementation and verification.** No public release approval.

## Strengths

* The full creek, log, bluff and common start retain familiar visual landmarks. The upper tower and flag move together through the existing three-phase schedule.
* The 608-unit first landing supports the 180-unit half-bearing at +124 exactly to its +304 edge. Higher 368-unit decks retain four units of margin per side.
* V2 requires absolute world-coordinate parity with the retained v10 geometry, including colliders and complete bearing footprints. The retained patch extends the riveted viaduct face treatment, preserving a distinct bright walkable lip.

## Weaknesses

* The exact edge at +124 has no spare horizontal support. A rounded lip or overlapping racer can make real contact hard to read. Check consecutive frames against actual colliders.
* A grip can look reachable while a particular arrival misses clearance or landing. Discovery's six fixed-cutoff gains and five losses provide little certainty of a broad benefit.
* Keeping the full creek preserves live-like water exposure in discovery. The lost v9 water benefit remains a secondary cost worth reporting.

## Opportunities

* Compare all six profiles, seven widths and three phases in world coordinates. Check the face treatment, contact surfaces and an intentionally out-of-bounds bearing. Verify same-seed scene rebuild and actual flag placement.
* Capture adjacent desktop and narrow-phone frames at both crossings, bank recovery, both grips, successive landings and flag. Mark obscured contact unverified and follow delayed arrivals.
* Trace all six stock racers through actual grip, clearance, landing and finish. Compare fixed-live and own cutoffs and inspect water, stalled approaches and first/last times.

## Threats

* A generation dispatch error could reproduce live geometry or lose the face treatment. Verify v12 against the patch before interpreting any native motion.
* The phone HUD, overview and tower faces can hide feet or the flag. Inspect before and after overlap and reject misleading edges or blocked routes.
* A close pair can coexist with a stalled third racer. Apply the independent live-relative access, water and pace guards to all six. Account for the moving flag and display rounding when testing equal world-space progress.

## Decision

V2 addresses the earlier visual concerns through explicit coordinate, bearing, rendering and adjacent-frame checks. The requirements are sufficient to proceed with isolated implementation. Actual v12 contact and all-seat access still require evidence before confirmation. No fresh panel or candidate motion was inspected for this review.
