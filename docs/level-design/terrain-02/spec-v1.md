# Terrain 02 · Trial specification v1

## Candidate and evidence

Test the shared upper tower offsets 24, 104 and 124 in place of 0, 92 and 116. This is an offline trial. The final probe completed 21/21 matches and produced 98 close opposite-pier rounds out of 126 against 95 live. Its paired 95% interval is −1.59 to +5.56 percentage points. Both sides were used in 121 rounds versus 116 live. The result is weak and below the +5-point practical threshold. It is a plausible access trial with no release approval.

## Implementation

Use generation 10 for newly generated extended courses. In `terrain.ts`, preserve the existing three-position phase `(Math.floor(round / 6) + round) % 3` and substitute `[24,104,124]` for `[0,92,116]` only in generation 10. Keep the first 608-unit landing centered at mill + 218. The existing field generator applies the offset to upper viaducts. Upper ledges and flag follow that offset. Preserve widths, heights, original full creek, log, bluff, spawn, bank, mill, random draws and all rules. Recompute all bearings from actual geometry. At offset 124 the upper 180-unit half-bearing exactly meets the first landing edge at its 304-unit half-width. Test this boundary without rounding or floating support.

Preserve v4–6 as generation 6 and v7 as generation 7. Reject reserved v8 and rejected v9 in public decoding. Emit `#race=10.` for new extended courses and decode it explicitly before constructing the scene. Audit every generation-7 condition in terrain, river, party and millwater so generation 10 retains the 608 landing and fascia. Rebuild on generation changes even for identical seeds. Verify copy, reopen, remix, shared start, review and retry. No change to stock AI, controls, movement, physics, creation, finish rule or scoring.

## Geometry and visual checks

Check six profiles × seven widths × three alignments. Validate the first foundation, all upper bearings and collision, common start, both grip sides, upper ledges and actual flag contact. Verify no hidden obstruction or false ledge. Check all six can traverse the shared course with ordinary choices. Use test-only empty hash, no maker, no building phase, no preplaced objectives or props, both timers off and ordinary in-race creation. No role or score analysis.

Capture actual candidate native motion on desktop and narrow phone, including crowded bank approach, first landing, both upper grips, successive landings and finish. Compare visible edges and feet with actual collision and camera projection in adjacent frames. Keep the water, log, bank and support legible. Inspect zero-offset predecessor cases and the 124 boundary. Reject blocked access or misleading visual support.

## Measurement and acceptance

Use the [registered protocol](protocol.md). A close opposite-pier round requires two different finishers, each within 120 ticks of the same first valid finish, with verified physical left and right first upper climbs. Use actual grip, clearance and landed support as in `piers.mjs`. Ties count without seat priority. Missing or censored rounds contribute zero to the scheduled primary. Report observed and jointly complete rounds separately. Preserve 14,400-tick prefixes and extend unresolved cases to 57,600 without inventing finishes or advancing missing turns.

Freeze three independent design, programming and art SWOT signoffs before implementation. Compare actual v10 with live 7c6144c, original b2eb26d and offline rejected b2184a26 on identical bare discovery and six unopened balanced holdout blocks of seven rooms. Require +5 percentage points on the fresh primary, a paired 95% interval with lower endpoint above zero and positive direction on common discovery rooms. Resample whole rooms within modulo-seven strata 2,500 times. Also apply the live winner's cutoff on jointly completed rounds. If inconclusive preregister six more blocks before opening them, retaining all results.

Report actual paths, first and last finish, first-to-second and full spread, both-side access, all six times, wet exposure and stalls. Median first and last times may rise at most 5% each on matched completed turns. Mean paired delay may not exceed 60 ticks overall or below 30 WPM. Inspect delays of 360 ticks or more. Long unsupported crossings exceed 36 wet ticks without qualifying support. Limit growth to three points per crossing overall and five on any turn. Reject new persistent stalls, blocked swimmers, false bearing, lost meaningful routes, artificial leader delays or transferred failures. No aggregate gain offsets a failed safeguard.

Failed trials remain offline. A qualifying implementation must follow the repository release path and pass the published automated six-client match with the served revision verified. Two consecutive distinct reviewed, implemented and compared trials without practical gain or with disqualifying harm support stopping only after resolving promising counterexamples. A practical gain resets the count.

## Route preservation and decision rules

Treat all six unedited CPUs equally on the same geometry, with their stock choices and independent finish contact. A useful alternative requires a physically verified grip and landing, a viable approach and a competitive finish. Retain access to both sides and ordinary swimming. No 50/50 target applies. Inspect all six paths, including non-podium finishers and failed placements. A route count alone cannot prove a meaningful alternative. Check gains and losses at the same live first-finish cutoff and by upper alignment.

A result qualifies only when the fresh gain is at least five percentage points, the paired interval lower endpoint is above zero, and discovery corroborates the direction, with all independent safeguards satisfied. A 95% upper endpoint below +5 points establishes a result below the practical threshold. A disqualifying harm rejects the trial regardless of the interval. An interval spanning +5 without qualifying evidence is inconclusive. Predeclare six additional balanced blocks of seven unopened rooms before examining them. Report the initial and added panels separately and the pooled estimate descriptively. Require independent confirmation of the practical gain on the added panel before admission. If still inconclusive, retain all data and preregister the next independent panel before opening it. No inconclusive result counts as a failed loop.

Compare each implemented trial against live, original and every earlier in-scope implemented trial on the same bare rooms. Report the maximum supported practical gain and its harms, including any earlier improvement that the candidate loses. A qualifying gain restarts the stopping count. Two consecutive distinct reviewed and implemented trials can establish a plateau only when each comparison has an upper bound below +5 points or a disqualifying harm, and all promising counterexamples have been resolved. Exploratory probes and prior template studies do not count.
