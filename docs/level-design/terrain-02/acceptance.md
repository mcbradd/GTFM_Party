# Terrain 02 · Generation 10 evidence

The frozen trial is `d2a9048b1a8a587e897a98ff2815f9b58cdc9583` with source
`bc103223829a01b3d6ac5e4d70d1fba01ec1cb4b`. The signed specification and
reviews are in the parent `7745ce9c`. The evidence checkout retains live source
`6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95`.

## Results

| Panel | Live | Original | Prior v9 | Trial v10 |
| --- | ---: | ---: | ---: | ---: |
| Discovery close opposite-pier rounds | 95/126 | 69/126 | 91/126 | 98/126 |
| Fresh close opposite-pier rounds | 149/252 | 93/252 | 142/252 | 164/252 |
| Fresh full matches | 42/42 | 42/42 | 39/42 | 42/42 |

The fresh live-relative gain is 5.95 percentage points with a paired 95% interval
of 2.78 to 9.52. Discovery is +2.38 points with an interval of −0.79 to 6.35.
All 252 live/trial rounds completed. The trial has 18 new close rounds and
three losses. At the live first-finish cutoff the trial has 153 close rounds,
or +1.59 points. Six of the 18 gains require the later trial cutoff. Their
first-finish delays are 119, 97, 98, 70, 9 and 88 ticks. Two first finishes
were delayed at least 120 ticks and none at least 360. These timing differences
are observed consequences of the terrain; the stock race rules remain unchanged.

On fresh matched turns, median first finish moves from 3967 to 3978.5 ticks and
median last finish from 5001 to 5006. Mean paired delay is +4.30 ticks overall
and +3.61 below 30 WPM. One seat exceeds 360 ticks of delay. In 51637 turn 1,
seat 6 finishes at 4184 and 4688 ticks. Its first verified upper landing moves
from 3026 to 3296, while wet ticks remain 23 and 1034. See the saved paths for the
full sequence. Long unsupported crossings are unchanged against live.

Both sides are used in 223 live and 237 trial rounds. Left starts increase from
396 to 468 and right starts fall from 1116 to 1044. Log contact remains 1190 of
1512 starts. Fractional firsts and landing/finish sums by side appear in
`fresh-harms.json`. Ties receive equal fractional firsts.

The trial gains 28.17 points against original and 8.73 points against prior v9.
Prior v9 had three censored rooms, with four stationary seats still at two
credits after 57,600 ticks. Its narrower creek reduced long unsupported second
crossings by 6.54 points against live on matched turns. The trial preserves the
live creek and therefore loses that offline v9 reduction. Its increase against
v9 is 6.54 points overall, with a maximum 10.26 points on a turn. This tradeoff
is recorded alongside the live-relative safeguards. No fresh expansion was opened.

## Evidence

The [live comparison](fresh-trial10-vs-control.json),
[original comparison](fresh-trial10-vs-original.json) and
[prior v9 comparison](fresh-trial10-vs-prior9.json) include timings, water,
rejections, severe delays and turn groups. Corresponding discovery reports use
the same names with `discovery` in place of `fresh`. The harm reports retain
cutoff changes and physical route exposure. Their adjacent path archives retain
the severe-delay traces. The [acceptance archive](acceptance) contains checked
receipts, sampled paths, registered case details, extended stalls, exact observer
versions and the trial source patch. Full raw receipts remain in the external
evidence directory. All four native discovery arms matched their historical
probe paths, draws, timing and geometry except for the generation header.
