# Initial 02 · Independent game programmer SWOT · v1

**Signed off for an implementation trial** on `8a268163705dc6dc691f9d6a9617156a038e13b9` at `80b4eeb`. The blocked outcome is a six-racer crossing that lets the untimed Demo score and rotate through all six makers. I inspected the released source tree `6381dfd`, the [trial ledger](../evidence/trials.jsonl.gz), replay notes at `5aa4b81` and the recorded control and freight rays. No fresh rooms were opened. The evidence supports testing the specific repair. A general competitive gain remains unproven.

## Strengths

* Appending one rock preserves the original three shapes and their order. `river.ts` creates the rigid collider and includes that same surface in placement. `airspace.ts` reads the same solids. Centering a 396-wide plank at x500 now puts its left end at x302 on the stone, with top y288. A displaced plank beginning at x356.20 can still sit at y304. Keep both outcomes.
* I checked P4 at tick 394 in 48116 turn 5. Both runs have the same pre-step x338.0004, y279.0716 and no jump. The 27-unit ground ray misses in control and hits at 24.9284 on freight. Next-step grace changes from zero to ten. P1 and P5 have corresponding hits at 640 and 314. P4 earns the plank use only at 431. P1 and P5 stand on it at 675 and 349 without receiving that credit. These are precise acceptance checks for the actual build.

## Weaknesses

* In the 63 known rooms I found 371 matched complete turns. Unsupported passages over 36 wet ticks fell from 265 to 238 of 2,226 starts. Turn 5 alone rose from 60 to 76 of 366, up 4.37 percentage points. Report this separately on fresh rooms and investigate changed ownership and downstream claims.
* Zero of 295 entrants below 30 WPM finished within 120 ticks on either arm. A stable close rate cannot protect them here. Inspect the specified time, score, crossing and third-use records, especially the 15 matched delays of at least 360 ticks in that group.

## Opportunities

* Try a free parcel at (310, 296) on profile 0. Its bottom at 310 intersects the new stone while clearing the old bank. Alternate v7, v8 and v7 on that seed. Verify ordinary rejection only on v8, then accept a clear v8 marker. Keep this compatibility check separate from untouched Demo races.
* Use the observer from `cb1b586` in control mode with shore telemetry enabled. The copy at `80b4eeb` lacks the pressure record. Retain native Demo checks for both clocks off, automatic templates and advance.

## Threats and release blockers

* `scripts/online-match.mjs` (568–578) explicitly requires v7. Update its strict assertion, decode offset and report together for v8. Preserve the shared no-jump plank and zip line check on profile 0. A raised centered span changes rider clearance. Keep a failure open.
* `raceLink.ts` currently maps every accepted header except 7 to 6. Widening the regex alone silently selects the wrong world. Check generation before constructing bodies, inherited mill geometry and fascia on every profile, and v8 prefixes on all six exports. Reject any new persistent stall or lost legal route even if the historical match completes.
