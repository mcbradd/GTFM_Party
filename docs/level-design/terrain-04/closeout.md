# Starting terrain Â· Decision and developer guide

**Keep live v7. Stop this tested sequence.** The full v10 tower geometry,
repeated as v12, failed the hard no-new-stall guard. The fixed access gain was
4.861 points, below +5, with 95% interval +3.075 to +6.548. The interval spans
the practical threshold, so the access estimate alone is inconclusive. The
independently confirmed persistent stall makes the trial a failure regardless.
No source change or release is authorized by this report.

## Same-room evidence

The fixed 168-room panel contains 1,008 scheduled turns. Fixed means opposite
verified first-upper grips and landings finishing within the live first finish
plus 120 ticks (one second). Own means each build's first finish plus 120. Missing and
censored turns count zero. All six stock CPUs share the bare course, timers off.
Water and pace use pairwise jointly complete turns.

| Build | Fixed | Own | Full matches |
| --- | ---: | ---: | ---: |
| Original v6 | 390 | 375 | 160/168 |
| Live v7 | 577 | 577 | 161/168 |
| Rejected short-creek v9 | 526 | 567 | 153/168 |
| Held tower v10 | 626 | 652 | 160/168 |
| Diagnostic combined v11 | 626 | 659 | 160/168 |
| Candidate tower v12 | 626 | 652 | 160/168 |

Live gains 187 fixed turns over original (+18.55 points) on the same panel.
Both pier approaches are physically available more often. The live course
also has seven censored turns and 18 missing turns. It is an improvement in
access with remaining rare failures. Inspect [the paired report](fresh-live-v-original.json)
and [all comparisons](fresh-summary.json) for paths, delay tails, water and
denominators. These automated observations do not measure player enjoyment.

V12 gained 73 and lost 24 fixed turns. Of 90 own-cutoff gains, 72 also gained
fixed qualification; 61 had a later first finish. Median pace and mean delay
are recorded in the paired report. Mean delay is +2.10 ticks, +1.75 below
30 WPM. Long unsupported crossings match live on 980 jointly complete turns
with no turn increase. The full width loses the v9 water advantage. On 946
jointly complete v9/v12 turns, long second crossings rise 3859 â†’ 4260.
The v11 comparison uses 977 jointly complete turns, 4297 â†’ 4394. Neither
secondary comparison overrides the live-relative guard.

At 54190 T4 P2, v12 stopped at (3207.22, âˆ’2328.99) with two uses through
57,600 ticks. Live finished at 7109. The identical v10 geometry has the same
failure on this final panel. This stall was newly observed here. Extra diagnostic time never adds scheduled finishes. See
[independent QA](qa/fresh-independent.json), [completion audit](qa/completion.json)
and [native verification](qa/verification.md). The failed path can coexist
with a close pair elsewhere. A later moving cutoff also exaggerates gain.

Across jointly complete live/v12 turns, both sides were used in 866 and
920 turns. Left first-upper contacts rose from 1,503 to 1,805 of 5,880
starts. Median first was 3969 → 3968 and last 4943.5 → 4942.5. On the
original/v12 subset, both sides were used in 639 and 918 turns. The
v9/v12 subset had 840 and 888, and v11/v12 had 919 and 917. These
are physical paths and finish times, with each pair's own denominator.

## Decision history

The earlier v10 study held the candidate under a strict v9 water comparator.
That guard preserved a benefit of an unshippable short creek, which also
stranded racers. Its ambiguity motivated this new live-only hard baseline.
The prior decision remains intact. V12 tests the same geometry prospectively
on disjoint rooms, and repeats the stall. V11's coupled width rule also lost
the v9 water benefit and failed its earlier guard. Its diagnostic status
does not add a distinct qualifying failure.

Under the [registered stopping rule](protocol.md), the reviewed v9 creek
trial and reviewed tower geometry are distinct failed mechanisms. Repeating
the tower as v12 adds no third failure. The previous v10 access counterexample
has been tested on the larger independent panel and disqualified by the
new stall. The v11 combined counterexample has been resolved by its water
and access evidence. Stop the current sequence. A genuinely different
mechanism with evidence of an unresolved practical benefit can justify a new
prospective study. These results do not prove that all possible terrain is
exhausted.

## Guidance for initial levels

Retain live v7's full 610–790-unit creek, dry bank recovery and supported
upper lips. The first landing is 608 units wide, higher decks 368 units
wide with 375-unit rises. The three upper offsets are 0, 92 and 116.
Preserve the seeded phase, common start, ordinary in-race creation and
natural finish contact. Keep both upper approaches and ordinary swimming
available to every start. Test all six arrivals through the summit. A narrow
creek can reduce long water exposure while changing approaches and leaving
racers short of uses. Check actual bank contact and eastward travel before
counting a cable as a crossing. An upper shift can improve close finishes
while stranding a third racer. Inspect fixed live cutoffs, delayed leaders,
and every persistent stall. Preserve real bearing containment and visible
collision edges. The zero-only and nonzero-only probes are diagnostic controls
and have no independent confirmation.

## Reproduce

See [replay](replay.md), [spec v2](spec-v2.md), [discovery verdict](discovery-verdict.md)
and the [native visual review](reviews/artist-render.md). The paired reports
use the frozen 10,000 room-stratified draws. Full raw receipts and source
patches remain local. The corrected moving-flag diagnostic normalized the verified +24 world-coordinate
offset and passed two complete local rehearsals. This resolves the earlier
local assertion ambiguity. Published verification was not performed for the
rejected runtime change.
