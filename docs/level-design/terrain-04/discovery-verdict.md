# Terrain 04 · Discovery verdict for review

The [registered hypotheses](discovery-hypotheses.md) were committed before the
two test-only probes. The [paired reports](discovery-summary.json) use 126
scheduled turns in 21 new rooms. All seven arms completed 21/21 matches. The
[parity check](ablation-parity.json) compares geometry, all six paths, draws,
times, water and opening state, ignoring generation metadata alone.

| Arm | Fixed / 126 | Own / 126 | Long second / 756 starts |
| --- | ---: | ---: | ---: |
| Live v7 | 87 | 87 | 578 |
| Original v6 | 60 | 57 | 578 |
| Rejected v9 | 81 | 86 | 521 |
| Held v10 | 88 | 94 | 578 |
| Diagnostic v11 | 88 | 93 | 558 |
| Zero-only | 85 | 89 | 578 |
| Nonzero-only | 90 | 92 | 578 |

The full v10 schedule gains one fixed round with six gains and five losses
against live. Its own-cutoff gain is seven. Mean paired delay is +1.15 ticks,
+2.06 below 30 WPM. Median first moves 3969.5 → 3967, last 4626 → 4627.
No new stalls or ≥360-tick delays occur. Both water crossings retain the live
long-unsupported counts. The v9 water benefit is 57 starts, or 7.54 points on
this jointly complete panel. The v10 candidate retains full width. The v9
benefit and its previous stalls remain secondary costs.

The zero-only probe reproduces the full candidate's zero-offset group and
live's other groups on all 126 turns. It produces two fixed gains and four
losses. The nonzero-only probe reproduces live at zero and full v10 in both
other groups on all 126 turns. It produces four gains and one loss. This
supports the registered timing explanation within this panel. The identical
paths under matched geometry give no evidence of a cross-turn interaction
here. The probes do not establish a generally superior schedule. The full
schedule remains the only candidate, even though nonzero-only has two more
fixed close rounds on discovery.

The live-relative fixed gain is +0.79 points with 95% interval −3.97 to +5.56.
Discovery direction is positive and uncertainty is substantial. The 168-room
confirmation is unopened. Obtain independent reviews of the prospective v2
spec and verify the isolated v12 implementation against the exact v10 geometry
before opening it. No probe is eligible for confirmation. Preserve every
historical rejection and the fixed decision rules.

The invalid empty-dispatch attempt was segregated as `invalid-empty-dispatch`
in the external evidence directory. It produced no valid study rows and is
excluded from all reports and the archive. The completed v11 arm used the
registered 21 rooms.
