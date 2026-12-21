# Independent acceptance on the selected rotation

Checked [specification v2](../spec-v2.md) against candidate `1d5441485b857fd744ff17773bb796ac96810764`. Source tree `6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95` is identical in the local UI build `f16076ef5b60d62b8745af40eb4fb3ba440d6027` and the independent discovery replay. This is local acceptance evidence. Public release and the unattended six-client result are separate checks.

## Geometry and replay

The [row comparison](rotation-check.json) checked 21 discovery rooms, 126 rounds and 756 starts. Every candidate record matched the preselected rotation in full, including all 2,472 drafts, routes, landings, credits, finishes, points and totals. We verified the v7 prefix and generated fields separately before comparing the remaining row with the v6 study record. Every room had two rounds at each offset, one after each ground order.

There were 4,413 funded chalk transfers. All 36 combinations of offset, elevated takeoff and face had confirmed landings, at least 40 each. Every contact used a legal grip, spent one dose, matched the neutral anchor and landed on its intended cap. The independent geometry check also included profile 11 with its original left bank grip blocked by the log. In all, 7,874 bank samples matched the old generator and 7,620 elevated boundary samples agreed with the 14-unit tolerance.

The first cap covers x2674–3282. At +116 the next bearing has eight units of clearance at its right edge. The minimum horizontal gap to an adjacent shelf was 75. All ledges stayed inside the roof. The script used 3,556 direct line casts to check the nominal 48-unit edge, central clear opening, regular 96-unit heads and the 222-unit head at y−1126. Heights and travel limits stayed fixed.

## Browser observations

[Desktop](desktop-frames.json) and [touch phone](phone-frames.json) receipts give the revision, SHA-256 of each native image, approximate sampling windows and exact scorecard results. On the production bundle the script pinned only the room draw to discovery room 8942. The choice covers a crowded first transfer on both sides for all three alignments. No player inputs, placements, race timers, frame stepping, HUD edits, camera edits or pauses were used. Both layouts followed all six automatic rounds and reproduced every first finish tick, round award and cumulative score.

The 120 original PNGs are in the evidence workspace under `qa/initial-01/1d54414/native/{desktop,phone}`. The desktop viewport was 1600×900. The phone was a Chromium touch emulation in the supported 740×360 landscape orientation. Frame names give target sampling times in ticks. The browser clock stays live while taking the screenshot. The scorecards and physics trace supply exact timings.

The +116 approach, arrival and transfer are especially clear in the phone frames at targets 2348, 2435 and 2490. The lower notches are distinct from the upper chalk strokes. Racers can obscure the strokes briefly. The adjacent frames show both edges of the landing, the slab spanning the opening and the displaced upper feet. Target 3011 shows the deep arch head, and 4029 shows the flag. Compare the zero-offset crowd at 2342 and the +92 crowd at 2367. These are automated captures with agent visual judgment.

## Technical compatibility

[Browser checks](link-check.json) exercised the actual parser and Rapier bodies separately from gameplay. The fixture exposed read-only collider dimensions and invoked the existing link, review, preview and start handlers. Synthetic saved records and direct packet delivery isolate generation selection. No synthetic race outcomes entered the study.

- Tested six standalone entries and four same-profile alternations. The first surface was x2794–3162 on legacy links and x2674–3282 on new ones. The next surface shifted by the expected amount. Profile 0's parcel at (3230, 0) opened only in the original world. The new example used (3300, 0).
- Reopened each of the six [archived templates](production.json) in versions 4–7. Old names that migrate re-exported as v6 on their original deck. An initial fixture mistakenly expected “mountain” to be a historical sign. The actual versions 4 and 5 migration uses “fixed volcano” to “fixed volcano sign”. The corrected fixtures passed.
- Verified saved review, previous and next navigation, copy, and remix through the UI for all four versions. Rejected thirteen invalid combinations including mismatched seed or generation, malformed data, a colliding parcel, invalid bundle metadata and placement beyond the build boundary.
- Routed synthetic previews and start packets through the production handler for six seat roles across the original world, wider unshifted world and +116. All retained the prior valid preview after invalid packets. Every accepted ready state had the intended geometry and version.

## Reproduction

From the QA checkout use a build of the source tree above. Set `$study` to the raw `GTFM-level-evidence/initial-01` study folder and `$out` to a fresh directory. These scripts do not modify the production source.

```powershell
npm run build
node scripts/initial-qa/candidate.mjs $out $study candidate-1d54414-discovery
node scripts/initial-qa/links.mjs $out
node scripts/initial-qa/frames.mjs "$out/native" "$study/rotation" 8942
```
