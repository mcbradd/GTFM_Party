# Independent six-CPU inlet checks

**Decision.** The profile-specific crest qualifies for review as a targeted repair. It restored six finishes in room 48116, turn five. In 63 discovery and stress rooms the original and modified courses each had 2,236 finishes across 373 observed rounds. Both stopped in the same two rounds for missing summit credit. That comparison gives no evidence of a general increase in completion. Four previously seen rooms supplied diagnostics only. These are automated observations of the first Demo match, without player interventions, a maker build phase or any change to race settings. They measure neither human preference nor online behavior.

## What stopped the race

I ran room 48116 at the original renderer cadence from `7c6144c` with the ordinary Demo button. The observer fixed just the single room draw and inspected live state. It checked six CPU controls, sharing, zero rematches, no clock limit and all six physical starts. Against the accelerated discovery runner all 90 accepted in-race builds matched on owner, tick, name, position and dimensions. All 30 finish states and four scored rounds matched it and the prior release trace. The accelerated runner feeds wall frames at 1/60 s, skips drawing and shortens intermissions. Both use the actual 120 Hz host world. Observation at 14,400 ticks left the live UI untimed, three racers competing and scores unchanged. See [first contacts, live score cards and paired traces](48116.json).

P4 submitted a plank on tick 306. P6 was at x 342.01379. The nearest legal 396×16 plank initially began exactly 14 units farther right at x 356.01379, instead of the empty-bank x 302. P6 retained jump grace and escaped. P1, P4 and maker P5 arrived later. Their capsules had active solver contacts with both bank and plank while their 27-unit center rays missed the floor. All three kept rightward input with zero grace and no jump on every 600-tick sample from tick 1,200 through 14,400. **Missing a ray once is insufficient.** P2 first contacted the plank at y 287.52 with no ray or jump, deflected upward and finished. P1 hit deeper at y 291.69 and sank into the wedged position.

| Terrain on turn five | Plank left | First useful ground ray for P1, P4, P5 near the bank | Outcome |
| --- | ---: | --- | --- |
| Original | 356.014 | None | Three wedged |
| Flat projection to 341 | 356.011 | None | Three wedged |
| Flat projection to 344 | 356.011 | At x 343.2–343.8, five ticks after reaching x 340 | All pass via a short step up |
| Profile crest, x 280–340 at y 304 | 356.200 | At x 338 on ticks 640, 394, 314, before integration | All pass with a shallower approach |

The last two alternatives differ mechanically. No jump input appeared for the three within 12 ticks of reaching the bank in these traces. In the crest run their casts reached y 304, their falls slowed, and all three cleared the plank. Finish ticks by seat were 4422, 5994, 3698, 4800, 3684 and 3858. P2 took 1,109 ticks longer than before. Turn scores were 2, 0, 4, 1, 6 and 3. All six turns completed. The longer replay repeated these results.

## Guard conditions and counterexamples

- [Original and shifted starts](layout290.json), [wider crests](layout280.json) and [projection checks](layout340.json) used the production generator, template loader, claims and physical race reset. The 126 residues cover six terrain indices × seven creek widths × three upper alignments, without claiming every decorative shelf permutation. All six bodies reset together at rest. The conservative level jump estimate at ordinary walking pace, including grace and two capsule radii, is 256.73 for a 16-unit lift against a 320-unit inlet. This bound excludes sprint and tool assistance.
- The original 50-wide crest started at x 290. An ordinary 396-wide span can block the center at x 288. Three new stalls appeared at that location with a 16-high crest. The 60-wide version covers it but applying that version to every turn produced a new summit stall at 23342 turn three. Changing all turns is unsafe.
- A projecting rock remains inside the x 340–660 channel check used by movement. In 20263 turn five P4 and 22108 turn five P1 first earned their ferry and surf credits airborne at x 345.0005 on ticks 295 and 721 in the original and flat projection tests. The 8-unit projection enabled two subsequent grounded applications across these racers and the 12-unit projection enabled four. The 4-unit projection enabled none in these examples. **No extra grounded credit occurred.** The 27-unit ray can register before solver contact. Post-step tool flags or ten ticks of jump grace alone cannot identify grounding at application. Use the pre-integration travel samples in the equal 12-unit observation windows.
- [The mixed condition](../freight.md) depends on terrain index 0, 4 or 5. The initial Demo uses `6 * room + maker`, so only these indices coincide with a 38.5-unit crate at x 242 or 250. The right edge leaves at least 10.75 units before x 280. The step down from y 281.5 falls from 38.5 to 22.5 units. Exactly 63 of 126 loader cases gained the crest, with all 756 racers starting at x 135, y 294. Rematches can rotate templates independently. Any released geometry must depend on the seed and generator version, never on crate presence. Experimental links still carry the original v7 template and cannot reproduce an intervention in a stock client.

## Integrity and limits

I verified both discovery cohorts and four historical cases against the generator, the untouched six templates, WPM and typing clocks, accepted placement records, personal credit, finish order, strict tie scoring, maker adjustment and cumulative totals. The experimental condition changed 193 of 393 observed rounds across 67 rooms. All 276 rounds with the corresponding prior single-condition replay matched their common gameplay fields. This includes 123 discovery, 133 stress and 20 historical rounds. The other 117 stress rounds lacked a prior universal crest run. Running totals were checked independently on the mixed sequence. The two discovery-room stalls at 17598 and 18536 and historical stalls at 47611 and 48012 all persisted through 57,600 ticks with two credits at the summit. None advanced or received a result. No new stalls appeared in that sample.

[Audit records](checks.json) list each panel independently. Panels overlap and cannot be pooled. The water array gives sampled pre-integration surf or ferry applications, grounded applications, new personal credits and grounded new credits. Early observations lacked that field. A zero window only records on the projection, if present. Use the matched ray panels for comparisons. Censor entries give room, one-based turn and each unresolved seat with rounded coordinates and credit count. The journal digest covers per-room archive hashes.

## Reproduction

Use source tree `6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95`, these QA scripts, the linked study runner revisions and the original external raw archives. The first command captures a new full-cadence trace on port 4555. Choose an isolated evidence root for a new capture to preserve earlier files. Native rendering timestamps and image digests may vary.

```powershell
$root = '../GTFM-level-evidence'
$out = 'test-results/initial-02'
node scripts/initial-qa2/observe.mjs "$root/qa/initial-02/control" 48116 4
foreach ($left in 280,290,340) { node scripts/initial-qa2/layout.mjs $out $left }
node scripts/initial-qa2/history.mjs $root "$out/48116.json"
$panels = (Get-Content docs/level-design/initial-02/qa/checks.json -Raw | ConvertFrom-Json).PSObject.Properties.Name
node scripts/initial-qa2/audit.mjs "$out/checks.json" "$root/initial-02" @panels
```
