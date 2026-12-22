# Terrain 03 · Generation 11 diagnostic

**Rejected for release.** The independent panel fails the signed fixed-cutoff
gain and water safeguards. The generation remains isolated and the live
generator remains at 7.

## Results

All 42 discovery rooms and 42 independent rooms used six stock CPUs, empty
generated courses and untimed Demo. Each panel contains 252 scheduled turns.
Native generation 11 matched probe K across all 252 discovery turns after
normalizing the private header, generation and observer-only fields.

| Fresh arm | Fixed close / 252 | Own close / 252 | Full matches / 42 |
| --- | ---: | ---: | ---: |
| Original | 111 | 104 | 42 |
| Live | 157 | 157 | 42 |
| Prior v9 | 135 | 149 | 40 |
| Held v10 | 171 | 178 | 42 |
| Diagnostic v11 | 165 | 166 | 42 |

Fixed close requires verified opposite-pier grips and landings within the live
first finish plus 120 ticks. Missing and censored turns count zero. The v11 gain
against live is 3.17 percentage points, with a paired 95% interval of
−0.79 to +7.14. Both the +5-point threshold and positive lower endpoint fail.
The own-cutoff gain is 3.57 points. Discovery had 171 fixed and 178 own for v11,
with a fixed gain of 5.56 points. The fresh result does not reproduce that gate.

Against live, fixed gains and losses are 18 and 10. Own gains and losses are
19 and 10. Eighteen own gains also qualify at the fixed cutoff, and ten own
gains have a later first finish. Against held v10, v11 gains two fixed turns
and loses eight. Its fixed difference is −2.38 points.

## Water and timing

Water comparisons use each pair's jointly complete turns. Against live,
long unsupported second crossings are 1,128 and 1,117 across 1,512 starts.
Against v9, they are 977 and 1,078 across 1,464 starts, an increase of 6.90
points. Turns 1, 3 and 6 increase by 10.16, 6.91 and 12.08 points.
The overall and per-turn limits fail. Actual second-crossing wet ticks are
167,466 for v9 and 197,750 for v11 on those matched starts.

The live and v11 median first finishes are 3,930 and 3,921 ticks.
Median last finishes are 4,974.5 and 4,969.5. Mean paired delay is −6.02 ticks
overall and −17.70 below 30 WPM. Five v11 starts lag live by at least 360
ticks. The [delay traces](fresh-delays.json.gz) retain all six routes and
the corresponding placement decisions.

V9 remains censored at room 36375 turn 5 seat 4 and room 58361 turn 1
seat 6 after 57,600 ticks. Both 14,400-tick prefixes match their extensions.
The observed partial pair at 36375 turn 5 is recorded separately and gives
zero to the scheduled primary. V11 and live complete all matches.

## Physical contact

The passive contact repeat matches every fresh v11 row after removing its
added post coordinates. Across all seven width groups it records 42 accepted
long-line placements and 42 cable-mode contacts. None spans both bank posts
or moves east. At width 560, 22 placements are accepted across 44 submissions
and all contacts remain stationary. Discovery probe K showed three eastward
rides across the panel. The fresh gain has no demonstrated eastward cable
mechanism.

The [group report](fresh-groups.json) retains each original width group and
the 760-unit eligibility boundary. The [post details](fresh-posts.details.json.gz)
record actual placements, posts and cable motion. The
[effect report](fresh-effects.json) lists gains, losses and censored
observations. The [replay](replay.md) links source, observer versions and
checksummed raw receipts.

The diagnostic cannot authorize a release or count as a completed failed
implementation for the stopping rule.
