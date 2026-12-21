# Terrain 03 · Cross-build comparison and decision

**Keep live `7c6144c`.** The diagnostic v11 does not qualify. The two new bare-course panels show a repeatable live-relative access signal for held v10, and a weaker independent signal for v11. Neither resolves the preregistered comparison with v9. No release, change to the signed guards, or saturation claim follows.

## Conditions and provenance

Each panel has 42 distinct rooms, six balanced width-index blocks and 252 scheduled turns. The panels are disjoint. Every start uses six unedited stock CPUs, both timers off, an empty course hash, no maker or building phase, no pre-placed props or objectives, normal in-race creation and the natural finish. All six starts and turns stay together in room bootstrap samples. The live first finish plus 120 ticks is the common fixed cutoff for every arm. Own-first plus 120 is a separate sensitivity. A close round requires two distinct finishers with verified first-upper grip, clearance and landing on opposite sides. Ties have no seat priority. A missing or censored round is zero in the scheduled primary. Water and pace use each pair's jointly complete turns; censored turns remain visible in the completion count.

The [paired reports](cross-build.json) use the [compact cross-build runner](../../../scripts/level-study/terrain03-crossbuild.mjs) and [canonical reporter](../../../scripts/level-study/terrain03-report.mjs). They retain the same live cutoff even when comparing two other builds. The v11 discovery arm is probe K, selected on discovery; the fresh arm is the isolated native diagnostic implementation. Its discovery parity and the independent native checks are recorded with the [replay](replay.md). The paired 95% intervals use 2,500 whole-room draws within modulo-seven strata, LCG seed `0x743abc21`, sorted indices 62 and 2437. These intervals describe the observed panels and cannot establish rare online failures.

## Access and completion

| Build | Discovery fixed / own / full | Fresh fixed / own / full |
| --- | --- | --- |
| Original `b2eb26d` | 110 / 113 / 42 | 111 / 104 / 42 |
| Live `7c6144c` | 157 / 157 / 42 | 157 / 157 / 42 |
| Rejected v9 `b2184a26` | 139 / 149 / 39 | 135 / 149 / 40 |
| Held v10 `d2a9048b` | 175 / 179 / 42 | 171 / 178 / 42 |
| Diagnostic v11 K | 171 / 178 / 42 | 165 / 166 / 42 |

Close counts are out of 252 scheduled turns, full matches out of 42. The v10 fixed gain over live is +7.14 points on discovery (95% +3.17 to +11.11) and +5.56 on fresh (+1.98 to +9.52). The own cutoffs gain +8.73 and +8.33 points. This is a genuine repeated common-time access signal. It is smaller than the moving-cutoff result, particularly on fresh. It does not qualify v10 under its signed water guard or erase the online concern. The 178 fresh figure is v10's own cutoff. It is not its fixed count.

K's fixed gains are +5.56 points on discovery (95% +1.59 to +9.13) and +3.17 on fresh (−0.79 to +7.14). Own counts are 178 and 166. On fresh, K gains 18 and loses 10 fixed rounds versus live; 18 of 19 own gains survive the fixed cutoff. Fixed gains/losses by turn are 0/0, 4/0, 4/5, 2/2, 4/2 and 4/1. Its fresh interval includes the practical threshold and zero, and its point estimate falls below +5. This diagnostic is not a qualifying release even if another endpoint improves.

Live improves fixed access over the original by +18.65 and +18.25 points, with all 42 matches complete on each panel. Verified left first-upper starts rise from 220 to 398 of 1,512 on discovery and 222 to 418 on fresh. Both sides are used in 183 to 223 discovery turns and 174 to 231 fresh turns. This is broader access, with a cost in pace. Live's mean paired finish delay is +30.46 and +33.79 ticks against original, +22.20 and +35.96 below 30 WPM. Median first shifts +25 and +33 ticks and last +22.5 and +43. Seven and eight seats respectively delay at least 360 ticks. These tails require inspection and do not establish a universal improvement in speed. Long unsupported crossings are unchanged against original on both panels.

## Water, stalls and physical interpretation

| Comparison | Discovery long second crossing | Fresh long second crossing |
| --- | --- | --- |
| Live → v10 | 1,123 → 1,123 / 1,512 | 1,128 → 1,128 / 1,512 |
| Live → v9 | 1,085 → 1,015 / 1,464 | 1,088 → 977 / 1,464 |
| v9 → v10 | 1,015 → 1,085 / 1,464 | 977 → 1,088 / 1,464 |
| Live → K | 1,123 → 1,104 / 1,512 | 1,128 → 1,117 / 1,512 |
| v9 → K | 1,015 → 1,067 / 1,464 | 977 → 1,078 / 1,464 |

Long means more than 36 wet ticks without qualifying support. The first crossing is unchanged. The two live→v9 rows use live's subset of turns jointly complete with v9, so their live counts differ from all-turn live. V10 preserves live's water exposure. Against v9 it loses the shorter-creek benefit by +4.78 and +7.58 points. K increases long unsupported second crossings by +3.55 and +6.90 points against v9. On fresh its turn 1, 3 and 6 increases are +10.16, +6.91 and +12.08 points. The signed +3 overall and +5 per-turn guard fails. This is a lost v9 benefit, not a water regression against live.

V9 completes 39/42 discovery and 40/42 fresh matches. Its discovery censored turns are 2804 T4, 11282 T3 and 21874 T6. The fresh censored turns are 36375 T5 and 58361 T1. The extended observations retain two-credit roof stalls and the 14,400-tick prefixes. V10 and K complete 42/42 on both panels. J and C also retain the three discovery stalls. Extended runs diagnose the stall and never add finishes to scheduled outcomes.

The [contact archive](contacts.json) and [delay paths](delays.json.gz) retain actual motion and support. At original width index 6, K/J's 790-unit creek exceeds the 580-unit post spacing. In 36 targeted rounds, K/J had 16 submissions, eight accepted placements and eight stationary endpoint contacts, with no eastward ride or two-bank span. C/v9 had 15 submissions, six acceptances and no eastward ride. Legal placement and finish credit alone cannot establish a useful crossing. Narrowing a width may alter the approach, creation sequence and dependent solids. The selected width groups are exploratory and do not isolate a causal mechanism. Discovery K recorded three eastward rides across the changed widths. The passive fresh repeat matched all 252 native rows and found zero bank spans or eastward rides in 42 post checks across all seven width groups. A feasible post interval therefore did not establish repeatable use.

V10's median first/last shifts are +11.5/+13 ticks on discovery and +4/−3.5 on fresh. Mean paired delays are +2.73 and +4.64, with +0.89 and −0.41 below 30 WPM. Fresh has two delays at least 360 ticks, retained in the paired report. The reported shared online traversal check failed twice on held v10 while live passed. P2 and P3 were observed riding a long zip. The assertion measures distance to the moving flag, so terrain offsets can alter its interpretation at the same physical progress. The failure cause remains unconfirmed. This is a separate release concern, and local Demo results cannot settle it.

## Decision and remaining question

The signed v9 rejection, v10 hold and K diagnostic rejection stand. The water guard is a design choice that preserves a benefit of the unshippable narrower benchmark. Relaxing it after seeing the results would change the study. Conversely, the benchmark's stalls mean its water advantage cannot be treated as an independently viable course. The repeated v10 fixed-cutoff gain is a concrete unresolved counterexample to a claim of no practical access gain. The v11 fresh access interval is inconclusive and its water harm repeats. It cannot count as a successful qualifying build or a distinct qualifying failure for the stopping rule.

Keep the live course while resolving whether a prospective terrain-only change can retain the repeated upper-access gain and preserve meaningful water alternatives without the shorter course's stalled arrivals. Reproduce the online check independently before any release decision and investigate its failure without assuming a cause. The historical template studies do not count toward the two distinct unsuccessful reviewed, implemented and compared trials required by the [protocol](protocol.md). Earlier practical gains reset the count. No stopping or publication claim is made here.
