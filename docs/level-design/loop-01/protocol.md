# Loop 01 experimental protocol

Freeze these rules before counting an hour of discovery. Keep pilot, discovery, holdout and public play separate. The inference unit is a room seed. Twelve permutations of one course share its terrain, opponents and timing.

## What a level measures

Use the production [terrain](../../../src/games/edition/terrain.ts), [tile constraints](../../../src/games/edition/collapse.ts) and [maker layouts](../../../src/games/edition/cpuCourses.ts). Draw a room without replacement from 0–49151 and a turn from 0–5. The terrain profile is six times the room plus the turn. Hold that profile and maker layout fixed across all races on this level. Rotate the maker role to separate scoring from the map. A normal match advances the terrain each round.

Run six racers simultaneously in the production host, with shared items, ordinary typing and claim checks, three distinct assists, seven builds, continuous physics, and independent first finish ticks. Use the optional 45-second race timer. A legal finish through tick 5400 counts. A miss is null. Compute [official scores](../../../src/core/raceScores.ts) including the maker's +1 or −5, sum by seat for each six-round block, and retain the maker's actual finish. Measure strategy strength separately by count of strictly beaten opponents, from zero to five. A miss beats nobody. Equal ticks give neither racer credit against the other. Record a shared first separately from an outright first. If everyone misses, there is no first.

Each racer tries one opening, then uses the regular CPU choices and movement. A refused or unused word stays in the assigned group. Check acceptance and actual actions before attributing a win to the word. These are opening policies against five specified competitors, with all six adapting through the host. Conclusions do not extend to every possible word or human strategy.

| ID | Opening | Predicted advantage for a wider second basin |
| ---: | --- | --- |
| 0 | equip fins | Yes |
| 1 | equip boat | Yes |
| 2 | equip car | No |
| 3 | coffee | No |
| 4 | equip wheel | No |
| 5 | equip board | Yes |

For seat s and maker m, numbered 0–5, assign policy (s + m) mod 6 for block zero and (13 − s − m) mod 6 for block one. Each opening encounters each seat twice and carries maker risk twice. Keep speeds fixed by room and seat. Preserve the host's order for simultaneous requests, correction draws, shared objects, retries and CPU route preferences. Timing and rivals' responses may change after intervention. The [older sampler](../../production2/race-sampling.md) measured variety under different opening timing. Its tick-zero builds are unsuitable as a control. Blocking follows [NIST's experiment design guide](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm). Compare distributions and extremes of realized play as in [Smith and Whitehead's analysis of level generators](https://www.pcgworkshop.com/archive/smith2010analyzing.pdf).

## Before changing a course

Log all twelve baseline races. Classify a policy as dominant **on this course** only if it meets all four conditions.

1. Its mean strict beat count exceeds the next best by at least one point.
2. It finishes at least eight times.
3. It finishes first at least six times, including shared firsts.
4. It strictly beats each other policy in at least seven races.

Keep every level in the denominator. Record nondominance, failed finishes and wipeouts separately. A stalled field does not establish balance. If a leader qualifies, write its identity, observed advantage, predicted mechanisms and decision rules before running the paired interventions. Never reselect the leader based on a treatment.

## What would disprove each prediction

For any quantity, the leader's relative value is its mean minus the mean of its five rivals on the same twelve assignments. For timing, use first arrival at the relevant x-coordinate, capped at the deadline when absent. Lower is better. Report missing arrivals independently. Each comparison uses the same terrain seed, maker layout, roles, typing profiles and policy schedule as the control.

* **Basin width.** Predict that more water favors the three aquatic openings and hurts the other three. Rebuild the second basin at 610 and 790 units, including dependent geometry. Subtract narrow from wide and reverse the sign for a dry opening. The prediction requires a rise of at least 0.5 relative beats and an earlier relative arrival at the far edge of that basin. Moving a bank also moves connected features. Attribute this contrast to the generated layout as a whole.
* **Opening length.** Predict that a shorter first word than the mean rival length provides a head start and a longer word incurs a penalty. Equalize the opening typing cost across phrases at six and eleven characters, retaining WPM, correction sampling and submission checks. Subtract each fixed cost arm from baseline and reverse the sign for a long opening. Both comparisons must gain at least 0.5 relative beats and show earlier relative arrival across the first channel. These diagnostic costs are experimental. They never enter a release.

A failed condition disproves the specified joint prediction for these runs. A passing condition establishes that finite contrast. Neither demonstrates a unique cause. Record missed checkpoints, failed attempts and alternative explanations. Complete each verdict before the next level on that stream. Keep testing until at least 3,600 seconds of actual simulation measured by merged active intervals. Exclude setup, pauses and duplicate time across workers.

## Comparing releases

Keep the same benchmark across loops. Freeze one primary target and a signed implementation spec before inspecting candidate results. Use a reproducible common panel and a separate fresh panel sampled without replacement from reserved rooms 49152–65535. Start with 96 rooms each. Use one profile per room, the same course inputs and two blocks on each revision, including the unmodified control. Retain sample offsets. A fresh panel becomes historical on inspection. For later comparisons replay every earlier release on the new panel. When production code changes concurrently, also compare the candidate with its immediate parent so unrelated changes cannot earn credit.

Track the share of races with two different successful routes within one second of first, the mean gap in strict beats between the two leading policies, dominant courses, maker and total completion, and each seat's results. Count an observed route by which channels the runner entered and the ordered sequence of ascent mechanics, ignoring word aliases. This is a coarse proxy. Check individual traces for counterexamples. Also record first and last arrival time with misses capped, ties, wipeouts, rejected and pending drafts, and completion by course family. Rerun a fixed subset at a legal 120-second timer to distinguish late finishes from persistent stalls. The default online race is untimed. Only the [six-client public match](../../production2/verification.md) covers network behavior and actual maker rotation.

Predeclare a worthwhile change as a gain of at least five percentage points in close races with distinct routes, a reduction of at least 0.25 in the top gap, or a gain of at least two percentage points in maker or overall finishes. These are practical design thresholds, not measured preferences. Require the chosen change on the fresh panel, corroboration in direction on the common panel and a paired 95% interval excluding zero on the fresh panel. Report uncertainty by resampling whole rooms with replacement. Reused common panels are descriptive. If evidence is imprecise, predeclare a larger new panel and disclose all attempts.

Reject gains explained by slowing everyone down, inflating ties, removing successful alternatives, adding stalled races or increasing failed attempts. Check individual regressions and seat effects even when the average improves. Investigate any repeatable loss in playability before adoption. Never count extra wait time or denied input as a better level.

## When to stop

Compare each completed loop with every earlier loop. After an improvement, restart the count. Require at least two successive full hours in separate loops with no worthwhile additional gain, each testing a different plausible mechanism from the accumulated failures. In both loops, the fresh paired upper bound on improvement must fall below the selected practical threshold or the treatment must have a demonstrated disqualifying regression. Zero observed changes alone are weak evidence for rare failures. For a binary event absent on n independent rooms, check the one-sided 95% upper rate 1 − 0.05^(1/n) before claiming a negligible rate.

Challenge the strongest remaining explanation with a new control or policy mix. Account for every actionable pattern, unresolved outlier and reviewer concern. Expand an uncertain comparison or investigate a promising exception before concluding. Record limits of the search. This stopping rule concerns the observed technique and policy space. It cannot certify a universal optimum. Never ship a failed treatment to create an extra release.
