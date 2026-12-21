# Loop 02 · Reaching a shared supply before launch

Issue [#3](https://github.com/mcbradd/GTFM_Party/issues/3) needs all six players, including the maker, to have a playable route on their shared course. A bag placed a few units beyond the usual departure point can leave all six without climbing supplies. This loop asks when making the detour is a competitive strategy and whether the approach helps a player discover and execute it. A missing pickup is a diagnostic. Only an earned finish can establish a scoring benefit.

The method owner maintains this protocol, `scripts/level-analysis*` and the knowledge base. Simulation owns the instrumented host, signed source identity, raw matches and append-only journal. QA independently checks production parity, elapsed time, legal course replay, credits, scores and the original failure. Use separate checkouts. Match on profile, layout, arm, block, maker, racer seat and shared tick. No runtime edits during discovery or review.

## What the first loop established

Start from [6515e70](https://github.com/mcbradd/GTFM_Party/commit/6515e701331f46fb97940c3d0ab8874729877351), source tree `9153133e2164e919a8401a205e56f808baf36a3d`. Loop 01 made both supported mill approaches playable above the first landing. On its final [96-room panel](../loop-01/panels.md), the released game recorded 462 close races using both supports in 1,152 races, up from zero. There were 6,635 finishes in 6,912 starts, 1,104 maker finishes and 1,052 races with distinct near-finish tool or channel routes. The previous control had 6,610, 1,095 and 1,056 respectively. Keep both route measures.

The [published build](https://github.com/mcbradd/GTFM_Party/actions/runs/50815492654) and [six-client match](https://github.com/mcbradd/GTFM_Party/actions/runs/50815606080) identify that exact revision. In seat order the totals were 18, 21, 19, 10, 22, 0. The prescribed grounded P6 miss on the elevated drink tests the −5 maker rule. A separate public controls check on profile 185754 recorded six finishes, points 1, 3, 1, 2, 5, 4 and no reported errors. These scripted checks establish specific online behavior. They supply no estimate of typical player success.

Local release receipts under `C:\Projects\GTFM-level-evidence\release` are `6515e70-hosted.json` (SHA-256 `bd07b9de1b29c0e4fe6b3c58b42c33e9b66c53bc78503716ab1d45f3ee3b48a2`) and `public-1797861171165/result.json` (SHA-256 `6e5f98279704d52d6f1e7b06da20827816189a873ebe63f66ea1274aa3565f42`). The latter directory includes the course, traces and independent views.

## Why measure physical contact

In [the recorded exception](../loop-01/spec-v2.md#boundaries-and-remaining-uncertainty), profile 103175, block 1, maker P1, an enabled spent umbrella at x 3047.721 displaced the bag from target x 3073.174 to x 3107.721. On the original game the six closest collider gaps ranged from 1.789 to 3.539. No one took a dose and no one finished even in 120 seconds. The other eleven races on the profile did not wipe out. Keep this room as a separate diagnostic. A CPU miss cannot establish that ordinary controls cannot reach the bag.

* [Maker courses](../../../src/games/edition/cpuCourses.ts) must round-trip through [course loading](../../../src/games/edition/raceLink.ts), ordinary boundaries, the original goal, piece order, switch or parcel marker and shared word claims. A legal course can be challenging. Do not teleport a pickup, overlap reserved footprints or grant a word to manufacture a treatment.
* For an in-race pickup [river.ts](../../../src/games/edition/river.ts) targets the racer and chooses a nearby legal placement around expanded footprints. Enabled spent gear still reserves space in this mode. Capture the accepted body location. A failed placement is distinct from a successful word followed by a miss.
* Each racer can obtain six chalk doses once from the shared bag through same-layer `contactCollider` with tolerance 1. Rapier checks actual [collider separation](https://rapier.rs/javascript2d/classes/Collider.html#contactCollider). Rounded centers and horizontal distance alone cannot prove contact. Record each receipt separately, including simultaneous receipts, the claimant or maker source, first real launch, line or other tool, subsequent funded chalk use and finish.
* [Current targeting](../../../src/games/edition/party.ts) steers unstocked racers toward a common departure point adjusted for the log. While no rope is usable and the claim is free, the racer waits there. A claim can release this wait before physical receipt. A shared line may legitimately move a racer first. Track alternatives and missing opportunities, including unassisted runs. Do not assume a launcher created the bag or that chalk is required to finish.

## Sampling and assignments

Draw one profile per distinct discovery room from the original 0–49151 range, skipping previous discovery rooms, QA rooms 16374 and 17195 and the current pilots. The profile is six times the room plus a turn 0–5. Hold terrain, original maker objective, seats and speed draws fixed within a room. Each arm runs 12 simultaneous races, two maker rotations on the same profile. The default online match advances the terrain each round. Generalize only to the measured distributions.

1. **Stock control.** Retain the original six [opening assignments](../loop-01/protocol.md#what-a-level-measures) and CPU maker layouts unchanged for every room. Stock frequencies must never include enriched maker treatments. Keep opening and ascent measures for historical comparison. The current discovery trigger concerns access strategy.
2. **Competition.** On the trial layout cross the original openings with three approach policies. Give two racers each policy in every race using column `seat` of row `6 × block + maker` of the [frozen schedule](../../../scripts/level-study/instrument.mjs), modulo three. Each policy has 24 assignments, four in each seat, four as maker and four per opening. Keep ordinary speed, draft and claim behavior. Following [NIST's blocking principle](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm), preserve the assignments in each paired contrast except the explicit rotations.
3. **Outcome.** Apply the [original score rules](../../../src/core/raceScores.ts) to first valid ticks including tick 5,400 at 120 Hz and null for misses. A finisher beats each later finisher and each miss. A miss beats nobody. Ties earn no points against one another. The maker separately gains one for finishing or loses five for missing. Keep all six totals through each rotation. Record sole firsts, tied firsts, stalls and complete wipeouts separately.
4. **Attribution.** Use all assigned seats even if some never encounter the bag or can finish without it. Report actual pickup and route choices as explanations. The policies compete against one another on the same field. Other racers may adapt after a different launch. This contrast measures the whole strategy in that field, including any changes in competition for a word.

## Competing tactics

* **0 · Normal departure.** Follow the current CPU behavior throughout.
* **1 · Direct search.** When walking into the mill approach without chalk, steer toward the actual active shared bag. Use ordinary directional controls and a normal jump press if blocked or when a nearby bag is higher. A press can spend an existing launch item. Resume normal decisions after contact or loss of eligibility.
* **2 · Late search.** Follow the normal approach first. Begin searching only upon reaching the current departure zone, within ten units of `mill + 320`, if still unequipped and eligible. Then use the same search policy.

Search requires an unconsumed opportunity on the same layer, a racer on foot at the bank and no ascent, tether, vehicle or cargo. Keep the existing movement, collision, spending, task and finish rules. A body location read directly from simulation gives a diagnostic policy more information than a player may have. Verify visibility, control and ordinary execution separately. No word, bag or successful pickup is assured.

## Recipe and comparison arms

For each room draw one of eight recipes independently. Start with the original objective and placement order. Add the same bank stone at x 3170 and the specified supply or obstruction. “Near” is x 2980 or 25 units past the right edge of the generated log, whichever is farther right. A missing log sets no constraint. For any 82-wide umbrella allow at least 42 units past the log. Verify the accepted course link and actual deployed location, including the separately drafted bag in the two umbrella recipes.

| Draw | Maker addition | x | y |
| ---: | --- | ---: | ---: |
| 0 | Climbing chalk | 3270 | 305 |
| 1 | Climbing chalk | Near | 305 |
| 2 | Climbing chalk | 3080 | 237 |
| 3 | Climbing chalk | 3270 | 237 |
| 4 | Umbrella, racers may draft chalk | 3080 or farther for clearance | 293 |
| 5 | Climbing chalk | Near | 237 |
| 6 | Umbrella, racers may draft chalk | 3048 or farther for clearance | 293 |
| 7 | Climbing chalk | 3114 | 305 |

Run `base` with the standard layout and ordinary departures. Run `stock` on the generated recipe with ordinary departures, then `trial` on its exact hash with the three competing policies. Use `base` for historical frequencies and `stock` to measure the challenge of the new layout. Use only `trial` to select a leader.

Compare all three unordered pairs. For each, a policy dominates the other **on this room** if it finishes at least 16 of 24 starts, leads by at least 24 total strict beats, has the higher two-racer mean in at least seven of twelve races and leads in total beats in each block separately. Equal counts supply no lead. A policy can dominate one rival and lose to another. Report each ordered result without promoting the winner of one pair to an overall winner. A sole overall leader must dominate both. Keep no-dominance and stalls, including failures of both active approaches.

## Hypotheses and falsification

When any pair qualifies, log every ordered leader and rival and all four predictions before intervention. Across the same twelve races let B and C be leader totals minus rival totals for strict beats and individual receipts respectively. Include every assigned start, even if the policy never activates. Twelve beats represent half a beat per assignment and four receipts represent one additional contact in six assignments. The proposed explanation is that access to the displaced bag contributes to the observed advantage. Each prediction can fail independently.

1. **H1 · Remove displacement.** In `center` put a maker bag at (3080, 305) or move the umbrella to x 3340, preserving the source type. Require B(trial) − B(center) ≥ 12 and C(trial) − C(center) ≥ 4.
2. **H2 · Move the obstruction.** Move the stone alone to x 3350 in `clear`. If the strategy retains its advantage without that obstacle nearby, B(clear) ≥ 12 and C(clear) ≥ 4. This tests persistence. It cannot prove the stone has no effect.
3. **H3 · Change who tries each strategy.** On the identical trial course add one then two modulo three to every assigned policy in `rotate1` and `rotate2`. Every seat at the same opening, maker and speed tries all three policies across these runs. Require B ≥ 12 and C ≥ 4 separately on **both** rotations.
4. **H4 · Test a second displacement.** In `remote` place a maker bag at (3290, 305) or set umbrella x to at least 3052 with the same log clearance. Require B(remote) − B(center) ≥ 12 and C(remote) − C(center) ≥ 4.

Hold the selected pair and orientation fixed in all arms. Record failures, coincident placements, ineffective treatments and alternative mechanisms such as early line use or loss of a personal credit. Flag repeated layouts and count no duplicate as independent confirmation. With an umbrella, the test changes a reserved footprint. Resulting words and bag locations may vary. Elevated and lateral offsets can also change the jump and launch. Attribute the result to the complete stated contrast. A pass establishes that finite joint prediction. A miss disproves it for these runs, even if only one condition fails. No result establishes a universal cause.

## Time and record

Freeze this method and the host rules before starting the timed series. Append each observation and decision before starting another room on that stream. Retain the seed order, releases, settings, arm definitions, per-room race files with digests, event ledger, hypotheses, verdicts and notes for each test. Complete the final room after at least 3,600 seconds of measured active simulation. Merge overlapping intervals and exclude setup, suspension, pilots, diagnostic replays, analysis and idle time. Independent QA must confirm the count and timing. The compressed knowledge base preserves replay fingerprints and the original ledger. Raw traces remain outside the game.

## Comparing a future candidate

Keep the [first protocol](../loop-01/protocol.md#comparing-releases) and [acceptance criteria for the mill](../loop-01/spec-v2.md#comparison-and-publication). Use 96 rooms at common offset 0 and the next unseen offset 480, twelve original races each at 45 seconds and the first twelve rooms also at 120 seconds. Offsets 0–479 have been examined. Reserve 480 onward until the implementation and signed comparison are frozen. Retire every inspected panel and retain all attempts. Repeat on `a8dddaf`, `6515e70` and candidate, matching both layouts and timing inputs within each comparison. Use `6515e70` for the incremental effect. Also use the immediate parent for concurrent changes.

Measure ordinary courses separately from a deliberate challenge set of legal maker layouts covering a range of placements and crowded approaches. Use the same independent rooms for both. Weight rooms equally. Keep all attempts and each room’s paired observations together for the 2,500-draw bootstrap. A challenge set tests ability under exposure. It cannot establish how often players create those courses. Freeze the precise layouts and a single primary measure in the reviewed spec before inspecting candidate results. A gain in exposure-specific overall or maker finishes must reach at least two percentage points on fresh rooms, with a positive paired 95% lower bound and corroborating direction on common rooms. Never let a receipt count replace a finish or a favorable slice replace a failed primary.

Compare finish ticks, strict beaten opponents, points, near ties, tied firsts, entrant and maker completion, seat and speed patterns, rejection and pending rates, stalls, the original top gap, route variety and close finishes through both supports. Audit every lost finish and systematic shift in places, even with a net gain. Preserve first-loop gains. Reject improvements explained by wait time, ties, denial of alternatives, extra failures or lost access. Recheck the known 103175 exception, alternatives including a shared line or no deliberate pickup, and unaffected races. Require an actionable player benefit with ordinary controls and independent local views. A CPU-only correction cannot meet this test. Keep typing, legal claims, contact, clock, controls, scoring and packet agreement. Preserve the required [public six-player proof](../../production2/verification.md).

Compare with every earlier full loop. Apply the [original stopping rule](../loop-01/protocol.md#when-to-stop). One failed experiment cannot establish a plateau. Repeat the challenge using a different mechanism and fresh rooms. Neither success in scripted play nor an observed plateau measures human enjoyment.
