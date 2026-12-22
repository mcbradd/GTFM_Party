# Round seeds and generated courses · #3

All six race in one [shared landscape](landscape.md) with independent controls, cameras, objective credit and results. Use [the permanent race rules](scoring.md) for every new online, Solo and Demo round. Generation 11 supersedes the Millwater layouts below. Preserve earlier generators for explicit replay links.

## Audit of 8e8bbed4

* Unlocked Automatic returned undefined. Launch omitted the profile and Next
  sent null. The fallback used six times the room number plus the maker, then
  incremented the room number on rematch. Holding room randomness at 0.25
  produced 98304 then 98305. Even the online proof expected that sequence.
* Across seeds 0–1023 the opening, spawn, mill and log dimensions each had
  one value. Only 42 ground paths and 18 summit layouts appeared, despite
  1024 different whole fields. The six legacy ledge tables, CPU maker list
  and fixed drawing inputs bypassed the generator. Sky and quay pixels at
  a fixed camera and time were identical on 0, 1, 6 and 294336.
* The simulation also assumed a center of 500 and an opening of 320 for
  water, construction and recovery. Changing just the generator would
  separate visible terrain from what the racers can touch.

## Why the generation 9 fix missed the reported layout

On deployed revision 6b1d9f42, enter a seed while Demo is running and
refresh without leaving the field. The browser can skip the change event
and start the older saved value. A previously opened lobby could also
overwrite a more recent preference. Closing the field first avoided one
problem, but even successful edits often looked identical.

Of 1,024 consecutive generation 9 seeds, 908 had seed 1’s opening pattern.
The first three supports were forced to be crag, pine, crag. The route was
always a river followed by the same three sections in one of two orders,
then a seven-storey tower. Checking widths and offsets missed those fixed
choices. The generation 10 acceptance checks below reject this layout on
every fresh seed, including a deliberate request for 1. Keep the original
screenshot private.

## 1. Choose the seed once

The host, Solo or Demo chooses the opening map and reserves the next random
seed when each round ends, including the sixth round before a rematch.
Show **Next seed** separately from the finished course. Changing the lock
on the results screen updates this preview. Advancing uses the preview
without drawing again. Use
[Web Crypto random values](https://www.w3.org/TR/webcrypto/#Crypto-method-getRandomValues)
over the full existing 0–393215 range independently of room and clock.
Exclude the last twelve selections in the active session, including the
previous round across match boundaries. Bound retries even with stuck entropy.
An unlocked typed seed applies to a fresh launch or explicit Demo restart.
It cannot override random rotation. A route selection applies only at launch. Locked
Automatic captures the first draw. A locked value, including zero, repeats
until changed or unlocked. Changes apply to future maps. An explicit saved
course replay uses its own seed and generation, independent of preferences.
Do not silently reapply a launch link on rematch.

Save valid numeric input even before blur. An invalid edit cannot commit
a partial number. An idle lobby must observe newer preferences. In Demo,
open **Seed**, enter a value and press **Restart demo** to start round one
immediately with fresh results. Clearing the field requests a new
draw. Restart supersedes the opening replay. Hold automatic handoff while
the inspector is open. The six-player lobby never exposes the Demo restart
to a player in an ongoing shared race.

Send the resolved integer with begin and ordered advances. Validate before
changing worlds. Followers, spectators, recovered seats, previews,
Ready, play, results and export reuse the agreed course. No local rerolls.
Validate historical placements against their original generation for replay.
A failed import must leave its source intact. Leave shared sandbox behavior alone.

## 2. Generate the complete map

Use the seed for the full [landscape](landscape.md), visible layers and [course objectives](../../src/games/edition/cpuCourses.ts). Every seat must agree on the hill, lake, cliff, scenery, left start, right finish and bell or parcel tasks. A fresh round must never fall back to a hand-authored obstacle layout. Compare the visible opening, normalized profile, obstacle order and destination across seeds. Check actual contacts, multiple legal solutions and at least one possible finisher. Verify all six clients on the [published revision](verification.md#round-maps) through results, seed change and rematch.

## Historical generation 10 requirements

The rest of this document records the Millwater implementation and its tests. Its maker workflow, traversal and scoring apply only to that historical record.

Generation 10 uses the environment rules and full seed. Keep generations
6–9 reproducible for old links. Reuse the existing
[tiled constraint solver](https://github.com/mxgmn/WaveFunctionCollapse)
and independent seeded choices for each subsystem. The same inputs must
rebuild the same map regardless of room, maker, viewport, draw order, other
maps, frame time or device. Animation can advance without changing layout.
Human edits remain authored data and travel with the course.

* Generate the common spawn, near and far banks, channel span, waterline
  and bed. Keep 175 or more units of approach and the far shore within
  530 of the start, with a 264–342 unit channel. Cut two to four submerged
  treads into each shore. Preserve bank recovery through a step or bounce
  until the racer jumps or leaves the bank. A half-second input delay on
  71118 caught a bounce that shorter tests missed. Keep the water
  deep enough below the deck for a surfing racer to recover. Keep a continuous
  floor. Reserve dry landing space. Shuffle a 610–790 unit creek and two to
  four timber or rock obstacles. Budget their gaps and widths against the
  distance to the generated mill before placing them.
* Vary the field, foundations, tree and rock details, mill placement, tier
  dimensions, supported balcony paths, summit steps and flag. Keep the
  8 × 8 lattice, 375 pitch, flight valley, load paths, 710 road, 144 ladder
  step, quay datum, physical material rules and four named layers.
  Open an entire column beside the starting grip. Allow the arch and
  road to move, including ground without a trestle in the river. Choose
  four to seven storeys and a mill location with room for every bearing.
  Use each actual roof and pier position in play and diagnostics. A racer
  finding chalk on a balcony can continue to a supported pier.
  Both upper paths must
  work after the unaided gap without free movement or a mandatory word.
* Generate CPU maker objectives and placements from the seeded environment
  using normal word and placement rules. Bind physics, water effects,
  placement, grips, advice, CPU navigation, overview and artwork to the
  generated contacts. Seed foreground details and distant scenery. Include
  the course in visual cache identity and bound cache retention.
* Test layer variation separately, including local dimensions after removing
  translation. Reject a new number attached to stable geometry, a sequence
  indexed by maker, or a stale rendering after returning to a previous map.

## Ownership and acceptance

Seed authority owns mapSeed, raceRoom, packet handling in party and the
diagnostic sampler. Art owns millwater, world art and placement drawing.
The integrator owns terrain, collapse, river physics, CPU courses, consumers,
shared interfaces, online verification, guidance and deployment. Review
independently before and after implementation. Check forced repeat draws,
manual and locked zero, unlock, rematch, old imports, identical replay,
per-layer diversity, every supported seed for physical invariants, actual
six-seat routes and prior Photo 1 failures. On the published SHA compare
all six clients' actual terrain receipts to regenerated geometry from build
through export, all maker turns, scoring and rematch. Keep diagnostic
fixtures separate from automatic play.

## Adversarial review and resolutions

Independent reviews challenged the selection boundary, map coverage, drawing
and six-client proof before implementation, then tried to break the integrated
game. These cases changed the implementation and its checks.

* **Could six distinct numbers pass with the old algorithm?** Yes. The new
  browser proof rejected six consecutive numbers on the old published game.
  Check the actual entropy source separately with a rejected high word,
  forced repeats and zero. The selection order is explicit replay, stored
  value, voted route, fresh draw. Replays leave pending preferences intact.
  A fresh automatic draw skips the last twelve selections in this tab.
  The window survives a reload when session storage is available. Locks
  persist across visits where local storage is available. Both have a
  memory fallback. Recent protection applies only to automatic draws.
* **Can a guest substitute another map?** Five different local locks must
  lose to the authority. Require a concrete valid selection for begin
  and next. Ignore stale turns. A late observer and seats reconnecting
  during build and results reproduced the host field in a seven-browser
  diagnostic. Only the public six-client run counts for release proof.
* **Can a new seed leave most of the map unchanged?** Compare dimensions,
  feature positions relative to their parents and actual canvas pixels.
  Hold the old maker index constant. Hold geometry and camera fixed when
  testing texture variation. Revisit the first field after other seeds
  evict it. Test actual water edges against pixels in both channels.
* **Could a new number still produce the old screenshot?** Compare the
  occupied columns and support kinds in the starting view, ignoring material
  colors, small position changes and individual dimensions. Require
  at least 36 opening patterns across 1,024 seeds, no pattern over 25%, at
  least 12 obstacle orders, four tower heights and three finish zones.
  Reject the old first three foundations outright. Measure the amount of
  opaque foreground in front of the harbor. Exercise actual phone-sized
  Demo restarts through 1, 2, 8 and 1, comparing the generated field
  with the terrain inspector each time.
* **Will an arbitrary maker fit an arbitrary map?** The old second maker's
  parcel landed inside the log on seed zero. Twelve of 216 seed and seat
  combinations failed admission. Give generated makers the actual field,
  keep the first landing clear and test the saved hash with real physics.
  A Demo replay also replaced a saved bell with a generated parcel. Check
  the switch objective itself after migration.
* **Can the new field be traversed?** A capsule resting just past a stone
  lip could reverse before regaining support. Require a step onto the stone
  before steering back. Retain the original edge and overhang cases alongside
  current ones. Derive the house and wheel collision volumes from the same
  generated dimensions as the drawing. Verify a real line hit. On a shorter
  crossing, dismount the zip line and reach the dry landing before checking
  anchored builds. On seed 236267 a fixed brick could be rejected when
  other racers stopped on the same patch. Stop walkers at the bank
  and place the smaller fixed brick on foot before equipping the bike.
  The live match on seed 41274 showed that wings can
  clear a short channel without a bank prompt. Check actual progress
  beyond the far edge or jump at the prompt. Retain P6’s separate
  forced water recovery, grip, flight and summit checks. On the shortest
  mill, seed 242035, P6 used the shared rope, personal balloon and chalk,
  then made seven jumps in the last bay. Requiring eight jumps wrongly
  rejected that finish. Check each racer against the generated height and
  their own observed climbs.

For future changes follow [the automated checks](verification.md#round-maps).
A structural sweep covers geometry. Only the played cases measure actual
traversal. Neither establishes subjective variety or enjoyment.
