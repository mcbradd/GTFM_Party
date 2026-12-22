# Terrain 04 · Discovery observations and prospective probes

Registered before the two alignment probes. The 21 discovery rooms have 126
scheduled turns. All five prior builds completed 21/21 matches. Live and v10
had 87 and 88 fixed close rounds, 87 and 94 own-cutoff rounds. The fixed gain
is +0.79 points, interval −3.97 to +5.56 using the registered 10,000 draws.
This small discovery gain supplies weak corroboration. It does not settle
confirmation. The earlier two Terrain 03 panels retain their decisions.

| Live upper offset | Turns | Fixed live → v10 | Own live → v10 | Fixed gains / losses |
| --- | ---: | --- | --- | --- |
| 0 | 42 | 25 → 23 | 25 → 27 | 2 / 4 |
| 92 | 42 | 30 → 32 | 30 → 33 | 3 / 1 |
| 116 | 42 | 32 → 33 | 32 → 34 | 1 / 0 |

All six CPUs used the right pier more often. Across all starts, verified
left first-upper contacts rose from 200 to 246; both sides were used in 114 and
117 turns. The first finish moved later by a total of 1,230 ticks in the
formerly zero-offset group and earlier by 498 and 228 in the other groups.
This descriptive split suggests an offset-dependent timing effect. The
fixed cutoff prevents the delayed first finisher from extending the window.
At 12120 T1 the first finish moved 4037 → 4214 and a moving-cutoff success
failed the fixed cutoff. At 1591 T3 the first moved 4169 → 4040 and a left
finisher joined a right finisher within the fixed window. At 854 T2 the first
moved 3705 → 3831 and the formerly fixed-close turn lost qualification.
Actual grip, landing and finish records are reproducible with
`terrain04-pattern.mjs` and the archived raw rooms.

Original had 60 fixed / 57 own close turns; v9 had 81 / 86 and v11 had
88 / 93. V9 reduced long unsupported second crossings 578 → 521 on the
126 jointly complete turns. V10 retained live's 578, while v11 had 558. These
are observed tradeoffs. V9 and v11 remain rejected. No comparator changes the
sole candidate or the live-relative hard safeguards.

## Registered hypotheses

**Zero-only `[24,92,116]`.** Moving the formerly zero alignment may explain
the increased left contact and the later first finish. Predict the zero group
will reproduce much of its two gains and four losses, including fixed-cutoff
losses at 854 T2 and 12120 T1. Other groups should resemble live if turns are
independent. Compare all six paths, actual grip and landing, first finish and
water. A change in an untouched group or failure to reproduce the zero-group
effect weakens this account.

**Nonzero-only `[0,104,124]`.** The +12 and +8 changes may account for the
three net fixed gains across the other groups with less leader delay. Predict
the 92 and 116 groups will resemble v10 and the zero group will resemble live.
Check opposite physical piers, support at the +124 boundary, lost turns and
all finish times. An unchanged-group change or lack of gains weakens this
account. The probes may expose interaction with preceding turns; do not add
their effects as though independent.

Both test-only probes use the same discovery rooms, full creek and stock rules.
Only the full `[24,104,124]` schedule is a candidate. Neither probe enters
confirmation, even if its discovery result is better. Report all observed
gains, losses, pace, water and stalls before the spec reviews.
