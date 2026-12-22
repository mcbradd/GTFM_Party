# Terrain 04 · Prospective specification v2

The original registration is `6093ec4c`. The generation-12 dispatch and
world-coordinate verification wording was clarified after the deterministic
discovery draw and before any outcomes were collected. The candidate geometry,
metrics and decision rules are unchanged. No fresh IDs have been drawn.

## Candidate

Reproduce the held v10 geometry exactly using isolated generation 12 after
signed v2 approval. [The retained patch](../terrain-02/acceptance/trial-v10.patch)
is the geometry reference. Public live remains v7 until acceptance and release.
Use the existing three-phase function and change only `[0,92,116]` to
`[24,104,124]`. The first landing remains 608 units wide and the higher decks
368. The upper bearing at +124 ends at the first landing's exact +304 edge.
Check inclusive containment, four units of margin on higher decks, real
colliders and the flag. Retain the full creek, log, bank, bed, random draws,
spawn, in-race creation, movement, input and finish rules.

Generation 12 needs explicit dispatch, multi-digit decoding and a matching scene
rebuild. Reserve v8–11 as offline versions and reject them in public decoding.
Preserve legacy v4–7 replay. Compare generated world coordinates against v10 for
every six-profile, seven-width, three-phase combination, including path, banks,
solids, shelf bearings and colliders, start, ledges and flag. Version metadata
alone may differ. Verify equal physical progress at identical world coordinates
when checking the moving-flag distance. Two prior local v10 rehearsals passed
with normalized coordinates. They remain local evidence only.
Use the test-only empty hash and six stock
CPUs with both timers off. Verify opening state at GO and the same seed across
builds. No maker, placed props, objectives or changes to CPU behavior.

## Proof

Compare live, original, prior v9, held v10 and diagnostic v11 on the same rooms,
with the actual candidate matched against held v10. Freeze the isolated candidate and obtain
independent design, programming and art SWOT signoffs before confirmation.
Test the two diagnostic alignment ablations on discovery only, as registered
in the [protocol](protocol.md). Neither may replace the candidate.

Measure opposite verified first-upper grips, clearance, landing and finish for
all six racers. Inspect water, actual support, stalled approaches, delayed
arrivals and both cutoff definitions. Compare all comparators on their own
jointly complete turns. The signed live-relative hard safeguards and fixed
sampling rules in the protocol govern the decision.

Capture adjacent native desktop and phone frames at the bank, both grips,
landings and flag. Check real feet and collider contact, structural faces,
occlusion and water passage. Flag unverified contact. Preserve common starts,
independent finish contact and meaningful upper and swimming alternatives.
No artificial leader delay or blocked path may create close arrivals.

## Delivery boundary

If qualified, follow the repository release path. Rehearse the exact build and
required automated online six-client match before deployment. Preserve the
published checks, verify the served revision, and run the published match.
Document the prior moving-flag assertion sensitivity and any unresolved
failure. A rehearsal alone cannot prove live delivery.

## Discovery evidence for independent review

The [discovery verdict](discovery-verdict.md) and [registered hypotheses](discovery-hypotheses.md)
record the observations and two completed ablations. Full v10 had 88 fixed
close turns against live's 87 of 126, with 94 own-cutoff turns. The zero-only
probe had 85 fixed and the nonzero-only probe 90. Exact path parity under
matching geometry supports the alignment explanation within this panel.
The nonzero-only probe remains diagnostic despite its higher discovery count.

All seven arms completed 21/21 matches. Full v10 preserved live's 578 long
unsupported second crossings, while v9 had 521. This lost benefit is a
secondary cost under the new prospective rule. No new live-relative stalls
or ≥360-tick delays appeared for full v10. The earlier signed v10 hold stands.
The independent 168-room panel remains sealed pending review and native v12
verification. Review this evidence and the [protocol](protocol.md) together.


## Review resolutions

The [design](reviews/designer-v1.md), [programming](reviews/programmer-v1.md)
and [art](reviews/artist-v1.md) SWOTs approve isolated testing only. This
revision retains the registered candidate, panels and gates. Obtain renewed
independent signoffs before implementation and fresh evaluation.

Implement v12 from live v7 in an isolated checkout. Use explicit dispatch
for v12 and reject public v8–11. Compare v12 and the retained v10 patch in
absolute world coordinates for all six profiles, seven widths and three
alignments. Compare path, bed, solids, start, shelves, complete bearing
footprints, colliders, ledges and flag. Ignore only generation metadata.
Preserve same-seed draws and v4–7 replay. At +124 require exact inclusive
bearing equality at +304. Deliberately overrun a bearing and verify rejection.
Check all generation-dependent landing and fascia branches.

Capture adjacent native desktop and phone frames at the crossings, bank,
first landing, both grips, upper landings and finish. Match visible feet,
walkable lips and structural faces to collision. Mark obscured contact
unverified. Trace all six, including delayed arrivals. Inspect ordinary
swimming and blocked routes. Preserve the existing online shared-zip check.
The release runner measures the signed HUD displacement to a moving flag.
Remove the applicable flag shift when comparing the same world-space target
and allow for display rounding. Two local normalized v10 rehearsals passed.
This diagnostic does not establish published delivery or authorize weakening
the check.

The sole hard baseline is live v7. The fixed live first-finish +120 cutoff,
own sensitivity, discovery direction, all pace/access/water/stall guards and
the 168-room confirmation remain exactly as registered in the
[protocol](protocol.md). Compare v12 against original, v9, held v10 and
diagnostic v11 on the same rooms. Report each pair's jointly complete
denominator and missing turns. Report water ticks, swimmers, support and long
unsupported crossings for both crossings, overall and by turn. The lost v9
water benefit and v11 differences are secondary costs. They do not override
live-relative guards or reverse historical rejections.

Use [terrain04-report.mjs](../../../scripts/level-study/terrain04-report.mjs)
with 10,000 whole-room draws within modulo-seven strata, sorted room IDs,
LCG seed 0x743abc21, and sorted indices 249 and 9749. Retain fixed and own
gains/losses, actual paths, first/last pace, slow-start delay and every
delay of at least 360 ticks. Preserve censored prefixes and diagnostic
extensions. The [discovery verdict](discovery-verdict.md) and
[parity](ablation-parity.json) establish the observed alignment effect.
The better nonzero-only probe remains explanatory. No substitution,
resizing, pooled qualification or retrospective threshold change is allowed.

Before opening fresh IDs, record the approved v2 digest, three review
commits, exact isolated implementation and native verification in
fresh-authorization.json. The draw script checks the authorization.
Preserve all prior decisions and the protocol's inconclusive and stopping
rules. Qualification requires release rehearsal and published verification.
