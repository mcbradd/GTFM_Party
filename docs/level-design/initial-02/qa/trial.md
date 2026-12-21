# Generation 8 trial verification

**Withhold release.** The implemented crest passed the historical rescue but exceeded the [signed pace limit](../spec-v2.md) on unseen rooms. This archive contains scripts and evidence only. The tested source is the offline commit `70e86605d9fd0f675ec2f1bbfd0045dbda599f23`, tree `051a0e8216a733550eefba8738e053962584c6a7`.

## Independent decision check

I recomputed the 42-room order, verified each gzip hash in the two complete replay journals and compared same room, turn and seat using original WPM below 30. The earlier interrupted v7 run is excluded. Both versions stopped before scoring the same three turns in 42783, 40194 and 36353. Neither unplayed races nor censored partial scores enter the 242 completed pairs.

| Cohort | Starts | Gross delay | Savings | Net ticks | Mean delay |
| --- | ---: | ---: | ---: | ---: | ---: |
| Turn 1 | 32 | 5,602 | 4,654 | 948 | 29.63 |
| Turn 5 | 30 | 6,851 | 4,312 | 2,539 | 84.63 |
| Turn 6 | 30 | 5,267 | 2,771 | 2,496 | 83.20 |
| Changed turns | 92 | 17,720 | 11,737 | 5,983 | 65.03 |
| All turns | 186 | 17,720 | 11,737 | 5,983 | 32.17 |

The [paired ledger](pace8.json) counts 49 slower, 40 faster and three equal finishes on changed turns. The median increased 5.5 ticks. Net delay exceeded the allowed 5,520 ticks by 463. The distinct zip-line criterion recorded zero severe losses and three reversals. It cannot offset a failed pace limit.

- In 33650 turn 6 P1 crossed x 660 three ticks earlier. The windmill draft began six ticks earlier and required four corrections instead of one. An additional water gun draft preceded the second creek exit, 1,567 ticks later. P1 finished 1,561 ticks later. In 47970 turn 6 P2 used identical words. Grappling gun drafting shifted from tick 1134 to 1152, with five additional corrections. P2 finished 899 ticks later.
- In 36353 turn 1 P4 and 38708 turn 5 P2 lost 1,354 and 801 ticks after their planks were refused. At submission P3 and P6 respectively occupied the placement window. In the other direction, 46224 P3 avoided a failed long zip line on turn 1 and obtained a previously refused beam on turn 5. Both gains, 1,452 and 1,158 ticks, are in the ledger. These are observed sequences, without attribution of the entire delay to a single draft.

## What worked

[Static verification](structure8.json) found 63 crests in 126 layouts, all 756 starts equal, 1,008 collider casts and 882 matching grip comparisons. Blank links verified 63 no-crate geometries and capsule clearance without substituting an authored race for Demo. The 16-unit rise fits the walking step and remains below the automatic jump threshold. [Link tests](links8.json) exercised archived versions 4–6, rotated 7 and candidate 8, including same-seed alternation, saved review, copy, reload, remix, malformed links, word migration, goals and six isolated receiver positions on four shared starts. These are compatibility fixtures. No live or online release proof applies to this rejected build.

[Replay checks](parity8.json) matched all 393 turns in the 67 known rooms to the intended trial. Comparisons normalize the generation and link header, excluding new diagnostic fields. Four two-use summit stalls remained. In the unaccelerated 48116 Demo all 36 finish ticks, all six round scores and totals, 116 accepted placements and 116 personal use entries matched the accelerated host. The turn-five ground casts for P1, P4 and P5 reached the crest at ticks 640, 394 and 314. All three entered the next step with ten ticks of grace, deflected upwards and passed without jump. Only P4 received plank credit at tick 431. P1 and P5 stood on the plank at 675 and 349 without that credit.

Four previously accepted spans in the known rooms met a moving peer at the new submission position. A 396×16 span has center range x 436–564 at y 312 and a raised option through x 526 at y 296. The other racer's reservation extends 212 horizontally and 32 vertically from its center. The [recorded witnesses](parity8.json) exclude every possible center at each height. Removing only the stone while retaining those peer positions still leaves the bank blocked. The changed trajectories cost the original writers 144, 268, 144 and 153 ticks at 28647, 104, 27856 and 48012 respectively. P4 in 104 also lost two strict beats. All four earned at least three independent credits with other words.

## Recheck

Run with the archived QA scripts on the candidate source and the external study archives. Use a new output folder. The full-cadence capture uses the normal Demo button, one fixed room draw and passive observations. Rerendering can change the native log hash. The manifest and journal entries distinguish original and replay captures.

```powershell
$out = 'test-results/qa8'
$root = '../GTFM-level-evidence/initial-02'
node scripts/initial-qa2/structure8.mjs $out
node scripts/initial-qa2/links8.mjs $out
node scripts/initial-qa2/observe.mjs $out 48116 4
node scripts/initial-qa2/parity8.mjs $root $out $out
node scripts/initial-qa2/pace8.mjs $root $out
```
