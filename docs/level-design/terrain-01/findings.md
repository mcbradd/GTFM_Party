# Terrain 01 · Findings

## Scope and evidence

The clarified study uses bare system-generated terrain on live 7c6144c, six unaltered stock CPUs, ordinary in-race creation, the natural finish and no maker or building phase. Earlier template studies are historical only. [Replay](replay.md) identifies the source, observers, exact receipts and reproducible commands. The [native parity check](qa/parity12067.json) independently checked 12067. Every observed launch passed the empty hash and six empty build arrays, zero props, snacks, parcel and switch checks. The 14,400-tick boundary is diagnostic only. The extended 57,600-tick observations did not manufacture a finish.

## Discovery and comparisons

| Arm | Complete matches / 21 | Observed rounds / 126 | Close opposite-pier rounds | Interpretation |
| --- | ---: | ---: | ---: | --- |
| Live | 19 | 122 | 68 | 15318 and 6174 stall on turn 4 |
| Original v6 | 18 | 122 | 43 | Context only, different terrain |
| Mirrored upper | 2 | 62 | 13 | Widespread first upper climb stalls |
| Compact upper | 19 | 122 | 62 | Same stalls, fewer close routes |
| Log 72 | 19 | 122 | 74 | Same stalls, modest close gain |
| Wide upper corrected | 19 | 122 | 68 | Same stalls, zero qualifying riders |
| Creek −120 | 20 | 124 | 72 | 6174 recovered, 15318 remained stalled |

The no-op wide replay retained 368-unit decks and failed all physical preflight checks for 440. Exclude it. The corrected replay verified 440-unit upper decks and the 608 first landing. All comparisons retain identical stock racers and common room draws. Missing turns remain missing. [Archived summaries](summaries.json.gz) and [receipts](receipts.json.gz) preserve provenance.

Live first climbs classified 194 left and 538 right. Fractional firsts were 40 and 82. Right accounted for 73.5% of exposure and 67.2% of firsts, so no route met the dominance rule. The mirrored test physically fit its bearings but left racers unable to grip the first upper climb. The compact shift did not resolve access. The bank-log shift altered approach timing without resolving the stalls. The wider catch did not rescue either stalled room.

## Selected creek trial

The narrower creek produces six real eastward cable riders and four close rider/nonrider rounds against zero live. There are 120 jointly completed rounds. The original-winner cutoff also counts four, with a different set of rounds. [Metric code](../../../scripts/level-study/terrain-metrics.mjs) clips positive, nonreversing cable movement to the creek. A nonrider can use another support; inspect its path before claiming an alternative. The result combines width, relocated solids and stock eligibility at 760.

In 6174 the live first seat reached the roof with two uses and remained unfinished. The narrower trial finished all six on turn 4 in 4,000–6,444 ticks and completed the match. In 15318 the same three seats remained at two uses in both versions. The change does not solve every access problem. The physical crossing is a small observed signal, and no subjective enjoyment is measured.

The close-pier difference is +3.17 percentage points on scheduled rounds with a paired whole-room 95% interval of −3.97 to +10.32. Full completion changes by +4.76 points with interval 0 to +14.29. Observed first/last medians were 4,043/5,386 live and 4,022/5,417 trial. Different observed sets prevent a pace conclusion. Use matched starts and all safeguards in [v2](spec-v2.md). No fresh rooms have been opened.

## Reviews

The [designer](reviews/designer-v1.md) requested explicit contact, denominators, safeguards and attribution. The [programmer](reviews/programmer-v1.md) approved an offline trial with generation dispatch and bearing checks. The [artist](reviews/artist-v1.md) approved the trial with native visual checks. The [independent QA](qa/parity12067.json) and [mirror target evidence](qa/mirror-targets.json) verify the observed limitations. V2 incorporates the requested changes. Independent signoff on v2 is still required before implementation. Publication is unapproved.
