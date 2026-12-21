# Terrain 01 · Independent game programmer SWOT · v1

**Signed off for one offline terrain implementation trial** at `69a80dc9`. The milestone is six simultaneous racers reaching the natural finish through meaningful alternatives on the generated course. The discovery evidence warrants testing the width change. It does not warrant release.

## Strengths

* `terrain.ts` computes the creek once in `trail`. Subtract 120 from the width, retain `left`, and derive `right`, the section center, the existing log and bluff from those coordinates. Preserve the original first creek, floor, mill, upper geometry and flag. No new random draw, placed objective, prop or per-seat course is needed.
* `field` receives the creek bounds through its bed callback. Recompute that callback using the new bounds. `river.ts` builds bank and bed colliders and the path solids from the same terrain. The stock six can share the whole passage and bank, with independent natural movement and finishes.
* The bare `minus120Path/6174.json.gz` receipt shows a real 490-unit channel from x 990 to 1480, log x 780–912 on bank and bluff x 1534–1906 beyond the channel. The recorded run completed a match previously censored. The separate 15318 stall limits this evidence.

## Weaknesses

* Width changes also relocate downstream solids. On even profiles the log remains fixed and the bluff moves west 120; on odd profiles the bluff remains fixed and the log moves west 120. The change is therefore a coupled terrain experiment. The 760 threshold in `raceChoices.ts` also changes a stock choice for one eligible lane on affected seeds. Every candidate width is below 760, so inspect the two original policy groups separately and retain within-policy comparisons.
* Six measured eastward rides and four close rider/nonrider rounds are sparse. The paired close-pier interval includes zero. A credited line can be used without useful displacement. First/last medians from unequal observed sets do not establish a pace gain. Keep censored prefixes and missing turns visible.

## Opportunities

* Use the existing version dispatch before constructing the scene. Reserve a distinct version for the actual candidate, preserving v7 and rejecting unpublished versions. `raceLink.ts` maps every recognized non-7 header to generation 6 today. Widening the regex alone is unsafe. Candidate generation must retain v7's `[0,92,116]` upper offsets, 608 landing and viaduct fascia, including the corresponding checks in `millwater.ts`.
* Test all six profile indices, seven widths and three upper alignments. Check bank bearing of both log and bluff, water and bed collision, and actual swimmer access. Check generated `field` bearings against the new bed callback, including boundary-straddling supports. A bearing can change from bed to bank even when the shelf drawing stays fixed. Verify identical output for the same seed and version.

## Threats and resolution tests

* Narrowing changes what water, log and bluff a racer meets and when `jumpAhead` requests a jump. Do not change decisions or physics. Replay the bare discovery receipts on the actual version and compare geometry, launches, contact, support, independent routes and finishes. Check both policy groups, first/last times and slow starts. Inspect 6174 and 15318 and any new persistent stalls. Follow borrowed lines through the upper climb.
* Preserve old links, same-seed cross-version scene rebuilds, reopen, remix, shared start and six-client exports. Compare physical geometry for each version before treating a replay as evidence. The empty-course launcher must start the stock six with both timers off, no maker or build phase, no preplaced props or objectives and only the ordinary natural finish marker. Verify this from actual launch state.
* Count scheduled rounds for the primary and separately report jointly observed rounds. Require actual eastward displacement within the creek, a rider and nonrider finishing close, and the registered holdout gain and interval. Resample whole rooms within the registered family, keeping all six seats and turns together. Verify the actual width and profile distributions in each block. Reject newly inaccessible routes, obstructed swimmers, delayed leaders or transferred stalls even if the aggregate improves. Keep a failed trial offline.
