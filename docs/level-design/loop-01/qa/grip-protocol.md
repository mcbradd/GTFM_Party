# Paired test of the two grips

Issue #3 asks whether six simultaneous racers can use genuinely different approaches to the same flag. This addendum investigates the apparent advantage of step equipment over steered launches. Its time is separate from the one-hour discovery clock. No holdout rooms are consulted.

## Evidence available before this test

The method analysis of already completed discovery courses found a larger step advantage between launches one and two when an alternative kit steered left. In party.ts lines 626–632, 2925–2935 and 3088–3100, a flap, lift, vault or fan launch steers towards one of six deck positions. When chalk is next, the CPU then walks to the right grip. collapse.ts fixes the viaduct axis at mill + 218. airspace.ts lines 41–76 checks grip on both supports, centered 132 units either side with 14 units of tolerance. Crossing to just one of those supports may bias the results even with unchanged terrain. The HUD is not involved in the CPU's decisions.

## Frozen sample and treatments

Use the first 380 completed loop-01 discovery levels only. In chronological order take the first four per maker layout (profile mod 6) with step and a steering kit opposite each other in the six first-ascent kit list. For each course repeat both controlled assignments, both blocks and all six maker positions. Each kit has 24 assignments per profile across both rotations. Compare the same seat, opening, speed, maker and block when step exchanges with the steering kit. All other seats continue to play normally. This is a diagnostic on selected profiles. It cannot estimate the prevalence of this problem in unseen levels.

1. Replay the production right target from the recorded matches. Require every baseline field except wall time and the extra observer to reproduce exactly.
2. After the first elevated landing, when the racer needs grip on the way to the summit, aim at the nearer legally supported pier. Keep the existing target for ties or when the left grip is invalid. Check anchor and hasGrip on the actual generated terrain. No new input, placement, clock or ability is introduced.
3. In a directional control, always prefer the legal left pier after the first elevated landing. This checks whether a traversal cost can also be imposed on racers already near the right.

Preserve original in-air steering, taking off at the foot, trigger timing, word claims, speed, scoring and shared items. Record left and right actual chalk takeoffs, first landing positions, use of the assigned mechanic, missed attempts and all finishes. Record accepted switches separately from intended approach. Use 45 seconds (5400 ticks) in all arms.

## Predictions and adjudication

* **Approach cost.** For each paired assignment measure the steering kit's first-to-second launch duration minus step's. Assign 5400 as the duration if either launch is absent for a racer. Group before the intervention by the steering target in party.ts. Targets 2823, 2885 and 2947 are on the left. The others are on the right. Support the targeting explanation if nearest reduces the left-targeted mean loss by at least 10 ticks, by at least 10 more ticks than for right targets, and more than half the sampled rooms show a reduction on the left. Also report paired successful first launches and a diagnostic subset with owner, credited kit, same other builds, first x within two units, six chalk ascents and a valid finish in both original assignments. Keep failures in the primary counts.
* **Direction control.** If moving between the two piers is costly in either direction, always targeting left should worsen the steering kit's own launch interval for the right-targeted cohort by at least 10 ticks on average compared with stock. Compare first landing and chalk x values to distinguish uptake from the assigned target.
* **Practical race outcome.** At least 1 in 10 races should have finishers from both supports within 120 ticks of the winner under nearest, above stock. Identify a support by the first actual chalk launch after the opening launch, classifying x within 15 units of each center. Report whether the racer stayed on that side for the remaining chalk ascents. Score each seat independently and retain ties and misses. The strict safety condition is no lost individual finish or maker finish versus the recorded right control. Separately report any gains, maker totals, finish times with misses capped and first-vs-second and final approach timing. Do not count winning the intermediate split as winning the race.

Reject each stated prediction when its conditions fail. The interventions isolate a CPU aim choice in a fixed host and generated environment. They cannot establish subjective legibility, player discovery or actual network conditions. Save this protocol and the ordered sample before running any alternative.
