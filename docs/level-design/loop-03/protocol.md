# Loop 03 · Can different first climbs reach the same elevated supply?

[Issue #3](https://github.com/mcbradd/GTFM_Party/issues/3) requires the maker and five rivals to be able to compete on a single generated course. Choosing a legal first launch can leave the racer without the supply needed to keep climbing. The question is whether the bag’s relationship to a **moving** ascent explains that loss, or whether opening timing, the tool actually available, competitors’ claims or the exit requirements explain it better.

Method owns this protocol, `scripts/level-analysis*` and the archive. Simulation owns the accelerated host and its journal. Independent QA checks time, ordinary gameplay parity, legal maker layouts, actual contact, tool spending, first ticks and points in a separate checkout. Match on room, profile, physical layout, arm, block, maker, seat and simulation tick. No production changes during this hour. No individual demonstration replaces an ordinary simultaneous six-racer result.

## Starting evidence

* [Loop 01](../loop-01/panels.md) compared `a8dddaf` to the game released as `6515e70`. Close finishes on opposite supports went from zero to 462 of 1,152 on its unseen ordinary panel. Preserve both supports and ordinary player control.
* [Loop 02](../loop-02/panels.md) compared `6515e70` to game candidate `49cf1dd` on the original challenge set. On its unseen panel 6,420 of 6,912 starts finished, up from 2,789. The two releases matched on ordinary panels. On the extended challenge replay, 13 fresh failures still lacked chalk and six had received it but lacked a third personal use. On common rooms, vault, lift and fan accounted for 64 persistent misses at the raised center bag. These are observed outcomes after selecting short-clock misses. Room prevalence and strategy effects require separate comparisons.
* The [deployed build](https://github.com/mcbradd/GTFM_Party/actions/runs/50845356553) `161b4359ed8f94a21cdf9665f144409a8e0f8d23` differs from the tested candidate in `draw.ts`, which hides a label over active chalk. Its [six-client match](https://github.com/mcbradd/GTFM_Party/actions/runs/50845511972) recorded seat totals 10, 25, 10, 17, 29, −1 including the prescribed P6 maker miss. Two more public checks covered placement and contested use. Local `C:\Projects\GTFM-level-evidence\release-02\161b435\release-proof.json` has SHA-256 `947a6f67da2555c514d4e47282a1c850fdd39668ce28427e75f9e428f5d26f8b`. Use the published source tree `d6dc3c67c32346b092ec132a77dd0fcaa4b96c50` as the new control.

The [approach forecast](../../../src/games/edition/chalkApproach.ts) samples a standing capsule and a point 32 units above it. The [normal CPU](../../../src/games/edition/party.ts) can steer during flap, vault, lift and fan. In [movement](../../../src/games/edition/river.ts), vault waits before an impulse, lift accelerates, a fan builds upward speed and a step climbs with alternating motion and pauses. The same steering duration can therefore shift a body different horizontal distances before it reaches pickup height. A projected contact does not award chalk. Only the eligible same-layer body at [actual collider separation](https://rapier.rs/javascript2d/classes/Collider.html#contactCollider) within the game’s one-unit tolerance receives six doses once. Record the first deployed bag, first contact, first launch, actual steering, ascent mechanism, use, credit and the finish separately. A receipt on the launch tick does not establish possession before the press.

## Sampling and outcomes

Use the production terrain, normal host timing and word rules, actual maker validation and authoritative first ticks. Draw distinct rooms without replacement from 0–49151. Exclude all earlier discovery and pilot rooms and QA fixtures listed in the manifest. Use one sampled profile `room × 6 + turn` in each room. Keep that profile, objective, WPM by seat, correction sampling rule and original opening schedule fixed across comparisons. The course stays constant while the maker rotates twice. An ordinary match advances the course. This isolates role from map.

Keep the [original openings](../loop-01/protocol.md#what-a-level-measures) and 45-second timer, including legal finish tick 5,400. Score the [official six places](../../../src/core/raceScores.ts) and all six running totals. A finisher beats each later or missed racer. A miss beats nobody and a tie gives neither player credit against the other. Report sole and shared firsts separately. Maker +1 or −5 belongs in scoring only. Report completion by maker, seat, family and speed, capped and valid finish times, wipeouts, object claims, failed or pending drafts and actual route use. Keep all assigned entrants even after a refusal, unused item, intervening rival’s line or missing launch. No conditional exclusion of difficult levels.

## Three fields, four controls

Run each arm as twelve simultaneous races. Keep the maker’s original objective, piece order and legal claims on every variant. The same river seed can support more than one word-built obstacle course.

1. `base` repeats the ordinary game. `prior` draws independently from the [eight challenge recipes](../loop-02/protocol.md#recipe-and-comparison-arms) with equal probability. Both use the published approaches. The comparison panels still use their fixed balanced schedule.
2. Draw one diagnostic recipe uniformly from 0–53. Its remainder modulo nine picks x from 3044, 3052, 3064, 3072, 3080, 3088, 3096, 3108 and 3116. Its integer quotient by nine picks y from 237, 210, 175, 120, 78 and 52. Keep x at least 25 units beyond the right edge of the log so the ground control also fits. Record actual coordinates even if several requested positions converge. Add a fixed bank stone at x 3170 and climbing chalk at that position. Preserve ordinary maker validation. `stock` runs with all normal approaches.
3. `trial` runs the identical diagnostic link with three competing approaches. For rows numbered by block × 6 + maker and columns by seat from zero, take the [original schedule](../../../scripts/level-study/instrument.mjs) modulo three. The two racers per policy in each race produce 24 starts per policy, four in each seat, four as maker and four per opening. The [blocking principle](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm) controls these margins. The rotations below address remaining interactions.

| Policy | Control through the first launch |
| --- | --- |
| 0 · Normal | Existing ground decision, including any detour, then normal steering toward a landing target. |
| 1 · Vertical | Forgo the first ground detour and release from the ordinary approach. Keep horizontal input neutral during early rise. |
| 2 · Intercept | Use the same approach as vertical. Move horizontally toward the actual eligible bag when more than three units off its x. |

The active alternatives affect ordinary input only. Preserve real equipment priorities, claims and retries. On the first steerable rise only, allow steering for flap, lift, vault, fan, spring, bounce, thrust and step. Keep the step target within 16 units of the ascent axis. Preserve automatic alignment. End the intervention on receipt, when 40 units above the bag or on termination of that rise. Resume ordinary landing control. Never override a line, tether or chalk climb. Direct access to the simulated bag location is a diagnostic assumption. It cannot establish that a player can find or intercept it.

## Dominance and tests

On `trial` only, compare each unordered pair of approaches. One dominates its rival on this course if it finishes at least 16 of 24 times, leads by at least 24 total strict beats, has a higher mean beat count in at least seven of twelve races and has positive total leads in both blocks. Keep all qualifying ordered pairs. A unique overall leader must beat both rivals. Keep non-dominance and stalls separate.

Before interventions log the leader, rival, observed margins, predicted cause and failure conditions. The hypothesized advantage comes from the horizontal position of the moving first ascent relative to the bag. Let B and C be the leader’s total strict beats and actual receipts respectively minus those of its fixed rival on an arm. All tests use the original signed direction and both outcomes. A change of 12 beats and four contacts in 24 assignments corresponds to half a strict beat and one sixth of a receipt per entrant.

1. **H1 · Height.** Lower only the bag to y 305 at its actual x in `low`. Require B(trial) − B(low) ≥ 12 and C(trial) − C(low) ≥ 4. A low bag may also change pre-launch behavior. This comparison tests the entire placement contrast.
2. **H2 · Opposite side.** At the same height set `mirror` x to 6160 minus actual x. Require B(mirror) ≥ 12 and C(mirror) ≥ 4. If x is unchanged, flag the repetition. A pass then provides no independent evidence of transfer. A failure at a different x suggests side dependence.
3. **H3 · Independent assignments.** On the original diagnostic course add one and two modulo three to approach assignments in `rotate1` and `rotate2`. Require B ≥ 12 and C ≥ 4 on each rotation. Across the three mixes every seat, opening and maker combination encounters every tactic. Competitors rotate too.
4. **H4 · Normal lateral steering.** Compare the kit priorities fan, lift and vault, normally steered, with step, spring and bounce, normally left to rise. Keep the mixed trial approaches and original link in both kit arms. `kit1` uses the matrix below. `kit2` adds three modulo six so the same seat changes class. Pool the two arms within class to get 24 starts per policy per class. Require B(steered) − B(other) ≥ 12 and C(steered) − C(other) ≥ 4. Report the preferred and actually launched tool, refusals, typing cost and changes of priority independently. No assignment guarantees use. The classes differ in motion and word cost, so this test alone cannot attribute the result solely to steering.

The matrix follows the row and column conventions above. IDs 0–5 are fan, lift, vault, step, spring and bounce. Each appears once per race, twice per seat, twice per opening, twice as maker and four times per tactic in each arm.

~~~
3 0 4 1 5 2
1 2 5 0 4 3
5 2 1 4 0 3
0 3 2 5 1 4
4 5 1 2 3 0
3 1 0 2 4 5
2 4 5 1 3 0
4 0 2 3 1 5
1 3 4 0 5 2
0 5 3 4 2 1
2 1 3 5 0 4
5 4 0 3 2 1
~~~

An unmet condition disproves the named prediction on these runs. All four must pass for the joint explanation. Check launch trajectories, missing contacts, opening costs and personal-use deficits even when the leader wins. Separate the effect of skipping the ground detour from the choice of vertical versus intercept on the same approach. Record repeated contrasts, exceptions, verdicts and notes before proceeding to another room.

## Timing and archive

Run until at least 3,600 seconds of actual racing. Merge overlapping worker intervals and exclude idle time, setup, suspension, pilot runs and diagnostic replays. Finish the last room. Preserve the seed, source tree, scripts, raw records and per-file digests. Store the exact journal, including predictions, observations and outcomes, and deterministic gameplay fingerprints in the knowledge base. Independent QA audits the clock and fidelity. Recompute every decision and score from recorded races.

## Comparison and exhaustion

After the full hour, use the results to draft one player-facing proposal. Require independent game design, programming and art SWOTs and agreement on the same revision before implementation. Freeze one primary endpoint, exposure and direction in that spec before measuring the implementation. Even a negative hypothesis requires an implemented trial and comparison. Reject a harmful trial without publishing it.

Use the unchanged [benchmark](../loop-01/protocol.md#comparing-releases) and [supply comparison](../loop-02/protocol.md#comparing-a-future-candidate) on `a8dddaf`, `6515e70`, `161b435` and candidate. Also compare the immediate parent if production changed concurrently. The incremental effect is against the current published game. Keep ordinary and eight-recipe challenge panels separate, with exactly the previous recipes assigned by panel index modulo eight, the original twelve assignments per room and ordinary CPU decisions. The altered tactics and elevated diagnostics cannot earn release credit. Keep all previous measures including the coarse channel and tool signature and the independently observed opposite-support landings within one second of first.

Use 96 rooms at common offset 0 and 96 unseen rooms starting at offset 576. Offsets through 575 are historical. Keep future rooms sealed until the trial is frozen. Repeat the first twelve per panel at 120 seconds. Keep timers separate. Compare matched room means with the existing 2,500-draw whole-room bootstrap. A new unseen panel replaces one inspected during iteration. Keep every attempted comparison. Retain the original practical thresholds of **+5 percentage points** on close races with different routes, **−0.25** in mean strict beats between the leading two openings, or **+2 percentage points** in maker or overall completion. Evaluate only the selected primary for the success decision. Require the chosen threshold and a paired 95% interval excluding zero on unseen rooms, with the same direction on common rooms. If evidence is imprecise preregister a larger independent panel. Never count seats, arms, repeated clocks or draws of one room as independent.

Check whether gains cost a rival a playable approach or a real finish. Compare each actual route, personal use, delayed input, seat and speed class. Reject gains from delay, extra failures, repeated stalls, artificial ties, missing alternatives or unearned credit. Inspect recurring failures even when their frequency cannot explain a full threshold gain. A verified narrow fix with independent player evidence may have release merit. Report it separately from the benchmark verdict, with the same guardrails and [published six-client proof](../../production2/verification.md).

Apply the [original stopping rule](../loop-01/protocol.md#when-to-stop) across all loops. The first two loops each produced a practical improvement, so the plateau count starts at zero. Require at least two successive **full** loops testing different plausible remaining causes, each with an upper paired bound below its chosen improvement threshold or a demonstrated disqualifying regression. A practical gain restarts that count. When zero rooms change, the one-sided 95% upper bound on the room event rate is `1 − 0.05^(1/n)`, about 3.07% at 96 rooms. Check rare effects separately before claiming negligible rates. Challenge the best remaining explanation with a real alternative strategy or control, account for unresolved exceptions and disclose limits. No negative panel proves a universal optimum or human enjoyment.
