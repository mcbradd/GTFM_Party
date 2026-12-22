# Generated race creation and HUD · #3

> [Generation 11](landscape.md) supersedes the earlier geography, traversal, finish conditions and route checks below. Preserve seed authority, replay, shared claims, camera and HUD requirements. Use the [current verification guide](verification.md) for fresh rounds. Millwater belongs to archived course links.


The maker and five opponents race at once. Each controls a private draft,
camera, actions and view of the standings. One host orders requests and
physics on a common clock. Opening scores, typing, getting a refusal or
finishing never takes control from the other five.

## Findings and acceptance

1. **Keep creating by default.** On 999585bd the simulation accepted an
   eleventh build, but human recovery suggestions disappeared at seven.
   Two parts of the play guide disagreed. A human in any seat, including
   the maker, can submit any number of legal creations throughout Ready and
   the race until finishing. There is no counter to exhaust. Keep the
   CPU planning budget separate. Preserve vocabulary and family claims,
   collision checks, word lengths, ownership, simultaneous resolution,
   replay and editable rejections. Verify more than seven successes per
   seat, both visibility rules, useful hints after seven and a remote
   client's observation of a late claim.
2. **Require creation to finish.** Water recovery can get a runner across
   both basins. Verify the actual vertical separation from accessible
   terrain to the first elevated route in every generated field against
   movement physics. Keep both supported upper paths and the shared flag.
   Require three distinct uses of that racer's own accepted race creations
   for finish credit, plus every maker task. A maker placement, an issued
   object, a rival's crossing, three unused builds, repeat use or a bare
   touch of the flag cannot substitute. Exercise six simultaneous runners,
   shared and private items, a forced summit contact, recovery, and a legal
   completion. Retain first valid ticks, ties, misses and rotation.
3. **Explain progress and the next move.** On the baseline one build
   could show “Reach the red flag” at 1/3. Show the local seat, accepted
   creation count without a quota, own uses toward three, remaining maker
   tasks, movement or device cue, time, maker, round and finish count.
   Distinguish placement from use, make the next action clear and show
   the flag as ready only after all prerequisites. Keep a private reason
   for a refusal. Show all six positions, scores and current actions on
   demand for racers and continuously in Demo. Never leak private drafts.
4. **Give the field room.** At 568 × 320 the default race left 93px
   between the overlays. At 390 × 844 the seed wrapped, six cards took
   101px and the kit had its own row. Use a compact race header, a local
   goal, a single creation row and expandable standings. Preserve the
   floating stick, usable action targets, seed access, portrait keyboard,
   input suggestions, local follow and Demo leader framing. Keep the map
   clear of messages. Measure the vertical space between HUD and controls
   relative to the world canvas, excluding a docked keyboard. Target at
   least 60% at 568 × 320, 804 × 368 and 390 × 844, 50% on 320 × 568,
   75% at 1280 × 720 and 70% for landscape Demo in steady play. Exercise
   accepted and blocked builds, expanded scores and off-screen rivals.

## Ownership and evidence

The integrator owns party.ts, styles, camera integration, online match,
documentation and release. The quota audit owns raceChoices.ts and its
focused probes. The course audit owns generated terrain, river use credit
and physical diagnostics. Retain the existing ordered packets and course
format. Use the [Photo 1 contract](photo-1.md), [scoring](scoring.md),
[online proof](verification.md), [target sizing](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
and [status feedback](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
Exercise the deployed game with six independent browsers and the release
revision. Keep simulation and screen measurements distinct.

## Adversarial review and decisions

Three independent reviews covered creation requests, movement and finish
credit, and the rendered HUD. The following challenges changed the checks.

* **Could “unlimited” bypass other players’ claims?** The host still
  orders every build. Reject a duplicate after the seventh success, then
  accept another valid word. Verify hints survive and another seat sees
  the last claim. Replay history bounds do not limit live construction.
  Keep the CPU planner's seven separate from player suggestions.
* **Can I walk out of the water and jump from a rock?** Yes to the first
  part. All six runners reached the mill using movement alone on 294336.
  Compare the highest low surface, including rocks, to the lowest elevated
  landing, including ledges. Use the greater of step plus jump apex and
  recovery apex, with four units of contact margin. Generation 8 had a minimum
  separation of 157 on seed 53. Generation 9 had 155 on seed 467.
  [Generation 10](round-maps.md) has 205 on seed 46 against about 140.62
  required. Insert a
  low shelf or ledge that would pass a bank-only check and reject it.
* **Could someone else build the whole route?** Yes. The finish also
  requires distinct keys tied to the racer's own accepted, used items
  this round. Preserve normal support, tool, pickup, cargo and force
  effects. A second trip on the same object earns nothing extra. Inject
  a copied use set and a matching count for unused builds at the summit.
  The original count-only check allowed both synthetic cases. This was a
  robustness test, without evidence of a zero-build win in normal play.
  Compare ordered first finishes on each peer before displaying scores.
* **Could the HUD say a snack unlocked the flag?** The previous online
  check used the flag instruction as evidence of snack collection. Read
  the actual pickup objective instead. Show the use target separately,
  never display 4/3, and keep the next action and private build receipt
  available even at the mill. Check that the score toggle lists unused
  personal items and that a rejection keeps the next draft editable.
* **Could a large empty box still hide the player?** The first compact
  version met the normal clearance target but opening scores covered the
  local runner at 320 × 568. Use the measured HUD edge for camera bounds
  and map placement. Project the local dot from the canvas inset, compare
  against actual controls, and exercise suggestions, notifications and
  expanded scores. The percentage measures vertical space between the
  persistent bands. Floating edge controls and the map still use some
  pixels. This browser evidence cannot establish physical-device comfort.

See [reproduction commands](verification.md#generated-race-regressions)
and the [release jobs](../../.github/workflows/online-match.yml).
