# Terrain 02 · Independent artist review of v2

Reviewed [spec v2](../spec-v2.md) at `595d9683`, the [findings](../findings.md) and existing field and rendering code. **Sign off on v2 for one offline implementation and comparison.** Publication remains unapproved.

## Strengths

* The fixed 608-unit first landing gives all six a shared approach. The upper decks and flag move together, keeping the visible destination attached to the actual course.
* At 124 the bearing spans center − 56 through center + 304, exactly inside the first landing's ±304 extent. The 368-unit upper decks retain four units of bearing margin per side. V2 explicitly requires inclusive containment and a failing out-of-bounds diagnostic.
* V2 preserves the original deck face treatment and requires real contact and competitive finish evidence. The canonical interval and separate safeguards keep the small discovery gain in perspective.

## Weaknesses

* Zero margin at the outer bearing edge can look precarious at native scale. A mathematically supported edge may be obscured by the lip outline or the crowd. The face and bright top need to remain distinguishable.
* The shifted grip may be visible before a racer can reach it. The previously failed mirrored geometry demonstrates why structural containment alone cannot establish traversal.
* The canonical −0.79 to +6.35 point interval spans zero and the practical threshold. Three extra close rounds in discovery are insufficient for a release decision.

## Opportunities

* At offsets 24, 104 and 124, inspect the actual bearing and collider against the projected lip and face. Test both exact containment and deliberate out-of-bounds rejection. Keep the same drawing treatment as the live viaduct.
* Capture adjacent desktop and narrow-phone frames before and after first landing, both grips, successive landings and flag contact. Include crowded and delayed arrivals. Compare feet and projected surfaces to the physical coordinates.
* Revisit 17332 T5 and 600 T4 at the live cutoff. Follow all six through the climb and finish to distinguish a physical obstruction from a competitive timing loss.

## Threats

* A generation-7-only rendering condition could omit the viaduct face in v10. V2 explicitly requires extending that treatment. Reject any apparent support or edge that disagrees with collision.
* HUD, overview and tower faces can mask a grip or landing on phones. Inspect the adjacent frames through overlap and verify actual contact. Reject hidden or misleading contact.
* A first-climb improvement can shift stalls to a later deck or eliminate a competitive route. Check each alignment, all six seats, water access and real finish events. Reject transferred failures and artificial leader delays even if the primary improves.

## Decision

V2 resolves the prior specification concerns about exact bearing containment, renderer version handling and motion verification. The zero-margin geometry still requires implementation proof. Signoff applies to v2 only and permits offline comparison. No candidate render or fresh panel was inspected for this review.
