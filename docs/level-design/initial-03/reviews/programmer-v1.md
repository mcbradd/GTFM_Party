# Initial 03 · Independent game programmer SWOT · v1

**Signed off for one offline implementation trial** of spec-v1 at `eb7797df80da294471870d5e107df266636a2307`. The blocked outcome is a six-seat race that finishes with legitimate independent uses and rotates through all six makers. This approval establishes implementation feasibility. It does not establish a population benefit or authorize publication. Fresh rooms remain sealed.

## Strengths

* In `terrain.ts`, `trail` uses one log coordinate for both the section marker and the first solid. Shift that coordinate by +72 for even indices and −72 for odd indices. Upstream the center becomes `creek.left − 72` and the 132-wide log ends at `creek.left − 6`. Downstream the center becomes `creek.right + 104` and the log begins at `creek.right + 38`. Both footprints retain full bank bearing. Neither changes the water, bluff, upper course or common spawn. No random draw is needed.
* `river.ts` creates colliders from `path.solids` and uses the same solids for planted footing and placement. `airspace.ts` also reads them. The moved log therefore changes real access and fallback placement for every seat. All six can use the same bank simultaneously without exclusive terrain ownership. Actual claims and personal uses remain independent.
* The recorded C2 trial completed 21/21 discovery matches versus 20/21 control and 5/10 selected targeted matches. In 42783 both P1 and P3 received legitimate third uses. These observations justify a trial of fallback access. They do not establish a general improvement.

## Weaknesses

* C2 recorded zero 120-unit eastward cable rides. The specification's intent to enable forward cable travel remains unproven. `cablePosts` requires two same-layer surfaces, each 64–112 units below the body center for the documented cable. At y 184–194, y 274 is legal, while the bed at y 416 is too low. Moving a bank log does not create a far post over water. Judge this as a fallback and third-use trial. Report actual displacement separately from credit.
* Targeted 36353, 40194, 47611 and 48012 still stall. Discovery 8011 eventually finished after a two-credit roof arrival. A roof arrival alone is not a persistent stall. Preserve the full trace and distinguish a later finish from censoring. The discovery gain is one room and the selected panel cannot estimate a population effect.

## Opportunities

* Implement generation 9 with the generation 7 upper offset and 608-wide landing. The existing `generation === 7` branches in `terrain.ts` otherwise silently restore the older offset and 368-wide landing. Check the viaduct fascia condition in `millwater.ts` too. Leave generation 7 as the live default during the trial.
* Exercise all six profile indices, all seven creek widths and all three upper alignments. Compare generated shapes against v7 after removing the log translation. Check marker, collider, full bank bearing, jump clearance, same-layer posts and the unchanged width-760 policy boundary. Include actual crowded approach and departure frames on desktop and narrow phone. A moved marker alone cannot prove collision contact.
* `raceLink.ts` currently maps every accepted header except 7 to 6. Explicitly decode 9 before building the scene and reject 8. Round-trip v7 and v9, alternate generations on the same seed and check scene rebuild, reopening, remix, review and shared start. Verify physical placement and parcel clearance against the shifted solid. Check all six exported headers and decoded profiles. Update the strict header, slice and report in `online-match.mjs` only for a qualifying release.

## Threats and resolution tests

* `jumpAhead` reads `path.solids`, so a 72-unit shift also changes the point at which ordinary CPU movement requests a jump. Do not adjust CPU logic. Compare unchanged untimed six-CPU Demo traces on identical rooms. Inspect actual launches, refusals, claims, borrowed lines and second-deck access when outcomes diverge. Reject any transferred persistent stall, lost legal path or unearned use. Include both P1 and P3 in 42783, all named failures, 48116 and 34262, and new discovery stalls such as 16064 in the 96-unit comparison.
* Generation 9 needs an actual built course. A patched v7 hash cannot establish replay compatibility. Compare the implementation with the C2 probe on shared fields, then compare original, live and rejected arms on the same rooms. Keep the 14,400-tick prefix and extend unresolved cases to 57,600 for diagnosis without forcing a score or inventing turns. Verify ownership and first valid finish per seat. Recorded totals are replay checks only.
* Keep the registered complete-match primary, paired whole-room uncertainty and common-room corroboration, along with the inherited pace, slow-start, water, claim and launch safeguards. Require two independent historical full-match rescues with legitimate third uses and viable access on new layouts. If fresh evidence or safeguards fail, keep the trial offline. Only a qualifying candidate can proceed to published revision and unattended online match verification.
