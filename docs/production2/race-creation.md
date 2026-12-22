# Generated race creation and HUD · #3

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
