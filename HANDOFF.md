# GTFM_Party • Release handoff

[Play](https://mcbradd.github.io/GTFM_Party/) · [Issue 3](https://github.com/mcbradd/GTFM_Party/issues/3) · [Schedule and test criteria](docs/studio/schedule.md) · [Shared examples](docs/studio/contracts.md)

## Issue 3 • H02/H07 • Browser without room connections

A player in the same group can be sent to a browser without peer data channels. The valid invitation then looks broken. I own feat/room-availability, the Race, Quick and Estuary entrances, shared room support and their browser checks. Use Windows Node 24, ports 5205 and 4205. Prove the failure against b08110af. Explain the browser limitation before connecting. Keep invitation codes available for another browser. Preserve Solo, Demo and Quick against CPU players. Check real six-browser entry when the capability exists. Revert the availability check, views and paired tests together.

## Issue 3 • H02/H06 • Enter the playable district

The six-player district cannot be found from the game. I own feat/board-entry, the home and Quick entry views, room choice, Estuary admission and their browser checks. On Windows Node 24, ports 5203 and 4203. Expose the two-course trial and its limits. Route one validated code to the explicitly chosen room, preserve corrections and reject mismatched rules. Keep existing invitations and Sandbox leading zeros. Never create a seat on a mode change. Prove the current gap on 0eea7ae1 and check six public guests including the host across both sites. Revert the entry links, routing and browser checks together.

Follow-up on 76396960. The shared fullscreen listener can move an open room behind the canvas in WebKit. Run check-studio-join with and without WEBKIT=1 and check-studio-board-entry. Rejected keyboard and touch attempts must leave the menu clickable. Keep the explicit fullscreen control and allow automatic fullscreen after a successful launch.

## Issue 3 • G39 • Play across the Estuary

I own feat/estuary-crossing, the room, Orders and field adapter in src/games/edition/atlas, Estuary controls in src/ui, the district tests and six-browser journey. Windows Node 24, ports 5202 and 4202. A shared trip currently ends before all six can race. Keep ordinary route review. Offer the two screened crossings to a full room. Confirm the same opening, let the maker reposition a remaining supply, race six independent inputs and carry the accepted result, positions, exhausted stock and fares into fresh Orders. Keep all unbuilt destinations at the trip review.

Run the new checks first on 8e465204. Verify actual crossings, duplicate or stale commands, unauthorized edits, an intervening landing for every new jump, matched results before returning and a guest changing the vote. Verify the published rooms on the same revision. Revert the trial integration and its checks together. The larger board, multiple prints and additional plates stay unadvertised until playable.

## Issue 3 • G38e–f • Two returns to Moth Hollow

I own feat/fen-return, the frog pad and wayflower encounters, shared Fen controls, opening receipts, ownership and Orders under src/games/edition/atlas, tests/unit/studio/fen* and scripts/studio/fenScreen.mjs. Windows Node 24, ports 5201 and 4201. After Pin Ferry and Moth Hollow, neither possible second Fen encounter can start. All six riders need a moving route, a safe road and a lasting record of the single operator of each lever and supply. A moving pad can carry a racer. A rider can jump again only from a real landing.

Run the six-maker test on f55ffd38 first. Verify both orders of the encounters, active and inactive readings, carried owners, exact replays and invalid starts. Screen twenty seeds per kit and encounter. Independent review in GTFM-fen-review. Leave public Estuary at Arrival until six online clients can make the return. Revert the machines, receipts and tests together.

## Issue 3 • G38d • Lantern Fen bark panel

I own feat/fen-panel, the Moth Hollow A crossing, shared movement and stock admission in src/games/edition/atlas, gate direction in maker/clearance.ts, panel tests and scripts/studio/panelScreen.mjs. Windows Node 24, ports 5199 and 4199. A return to Pin Ferry through Moth Hollow requires a playable intervening field. All six can ride the same panel. A fresh pull by a grounded seat spends its class once for the board. Measure the actual swarm at the finish. Keep a Post Road available even with no supply.

Reproduce on 0e37bf6f with the three-turn Orders test. Screen twenty starts per kit. Check the counter, opposing phases, removal, replay, six confirmations, return, prior owners and real support underfoot. Independent verification in GTFM-fen-check. Public Estuary stays at Arrival until the integrated board is playable. Revert this field and its supporting admission and tests together.

## Issue 3 • R06 / G17 • Shared Sandbox inventory

I own feat/sandbox-lock in scripts/sandbox-online.mjs, scripts/item-qa/single-use.mjs, the Sandbox request and feedback paths in words.ts, river.ts and party.ts, and the matching play and verification guidance. Windows Node 24, ports 5198 and 4198. The published proof still requires duplicate crates. P1 gets a false space error when P2's item comes second in a list. Use the same class check before placement and for the submitter's private reply. Keep lists atomic, adjectives reusable and every distinct carryable numbered. No departure, seat replacement or alias releases an existing claim.

Reproduce on 51976e1f. Exercise a six-way claim, concurrent distinct builds, long lists, shared pickups, rejoin, host exit and reset in a different session. Preserve six-view replay and compare the world after eighteen unique carryables. Independent checks in a separate checkout. Repeat against the published revision. Revert preview, admission and checks together.

## Issue 3 • G38c • Repair Berth and the spill hoist

I own feat/spill-hoist, the third Pin Ferry mechanism, spent stock and admission in src/games/edition/atlas, tests/unit/studio/spill*.test.ts and scripts/studio/spillScreen.mjs. Windows Node 24, ports 5197 and 4197. The stopped return wheel currently has no playable successor. Give all six a chance to deny the beavers a repair twig or rescue a sealed spill with one available supply. Use the existing seat order, landing contacts, Post Road and class owners. Measure the leak at the final step. An alternate kit or stop must never restore a spent rack or tool.

Test the missing machine first. Screen twenty starts per kit, retain opposing phases and replay six real controls with and without flow, twig, hoist line and kit. Check movement, scoring, six confirmations, continuation, prior crossings and release. Independent review in GTFM-hoist-check. The public Estuary trial still stops at Arrival until a complete playable return exists. Revert mechanism, admission and verification together.

## Issue 3 • G38a • Millwater return wheel

I own feat/pin-wheel, the shared Pin Ferry movement and admission code in src/games/edition/atlas, wheel*.ts, the focused tests and scripts/studio/wheelScreen.mjs. Windows Node 24, ports 5194 and 4194. Support the first Millwater family in the same Orders flow as the sorting fork. Use both stops, the existing Post Road and the real six-seat controls. Fish draw the sentry. Pull the cleared pin from the quay, drift in and ride the wheel return. Keep the first operator of each supply across families. A jam must affect the return and the final wheel reading without closing the road or awarding points for the mechanism.

Test first against the missing default encounter. Screen twenty starts per kit and both retained phases. Replay the crew, the dropped feed, blocked release and interventions. Check the contested grip, jump limits, a second trip, old sorting fork, export and online release. Independent review in GTFM-wheel-check. The public journey stays at Arrival pending the other families and integrated return. Revert the wheel, binding and tests together.

## Issue 3 • R06 • Holding the loose end

I own feat/loose-end, the pickup checks in src/games/edition/river.ts and scripts/check-attachments.mjs. Windows Node 24, ports 5196 and 4196. Each of six racers can still compete for a free prop. Once a racer spends the first end of a shared line, only that racer may pick the line back up to finish it. No rival can drag the loose end, tie it, or tie the pickup contest. Keep stable cargo numbering and reject stale requests. Use the existing component ledger, attachment tests and contact solver. Exercise all owner seats and both sharing settings. Independent review in GTFM-knot-check. Revert pickup and regression changes together.

## Issue 3 • G38b4–6 • Millwater sorting fork with Leaf and Sail

I own feat/fork-supply, the Atlas fork, Estuary state, field admission and Orders, focused tests in tests/unit/studio, scripts/studio/forkScreen.mjs and the verification notes. Windows Node 24, ports 5188 and 4188. Use the [Millwater supplies](docs/production2/content.md) and the existing M1BG road, stroke, vote and receipts. All six keep their own movement. A fresh command at the socket releases the selected supply once. Resolve simultaneous attempts from the maker around the ring. Keep the winning seat across visits, separately for the hammer, live willow and punt. A dry channel cannot move stock. A player can always take the Post Road. The gauge reads the actual fork even when a different route wins.

Prove wetting and motion by removal and replay. Test the starts in both phases, both stops, an altered receipt, prior use and actual landings. Independent review uses another checkout. Revert this prototype as a unit. Keep the public trip at Arrival until the other encounters and full return are ready.

## Issue 3 • H02 • Reading the rules on a phone

I own feat/home-frame, src/ui/home.css, initial focus in src/ui/home.ts, the two mode descriptions in src/games/edition/raceRoom.ts, README.md, scripts/check-studio-home.mjs and scripts/check-studio-cover.mjs. Check that the full bridge example fits with reduced motion. Windows Node 24, ports 5189 and 4189. Each of the six players must be able to read the one-jump and shared class rules while scrolling, reach both modes before scrolling at default size and find the same Use action as in Race. Keep individual settings, inputs, focus, scoring and contested ownership intact. Check both presentations and enlarged text. Revert the description, style and check together.

## Issue 3 • G38 Millwater Pin Ferry, sorting fork and Gear

I own feat/pin-ferry-fork, src/games/edition/atlas/fork*.ts, the Millwater opening checks in tests/unit/studio and the screening script. The Atlas reviewer has a separate checkout. Windows Node 24, ports 5188 and 4188. G30f supplied the shared ferry controls and G36–37 supplied the C3 selection and return rules. Preserve Quick and generated Race. Roll back the fork files and checks together.

* G38b1. A racer can follow the moving raft after the flood log strikes. Use one physical fork reading for all six. Remove the feed, remove the load and disable the stop release separately. Verify motion, impact, release and renewed activity at 1, 4, 10 and 60 seconds.
* G38b2. A racer can pull the stop with the shared claw hammer. Resolve six simultaneous requests in maker order from actual contact. Keep the class spent across turns. The Post Road remains open to every seat. Exercise real landings, late arrivals and repeated jumps with ordinary controls.
* G38b3. Screen M1BG seeds for both Millwater sites on the Estuary. Record the old plan failing on the alternate phase and a changed plan succeeding. Replay actual contact traces, controller timings, a wrong intervention, exact construction and the final gauge through the Atlas boundary. Keep unqualified openings out of public results. This slice supplies one of the required plate, family and kit combinations.

[Run the sorting fork checks](docs/production2/verification.md#pin-ferry-field-checks). The integrator also owns the Orders binding, hammer ownership on the board and frozen Quick geometry. Independent Atlas review found external scoring before physics, malformed owners at admission and mutable gates and decks. The recheck at fc9cf0b7 verified the guards, both sites and both starts. The intervening Fen visit was a projection. G38 still requires the other encounters and supplies, presentation and live room integration before G39. The public trip ends at Arrival.

## Issue 3 • G36–37 field selection and return

In the Journey checkout, use the published C1 draw and C3 opening format in src/games/edition/contracts, the Estuary settlement and tests/unit/studio/estuaryField.test.ts. The six players must enter the same field with both doors ready. A bad construction can select only its qualified sibling before commitment. A later client may never switch to a different field. Test the final legal Run observation, one-use prior and replacement Workshop jobs, cargo, weather, scores and next opportunities. C3 fixtures test this boundary. They cannot qualify an actual G38 field. Keep the first trip playable without granting score until those fields pass.

## Issue 3 • G36 Estuary journey

On feat/estuary-journey the integrator owns the Journey clock, survey projection, room adapter, board controls and browser and unit checks. All six travelers see one immutable Standard or Express pace before committing, independent paths drawn from the public survey and the same shipment, destination and supply settlement. No trip grants a head start. Check each timed boundary, late frames, reverse travel, Holds, switches, fees, accessibility and private viewing in six public browsers. Use the existing Atlas reviewer in a separate checkout for independent rechecks. Windows Node 24, ports 5187 and 4187. Roll back the isolated Journey changes together. Keep the menu closed to the unfinished field until its qualification and return pass G36–39.

## First trip verification • Issue 3

[Open the trial](https://mcbradd.github.io/GTFM_Party/?estuary). Run `node scripts/estuary-online.mjs` with SITE and RELEASE_SHA set to the published game. Add ALT_SITE and ALT_RELEASE_SHA for a room with three browsers per product. Five rooms cover overlapping paths, paid orders, free timeout, a changed dispatch, touch and controller handoff, three winning supplies and six matching arrival reports. Both paces use the same room clock. The browser checks the actual moving markers, reduced motion, 44 px controls and both short and long phase limits. The control guard requires a fresh action on a displayed quote. Compare the release receipt and the public seals before settlement. Independent reviewer atlasqa owns the isolated authority and input probes. Keep this entry out of the main menu until the destination field and return journey work. Rejoining after a disconnect, Workshop recipients, played weather outcomes and the full board remain outside this trial. G36–37 tests use the C3 example to exercise the field boundary. Qualify real paired starts under G38 before connecting a field to this room.

## Issue 3 • G31–35 and H30 Estuary Orders in a room

On feat/estuary-orders the integrator connects the verified travel and settlement rules to the first Board decision in src/launch.ts, edition/routes, edition/atlas, ui/boardControls, input/gamepad and their browser checks. Six real clients must inspect, revise and seal routes privately, then agree on the winning kit. Fail on a public draft, stale price, inconsistent reveal or a missing result. Keep Quick and Race independent. Use a direct Estuary trial link during development. End at the real arrival without fabricating a race or advertising a complete board. Next connect the field and return after G36–38. Independent public check, Windows Node 24, ports 5186 and 4186. Roll back with the Orders entry.

Atlas QA in its own checkout used Astra High and checked 13,824 route graphs, 284,608 path quotes, 83,106 ballots and 324 synthetic turns. It found a missing traffic forecast and repetitive default trip, followed by five admission and evidence issues. The isolated model passed their rechecks at 49d466ce. This evidence excludes network and display behavior.

## Issue 3 • G32–35 Estuary orders and settlement

On feat/estuary-orders the integrator owns src/games/edition/atlas and tests/unit/studio/estuary*. After G31, all six seats need a private confirmation and an identical result. Check price, automatic arrivals, a lost bid, a winning defense, a repeated request and an expired request against the frozen travel rules. Resolve all 83,106 supply votes against a second tally. Reuse the G02 binding boundary, C3 site names, authority windows and scoring. The Workshop accepts only a verified physical receiver result. Keep the public board mode unavailable until the district actually opens and returns. Independent Atlas review, Windows Node 24, ports 5186 and 4186. Roll back with the isolated Atlas slice.

## Issue 3 • G31 Estuary travel

On feat/estuary-orders the integrator owns src/games/edition/atlas and tests/unit/studio/estuary*. The maker must be able to compare two paths to Rope Hall with different effects on the next ferry. The other five independently choose a route or Hold against the same public state. No choice reveals a rival draft. Use the C3 survey, G24 ledger seats and G30f pilot. Check all free exits, every switch mask, posted prices, alternatives and private forecasts before integrating the order desk. A separate high-effort Atlas review will verify the independent road and cost rules. Windows, Node 24, ports 5186 and 4186. Roll back the Atlas change as one unit. Preserve existing route links, Race, Studio and Quick.

## Issue 3 • Preserve the Pin Ferry counterplay result

G30f on feat/verify-counterplay owns this record and `tests/unit/studio/ferryCounterplay.test.ts`. Run `node --test tests/unit/studio/ferryCounterplay.test.ts` to compare six racers on layout 2. P6 makes the course. P2 can challenge for the one spring. The other four take the road. When both jump together P6 gets six points with the spring and five with Go. When P2 jumps earlier those scores reverse. P6 can move the spring and jump earlier for six. Removing that spring but keeping the new takeoff drops P6 to one. Check the user of the spring, the five road crossings and all six finishes.

At 5cc7bb90 the local study rotated the maker across six layouts in 504 full matches. All 18,144 crossings finished. Layouts 1, 2 and 4 showed the reversal. The first four public trials tied on maker points. In four further six-browser trials, P2 reacted to the visible print. When P2 stayed below the print and jumped on the empty road, printing improved P1’s score from five to six. When P2 challenged only for a visible print, printing reduced it from six to five. Each public condition ran once. Timing can vary. Other standings, layouts and strategies still need qualification.

## Issue 3 • Keep spent classes across Race courses

R06 on feat/race-inventory. The six-device proof used to rebuild the same kit every round. Keep the first accepted owner of each class through all six rounds and reset on rematch. The host settles contested drafts in order. Each seat keeps its own kit, controls, advice and obstacle credit. Replay must rebuild the same claims. Verify six routes per round and reject alternate spellings and cross-seat retries. Own the edition inventory, movement profiles, route suggestions, home copy and online proof. The separate history audit supplied the Photo 1 and tick-boundary findings already integrated on main.

## Issue 3 • Keep the first two choices visible

H02 on release/studio-unification. The 320×568 home screen scrolled to Host on open, hiding the title and Make & Race. The one-use wording also dropped the takeoff instruction and personal creation requirement. Restore both without hiding the item rule, preserve the room controls and verify the actual loaded bundle and phone keyboard. Own raceRoom.ts, home.css and the home checks.

## Issue 3 • Preserve spectator inspection

G25 and G27e on release/studio-unification. The previous page check used two simultaneous springs to pin a rival’s print. Preserve its purpose with one rival print and a public record of who used it. Only the six-seat run, observer and related tests own this change. A spent tool has no collision, stamp or activation. Inspecting or pinning it must keep the same result, including after a late switch to Watch.

## Issue 3 • Six maker turns after the first use

G30 pilot on release/studio-unification. One spring made five maker turns empty, blocking six real choices and counterplay. Own maker opening, run, proof, rotation, orders, paint, quick UI, public match and regression checks. Reuse the sealed six-seat tick, travel sweep, aim clearance and owner-only lift. One live print at a time, one activation per turn. A consumed class stays unavailable to everyone through the recap. No reserved class changes on inspection or undo. Resolve simultaneous landings once in maker order and preserve an uninterrupted Post Road. Test each physical effect, every spent alias, all six finishers and the rematch on the public build. This pilot is not the full board or jury milestone.

The independent tools_review pass at 92b7e6f7 used Astra High for six-seat simulation and replica checks. Across 12 CPU matches it observed 72 distinct activations within their respective matches, 432 finishes and 114 refusals of spent aliases. A steering issue when a gamepad wheel stayed open and a preview that aimed at the suggested spot instead of the placement now have regression checks. The six-browser scenario alternates maker and rival pickups, checks every turn against the road, compares all scoreboards and reopens a full inventory on rematch. This covers the single-use rule. See G30f above for the first measured reversal.

## Issue 3 • Match-wide item use

The new one-use rule supersedes reusable shortcuts and repeat activations. Integration on release/studio-unification owns the item-use ledger, Classic stamps, Quick rotation and Race/Sandbox/Crossing simulation, UI and related checks. All six seats share an authoritative class lock. Preview and rejected actions are free. Resolve simultaneous use once, preserve passive geometry and one connection per endpoint. Reset only for a new match. Keep first valid finish ticks, individual controls and road access.

The timed Race has six independent results with no cumulative score. All six courses share one class inventory. A host change or a new map keeps every class claimed by an accepted build unavailable to everyone. Reserve enough gear for future courses. Quick and Classic also keep the ledger through all six scored turns. Required course objectives remain available to each racer. A new match restores gear.

Review assignments and evidence — g29j_review checked Classic effects and simultaneous Quick inputs. countercheck checked nested aliases, restored components and the direct Quick runner. The separate read-only audit found the Photo 1 version pin and a rounded deadline comparison. The live Demo adapter now carries held flight across consecutive physics samples. Tests cover all six Photo 1 seeds and all 7,200 first-finish ticks through 60 seconds.

## Issue 3 • G30e Quick CPU launch

Integration on release/studio-unification owns maker/cpu.ts and makerCpu.test.ts. On the seventh layout the visible suggested launch overlaps the early recovery range. Keep forward movement on this ordinary spring for all five jumping styles. Rotate the road runner and all other styles through six seats, count actual boosts and single jumps, and preserve paid counters, alternate recovery springs and the existing scoring and input rules.

## Issue 3 • G30d Quick crossing order

Integration on release/studio-unification owns maker/opening.ts, editor.ts, proof.ts, rotation.ts, cpu.ts, orders.ts, rotation.test.ts and README.md. Test three more starts with a beam before the lower shelf, after it and above the fender. Matches 5, 7 and 9 in a twelve-match cycle preserve all earlier starts and even matches. Use one shared plan for all six views, placement, preview and movement. Keep one control on the road, compare successful and denied approaches with the same launch timing, retain the blocked late spring and verify credit from crossing ticks. No change to jump physics, controls or score rules.

## Issue 3 • G30c Fourth Quick match

Integration on release/studio-unification owns maker/opening.ts, rotation.test.ts and README.md. The spring at 47 won every maker turn in the second layout. Every fourth match moves the upper platform into the middle of the crossing. Compare the real takeoffs at 44.5 and 47, keep the suggested and road routes and preserve the edge-jump denial. Use match number for every client, with one layout throughout the six turns. No changes to individual controls, public stamp ownership, admission, ties or scoring. The other three matches keep their existing layouts.

## Issue 3 • G30b repeated late spring

Integration on release/studio-unification owns maker/opening.ts, rotation.test.ts and README.md. The fixed late print at 52.5 won 30 of 36 rematch simulations on 7577b8b4. Place the lower shelf over its approach so the road stays open but that spring cannot carry a last-edge jump over the fender. Verify all six on the same contested field, preserve independent scores and require earlier successful shared takeoffs. Keep the first match, proof, admission, jump and scoring rules unchanged.

## Issue 3 • G30a Quick rematch routes

Integration in release/studio-unification owns maker/opening.ts, rotation.ts, proof.ts, run.ts, paint.ts, ui/actions/quickPage.ts and rotation.test.ts. Even Quick matches place a high platform before the open takeoff and a lower one over the recovery route. Keep one shared layout across all six turns, replay and reconnect. All six retain the clear road and independent inputs. Use the same geometry for drawing, placement, proof and travel. Preserve prior odd matches, admission order, personal replies and first crossing scores. Check conflicting placements, observed contact, all six finishes and the public rematch.

## Issue 3 • G29k recognize a winning early spring

Integration on release/studio-unification owns maker/cpu.ts, maker/orders.ts and tests/unit/studio/orders.test.ts. On c45b3829 an earlier coast at 47 and release below 30.25 beat all rivals across both sampled profiles in seat one. A rival may contest a previously successful takeoff with one ordinary public print on later turns. Observe actual spring contact and settled first place. Preserve the opening, private inputs, admission, existing stamps, independent use and scoring. Start fresh on rematch.

## Issue 3 • G29j share the early takeoff

Integration on release/studio-unification owns src/games/edition/maker/cpu.ts and tests/unit/studio/orders.test.ts. On 0eef577c a fixed jump and Run purchases at 448 and 493 won all twelve matches when coasting reset each turn across the six seats on profiles 0 and 2. Let rivals contest a new takeoff with a paid stamp or follow the public route with ordinary jump and coast inputs. Treat the first view after a driver change as existing terrain. Preserve the maker's placed route, the retreat, stamp ownership, simultaneous claims and independent six-seat scoring.

## Issue 3 • G29i contest a repeated last-tick spring

Integration on release/studio-unification owns cpu.ts and orders.ts in src/games/edition/maker and their makerCpu and orders tests. On a46ea027 the sixth racer wins five of six Quick profiles with the same jump and tick 538 spring. After a winning offshore purchase, let rival printers spend an available stamp if the alternate route is still missing. Keep the maker opening, real support, shared access, simultaneous admission and individual scoring.

## Issue 3 • H02b choose a six-player race before joining

Integration on release/studio-unification owns src/games/edition/raceRoom.ts, src/ui/home.css, scripts/check-studio-gamepad.mjs and scripts/check-studio-home.mjs. On 91099b20 Make & Race follows the unrelated Join field, with no time, CPU or scoring information. Present both playable races before the generic room field. Identify where to enter each six-letter code. Preserve visible one-action Solo, touch, keyboard and invite routing. Each device chooses independently. No changes to shared controls, timing, claims or scoring.

## Issue 3 • G29h preserve the maker opening

Integration on release/studio-unification owns src/games/edition/maker/cpu.ts. On 39d16676 the existing orders.test.ts G29a six CPU test recorded paid seats 3, 0, 3, 2 instead of 3, 2. Reserve the alternate route purchase for a rival. Preserve public use by all, existing jump input, ordinary stamp charges and the two-contact comeback.

## Issue 3 • G29g race for an offshore route

Integration on release/studio-unification owns src/games/edition/maker/cpu.ts and tests/unit/studio/makerCpu.test.ts. On adee7270 the same last legal stamp and jump placed first outright or tied through 36 races including all maker and player seats. Build a rival route before the last warning deadline using ordinary stamps and actual support. Retain contested access, independent inputs, tied ticks, refusals and legitimate late wins.

## Issue 3 • G29f late offshore spring

Integration on release/studio-unification owns src/games/edition/maker/cpu.ts and tests/unit/studio/makerCpu.test.ts. At c9deb7d6 a spring at 52.5, 25.5 on tick 517 placed first in all six maker rotations. Let a road rival respond to a reachable second landing beyond a covered first pad using public geometry and its own stamp. Preserve independent controls, admission, placement order, personal score and legitimate wins.

## Issue 3 • J14 mounted jump at a bridge edge

Integration on release/studio-unification owns src/games/edition/river.ts and scripts/check-studio-single-jump.mjs. On 9829c641 a legal small fixed plank 72 px above the road pulled a skateboard up to 72.54 px during a 55.23 px jump. No vehicle can use an airborne road assist to rise higher. Preserve real landings and grounded access to a low deck. Check each driver seat with the other five present, simultaneous jump and edge approach, held and repeated presses. Keep admission, score, personal controls, camera and vehicle ownership unchanged.

## Issue 3 • G29e displaced shortcuts

Integration on release/studio-unification owns src/games/edition/maker/cpu.ts and tests/unit/studio/makerCpu.test.ts. On 9604245b a spring three arrow taps from the default aim let every maker beat all five rivals without a response. Use only the public spring and the upper deck to judge the approach. Preserve individual controls, shared contacts, admission, stamp ownership, finish ticks and score. Check paid counters, real landings, unreachable placements and mirrored submission order.

## Issue 3 • G29d early jump denying every Run print

Integration on release/studio-unification owns src/games/edition/maker/cpu.ts and tests/unit/studio/makerCpu.test.ts. At d4160ebf a maker jumping at 44 or 44.5 instead of 46.45 can deny every shortcut and force six equal finishes on every turn. Keep the protective refusals. A rival whose own approach print failed may take a fresh run-up once after the pack passes. Test both marks in all six rotations with reversed request orders, actual paid launches, finish ticks and unchanged maker costs. No private draft access or changes to controls, camera, physics, accounting or admission.

## Issue 3 • J13 fast landings on one-way planks

Integration on release/studio-unification owns src/games/edition/river.ts, tests/unit/river.test.ts and scripts/check-studio-single-jump.mjs. At 70d8222d the unchanged bridge replay sometimes lost contact after a fast descent. Check the actual first crossing at 120 Hz. Keep the decision per racer on shared objects. Require approach from above, allow explicit drop and passage from below, preserve the existing foot test and never add a vertical step or another launch. Verify the same bridge controls and all six seats on the release path.

## Issue 3 • G29c repeating a fixed jump

On e7502476 a maker taking Go and jumping at the same spot tied for first in all six rotations. Another racer always supplied the spring. Integration on release/studio-unification owns src/games/edition/maker/cpu.ts and tests/unit/studio/makerCpu.test.ts. Replay the same six-seat input against rotating rivals. A rival may challenge a new public print once on approach with its own available stamp. Preserve an opening for a later print, shared access, a walkable road, independent controls and the existing score and contact rules. Verify both outcomes with real finishes and reverse request order.

## Issue 3 • R06 release check after PR 43

Integration on release/studio-unification owns tests/unit/edition/A1/release.ts.
The full suite rejects the six-player build because A1 still expects Impeccable 4.13.16 after PR 43 installed 4.13.20.
Update the exact pin and replay the positive and negative detector checks. No change to simulation, controls, scoring or network messages.

## Issue 3 • G29b six different maker turns

At dbc82f80 the maker index counted twice in the CPU style draw. Seed 0 repeated the same retreat win six times. Integration owns maker/orders.ts, maker/cpu.ts and the two CPU and order tests. Use a balanced six-by-six rotation so every seat, turn and maker sequence gets each style once. Shift on rematch. One opportunist can choose Go on an untouched opening and print in Run. Check public commands and physical finishes in a complete match, and guard takeover, stamp limits and scoring.

## Issue 3 • G29a contest a prepared launch

On b1370230 the prepared spring and a Run print both finished at tick 1027 for six points against five road runners in every rotation. A rival counter at 48 m reduced both to one point. Integration owns maker/cpu.ts, maker/orders.ts and makerCpu.test.ts. Let the road policy contest an exposed prepared pad when a rival is approaching. Use only public motion and the racer's own allowance. Keep the late print as a response and preserve ordinary claims, six independent controls, the lower route and single jumps. Test six rotations, reversed requests, no rival, no budget and removal. This is one Pin Ferry matchup within G29.

G29a follow-up includes tests/unit/studio/orders.test.ts. Six CPU-controlled racers must retain a legal response to the counter. Reuse the verified G28e two-spring retreat on one rotating policy. Prove a real raised landing and a faster finish, no extra stamp on rejection, private replies and all six finishers through the actual order queue.

## Issue 3 • G28g simultaneous route feedback

At 8d3d7fd0 the host finished 4, 7, 2, 2 and 7 ticks before the fastest other road racer on public turns 2–6. Local pilot leads were 0, 2, 3, 2 and 1. Integration owns quickHost.ts and quickGuest.test.ts. Preserve clocks, private claims, result votes and watcher catch-up. End the deliberate wait for extra Run frames for active racers. No compensation or score changes. Check the no-latency case separately from public browser scheduling.

## Issue 3 • H32a route briefing and revision audit

Integration owns raceRoom.ts, check-studio-home.mjs, README and verification notes. Preserve the menu entry from 05a2c100, dedicated score briefing from 6323885a and room history from 9b3583de. Done when the menu explains how all six take either route and why the maker rotates. Reject missing jump or turn cue. Check the public bundle at four sizes and play six rounds. Keep Race timing separate.

## Issue 3 • J11–12 real wall

Integration owns the J10 release paths, scripts/studio/wallSample.ts, tests/unit/studio/wallSample.test.ts and scripts/maker-online.mjs on the same branch. A recurring jump exploit needs a permanent check on live course geometry. Require the six-seat wall test before deployment. Use CHECK_WALL=1 in a separate unedited room after deployment. Compare ordinary walking, holding and repeated presses on the same wall without a spring. Preserve regular match and disputed-print checks.

## Issue 3 • Pin Ferry shortcut and single-jump regression

On 498854a8 straight Right ties the stock spring at tick 1027. A forced turn in the road policy hid this bypass. On the live approach racer labels also hide the opponent’s upper spring. The six riders must see the same physical choice, reach a nonexclusive exit and retain independent scores. No new words, movement privileges or changes to claim order.

* Integration release/studio-unification owns opening.ts, ferryWall.test.ts and scripts/maker-online.mjs. Use existing deck boxes, a 1 × 5 m post centred at (56.5,18.5), id 7. G28d,f.
* Strategy feat/studio-sound 5192/4192 owns scripts/studio/ferryTrial.ts and ferryTrial.test.ts. G28e.
* Presentation feat/studio-atlas 5191/4191 owns maker/paint.ts, related focused render tests and check-studio-maker-paint.mjs. H31d,e.
* Integration also owns G28f guest replay test and style parity receipts. Require guest-view steering with five points and matching replay, reject a delay or missing turn in either presentation.
* Independent QA feat/studio-gates 5184/4184 owns diagnosis of impacted Quick checks. Read only.

Pin separate failing checks first, revert the integrated changes together on regression. Validate both presentations at release.

## Issue 3 • J10 release coverage

After J09 at 498898c5 the Race movement gate runs on every publish while Quick depends on the full suite. Integration on release/studio-unification owns .github/workflows/pages.yml, scripts/studio/checksManifest.ts, tests/unit/edition/A1/release.ts and verification notes. Require the exact additional test command before build and preserve every existing step and permission. Verify both live sites after acceptance.

## Issue 3 • P05g browser coverage

At a2561cfc the desktop and phone suite has six failures out of 32. P05f adds test coverage without changing production. Use the P05e checkout ports and the new P05g stories. Each owner keeps separate output under test-results, tests on both layouts and commits locally for integration verification.

* feat/studio-gates owns tests/browser/river.spec.ts. Test the original single-player bridge via ?solo, including the real crossing and no wall ascent. No handoff work.
* feat/studio-atlas owns tests/browser/title.spec.ts and the specific cause of mobile title overflow only. Verify actual visible bounds. No global clipping fix.
* Integration owns tests/browser/circuit.spec.ts and playwright.config.ts. Keep all 32 cases and run the unmodified npm test command with isolated browser output.

## Issue 3 • P05f unit coverage

At a2561cfc the integrated command reached 1,276 unit results with nine failures across three groups. Keep the no-grace rule and player scoring intact. Use an independent commit per fix, the release backlog criteria and the same three development ports as P05e. Integration owns full suite verification and live release.

* feat/studio-atlas owns scripts/edition/cases/A2/manifest.json, tests/unit/edition/A2/oracle.ts and a separate A2 digest migration test. Maintain the exact old pack and protect against unapproved changes.
* feat/studio-sound owns tests/unit/match.test.ts. Exercise all 768 turn cases using real movement and independent expected scores.
* feat/studio-gates owns tests/unit/river.test.ts. Use the existing Vite harness or local equivalent without changing runtime resolution or movement.

## Issue 3 • Source checks P05c and P05e

At 498898c5 the development check still stops before running the six-player suite. Freeze separate tickets per module using the names, effects and styles criteria in the release backlog. Preserve module evaluation order and generated bundles or prove equivalent behavior when line or variable names differ. Keep observer masks functional. One local Node 24 checkout per owner, no shared outputs. Integration reviews comparisons, release motion, six clients, both styles and production builds. Roll back by module. No suppression or scope expansion.

* Simulation QA on feat/studio-sound 5192/4192 owns only edition/river.ts and new focused tests for its effects. Include J01 and J07–09 adversarial checks before and after.
* Presentation QA on feat/studio-atlas 5191/4191 owns edition/party.ts, party.css, draw.ts and controller.ts with focused tests. Check the Race photo observer and live UI bindings.
* Word QA on feat/studio-gates 5184/4184 owns edition/words.ts, challenge.ts, courseWordMenu.ts and gtfm_party/art.ts with focused tests. Preserve public describe and all package bindings.
* Integration on release/studio-unification 5181/4181 owns remaining modules, scripts, styles and shared build configuration. Compare parsed results and production assets. No new gameplay in these tickets.

## Issue 3 • J09 mounted steering

Independent QA reproduced a 132 px board climb on a 43° plank with Right alone. Integration at fceec5e8 plus the two observer merges owns src/games/edition/river.ts and scripts/check-studio-single-jump.mjs on release/studio-unification, 5181/4181. Preserve ordinary slopes, explicit flight and separate water travel. Capture failure before changing code. Strategy QA on feat/studio-sound checks further contact patterns and any reduced reproduction. Revert this steering change independently if a route breaks.

## Issue 3 • J08 equipment regression

At e60d51c5 two interaction tests still require Jump to climb. The integrator owns scripts/interactions/tools.mjs, scripts/interactions/test.mjs and the release entry for these probes in release/studio-unification, 5181/4181. Compare all six bodies on every tick, include a mutated impulse and keep separate explicit transport coverage. Verify with QA on a clean tree. Roll back the probes separately. No change to the live movement rules.

## Issue 3 • Development gate P05c

At e60d51c5 the all-project Biome check still prevents the normal test command from reaching the six-seat suites. Use the frozen P05c per-module story and the assignment-expression contract in the release backlog. First reproduce the error for each group. Verify the existing observer and archived evidence can be reproduced, preserve raw inputs when significant, verify module evaluation, short circuits, syntax and outputs. Keep effects separate from mechanical formatting and use a failing check before each behavior-bearing change. Use Node 24 and private fixtures. No exclusions, global reformat or content changes. Individual commits are the rollback units. Integrator verifies independent groups.

* QA1, feat/studio-gates, 5184/4184. Own scripts/initial-qa, then scripts/initial-qa2. Each group has an independent comparison with its historical observer.
* QA2, feat/studio-atlas, 5191/4191. Own scripts/level-qa, level-qa2, level-qa3 and scripts/level-analysis-*.mjs as separate batches. Keep the exports used by initial-qa2 unchanged. Coordinate validation of the import boundary with QA1.
* Recognition, feat/studio-sound, 5192/4192. Own scripts/recognition, scripts/interactions/weight.mjs and scripts/item-qa/race-art.mjs separately. Use the existing recognition and interaction tests and compare snapshots.
* Integration, release/studio-unification, 5181/4181. Own scripts/check-*.mjs and Race probes, web checks and remaining independent tools. Guard existing signals and signatures. Full release checks at integration. Independent QA confirms downstream equivalence.

## Issue 3 • Pilot findings and next decisions

At e04c4da8 the six-browser preview charged only P2 and all five denied racers kept their words and stamps. Use `CHECK_PRINT=1` with the published SITE and RELEASE_SHA when running `node scripts/maker-online.mjs` for the dispute alone. Unset CHECK_PRINT for full rotations. Same-tick losses name a seat. A later print against an existing spring can only establish occupancy.

The first removal comparison at 3c25ffbd accidentally skipped Jump after Undo. Keep that observation as a road control. G28c restored the identical takeoff at tick 499. An independent reverse-order replay measured 18 contests and 108 finishes across stock, removal and block.

| Independent Pin Ferry comparison | Maker finish tick | Other five | Maker points | Route |
| --- | ---: | ---: | ---: | --- |
| Maker jumps on the spring | 1027 | 1685 | 6 | Clear the middle deck |
| Undo spring, repeat that jump | 1673 | 1685 | 6 | Land on the middle deck |
| Rival adds overhead spring at tick 485 | 1701 | 1685 | 1 | Land on the middle deck |

The spring changed the route and saved 646 ticks against the paired removal. It earned no extra points. A rival could counter it, but these fixed tactics tied after rotating makers. Keep G28–30 open. `node scripts/studio/ferryTrial.ts` exercises the eight baseline arms, including a separate wait. The strategy plan enumerates controls and assignments. Neither distinct obstacle orders nor a best-response reversal has been demonstrated. Next require a maker response to the overhead spring and compare against an equally capable rival and an unedited start.

K56a assigns empty slots only. No private intentions, negative prompts or cold judgments have been collected. K10a reproduced the pinned [source audit](docs/production2/language.md#offline-audit-performed-for-this-report) with 97,618 noun and 21,575 adjective labels. These are offline source counts. No dictionary is packaged or credited as playable coverage. K56 must finish before new content authoring.

## Issue 3 • From the spring pilot to a contested crossing

At c7abecd6 [Release](https://github.com/mcbradd/GTFM_Party/actions/runs/51298148759), [online Race](https://github.com/mcbradd/GTFM_Party/actions/runs/51298358180) and [Chibinauts 7bb5c1a3](https://github.com/mcbradd/Chibinauts/actions/runs/51298371719) passed. Both public sites held one jump at the cliff and returned to the ground between four takeoffs in 40 taps. In the separate maker pilot the six clients finished all 36 crossings and tied at 16. That scripted result leaves the strategic comparison open.

The next decisions belong to six simultaneous players. One makes a shared shortcut, five prepare responses. All six retain their own commands, clock, three Run prints and independent finish credit. An overlapping print gets one winner under G09. Losing players keep their print and phrase. Never award a shortcut to a particular seat by construction.

| Story | Owner, paths, ports | Check before integration |
| --- | --- | --- |
| K10a | Source QA, feat/studio-gates, scripts/craft/source, tests/unit/studio/wordnet*, 5184/4184 | C01. Verify the 2025 standard XML pin, provenance and exclusion from assets before expanding accepted words. Integrator verifies the audit. |
| K56a | Steward, feat/studio-atlas, scripts/craft/seal, tests/unit/studio/intentGrid*, 5191/4191 | C01. Verify balance on empty allocation slots. Integrator reviews only allocation logic. Keep actual cases private and separate. |
| G28a | Strategy QA, feat/studio-sound, scripts/studio/strategyPlan.ts and tests/unit/studio/strategyPlan.test.ts, 5192/4192 | G27f. Freeze comparison coordinates and refusal controls. Integrator verifies counts and differences from G28b. |
| G28b | Integrator, release/studio-unification, scripts/studio/ferryTrial.ts and tests/unit/studio/ferryTrial.test.ts, 5181/4181 | G27f. Measure real baseline tactics and refusals with replay before changing content. Strategy QA verifies independently. |

Use Node 24, separate checkouts from c7abecd6 and the schedule's story checks. Revert a failing module and its tests together. No player-facing changes or new challenge material in this measurement batch.

## Issue 3 • H31 pilot after G28b

The six equal prints at Run tick 485 in 3c25ffbd spend one stamp. The other five can still ride that spring, changing their crossing from tick 1685 to 1027. The old reply only says “Taken · try another spot”. Preserve the winner already chosen by G09. Show the denied player who claimed the spot and that they kept their stamp. Teach everyone that a rival's spring works for them. Do not reveal anyone else's rejected request or prevent movement.

* H31a, authority, feat/studio-gates, Node 24, 5184/4184. Own src/games/edition/online/quickHost.ts, the PersonalReply type in maker/rotation.ts and tests/unit/studio/quickClaimReply.test.ts. The private reply string is `claimed:P1` through `claimed:P6` when G09 names a winner. Keep the existing fallback reason, wire shape and public replay. Integrator checks against the UI and a six-player room.
* H31b, integrator on release/studio-unification, Node 24, 5181/4181 and the existing isolated control test on 4196. Own ui/actions/quickRun.ts, its control and touch checks and ui/quickWaiting.ts. Verify denial, simultaneous movement, draft, balance, both styles and notice size. Source QA checks the integrated result. Roll back the message change independently of physics and replay.

* H31c and G28c, integrator at 71d8f462, 5181/4181. Extend scripts/maker-online.mjs with an optional additional disputed print through ordinary controls and independent live evidence. Leave the normal six-turn proof intact. Correct the removal control in scripts/studio/ferryTrial.ts and tests/unit/studio/ferryTrial.test.ts after independent replay showed the unedited comparison omitted the stock takeoff. Strategy QA verifies. Roll back diagnostic changes separately from the reducer.

## Steering on steep slopes • Issue 3, J07

On 6323885a the six-seat physics probe found a second source of lift. Alternating directions every fourth tick on a 65° fixed plank gained 170 px without a jump. One jump on a 55° plank with reversals every seventh tick reached 157 px. Steady steering passed. The integrator owns river.ts and check-studio-single-jump.mjs on release/studio-unification, Node 24, 5181/4181. Independent slope QA uses 5198/4198. Preserve contacts, jump speed and the common clock. Revert this slice if bank, ramp, rig or Demo controls regress. Recheck on both public sites.

The test at 44dcb214 caught unwanted lift by tick 36. On b0130352 all six racers stayed within 0.08 px of the floor without jumping and reached 79.23 px with one jump in both directions on the original cases. Independent QA tested 70 six-seat scenes of 720 ticks with steering changes, taps, holds and a refreshed sprint timer. The 13 elevated launches came from reachable deck tops. The maximum rise against steep planks or lips at least 80 px high was 79.81 px. The release test also checks 36 attempts to jump after walking off a deck. All 36 generated finishes and 252 legacy finishes passed locally.

## Single jump • Issue 3, J01–06

The 23 December movement rule replaces the grip mechanic. Jump has one takeoff speed of 455 on dry ground and needs walkable support at the capsule’s feet. A fresh press shortly before landing may queue, but it cannot fire without support. Use operates equipped flight independently. Archived underwater exits keep their bed push-off, with the same landing test.

* Reproduce with `node scripts/check-studio-single-jump.mjs`. This runs inside the mandatory landscape motion check. A dry jump reaches about 79 pixels. Check both directions at 48°, 65°, 80°, 89° and 90°, sustained and pulsed input, reserved fuel, all gear, and the 17.45 px horizontal-only snap on Demo 242 tick 101.
* Exercise six seats through `node scripts/check-landscape-motion.mjs`, `node scripts/check-landscape-races.mjs`, `node scripts/check-attachments.mjs` and `node scripts/check-flight.mjs`. On 642a3bc1 the 32 delayed bank cases and 252 archived routes passed, averaging 31.78 s on foot and 31.68 s for the diagonal pilots. Recheck with the final integrated gate.
* Verify the deployed revision using SITE and RELEASE_SHA with `node scripts/check-studio-demo-flight.mjs` and the online match. Require six visible devices, unpowered landings and each racer's independent credit. Keep the six-turn maker pilot separate from the generated Race match.

## Movement verification • 23 December

The required jump tests and six orders passed in [Release 51290816834](https://github.com/mcbradd/GTFM_Party/actions/runs/51290816834). [Online match 51291076352](https://github.com/mcbradd/GTFM_Party/actions/runs/51291076352) and [extension 51291104083](https://github.com/mcbradd/Chibinauts/actions/runs/51291104083) passed with common upstream bbca17e1. On seed 1 the loaded GTFM_Party and Chibinauts bundles each produced one launch on hold and four ground-separated launches during 40 taps, peaking at 79.15 and 79.12 pixels respectively. All six powered devices and landings were observed on Demo 151343 on each site.

G27f and H26 passed on bbca17e1 and ee0ca4ad. Each publisher hosted the same rotating pilot with alternating styles. All 36 opportunities per room finished, all six scores agreed at 16 each and a fresh rematch opened in both rooms. In generated Race the two separate host-loss trials kept the same settled results within each room. The local identical-input replay matched physics and camera traces across styles for both modes. These are automated cases. They establish neither strategic depth nor release approval.

## Lobby check • Issue 3, H10 and H29

At 2254e9d6, hosted photo check 51294141848 failed in `scripts/check-race-hud.mjs` line 138. The new Quick teaser put scoring copy inside the timed Race lobby. The integrator owns raceRoom.ts. Keep scoring inside the pilot briefing and keep all lobby and in-play assertions. Run the Solo and Demo HUD scenarios, new touch and controller paths and hosted match.

## H29d • Issue 3, controller integration

At aa075656 the integrator owns the Quick Run bindings, their local browser fixture and a pinned Solo controller proof. Keep individual commands private and all six active through Count. Reuse the existing letter wheel on Y and close with left stick click. Require neutral axes and buttons before returning to play. Verify all seats can move with a held jump, land exactly once without a repeat, cancel on disconnect, keep their private draft and submit once. Test both emulated touch layouts separately. Controller emulation cannot establish physical device compatibility.

## Preview correction • Issue 3, H03 after J01

Integrator owns `src/ui/cover.ts` at bbca17e1. Live `check-studio-cover.mjs` timed out waiting for the shared raised bridge crossing after removal of the upward step warp. Require a real supported jump to board the bridge, actual contact through the midpoint and an unaided far landing. Keep the silent start, skip, motion suppression, narrow portrait and landscape checks. Never change the simulation or substitute a timer for measured crossing.

## Next controller checks • Issue 3

On bbca17e1 the public maker proof completed six turns with 36 crossings, six scores of 16, recap and a fresh rematch. Keep the shared clock, per-seat physics and one-press Jump intact. See H29b–d in the [input backlog](docs/studio/stories/shell.md).

* H29b, Controls, feat/studio-atlas 5196/4196 owns actions/quickRun.ts and CSS, an isolated floating stick module and a touch test. No change to the input protocol.
* H29c, Solver, feat/studio-sound 5192/4192 owns input/quickPad.ts and its unit tests only. Integrator coordinates the boundary for H29d after H29b.
* H10, J01, Integrator 5181/4181 owns the pinned live wall probe and menu promotion after both G27f and H26. Preserve old Race host and Solo actions.

## Wave 1 • Integration

Start with the advertised main revision and [public identity](https://mcbradd.github.io/GTFM_Party/build.json). Check for later commits, worktree changes and active assignments before using these notes. Reject a claim if main moved beyond its declared base without reconciliation, its owner has exited, or a second writer owns a listed path. Check the worktree status, current thread handle and remote tip before reassignment. Never infer inactivity from timestamps. Preserve pending changes and record a fresh owner before resuming. Keep one writer per path and serialize on the integrated revision. Use a separate checkout and checkout-local outputs. Handoff by ticket, owned paths, predecessor, command, observed result, unresolved risk and next test.

| Issue 3 ticket | Owner and checkout | State at the opening cut |
| --- | --- | --- |
| J06 | Integrator, release/studio-unification 5181/4181 | 7f7b8506, archived course simulation, attachments and control adapters. Retire legacy wall/ladder launches and airborne fuel from Jump. |
| J06 tests | Controls, feat/studio-atlas 5196/4196 | 7f7b8506, check-flight.mjs only. Preserve shared gear, launch budget, rest, anti-shortcut and 252 historic route checks using deliberate device controls. |
| J02 landscape compatibility | Solver, feat/studio-sound 5192/4192 | At 3b3b6b5d update check-landscape-motion.mjs only, replace retired grip expectations with negative assertions plus equivalent powered routes and explicit control. Keep all six-seat physics checks on the release path. |
| J01,J02 | Integrator, release/studio-unification 5181/4181 | User correction 23 Dec supersedes G13. From 62dbf63b own river, landscapeRoute, raceChoices, raceTools, party controls, motion, generated tests and release guard. |
| J03 | Solver, feat/studio-sound 5192/4192 | From 62dbf63b own matter/travel and focused tests. No lip jump or wall grip even with forged inputs. |
| J04 | QA, feat/studio-explore 5195/4195 | From 62dbf63b own online-match, continuity, result-loss and chibinauts-check scripts for separate powered flight inputs. Coordinate H26 before changing result-loss. |
| J05 | Controls, feat/studio-atlas 5196/4196 | From 62dbf63b own draw.ts and a Demo flight probe. H26 profile work stays on hold for retest. |
| G27d room verification | Solver, feat/studio-sound 5192/4192 | After 344296f4. Own scripts/check-studio-quick-rejoin.mjs only. Authenticated seats, disconnection, recovery, private input, Watch, failure recap. Run after G27e2 and slot allocation. |
| H26 | Controls, feat/studio-atlas 5196/4196 | After H25 H10 and 3c6b5468 own scripts/check-studio-style-parity.mjs and style parity tests. Compare mixed play shape and outcomes independently of tally proof. |
| G27d3a,b,c G27e2 | Integrator, release/studio-unification 5181/4181 | After 9ae69453 and 002ae051. Own Quick host, guest, sample, orders timing and session bindings plus focused tests. |
| G27e1 | Solver, feat/studio-sound 5192/4192 | After G27d1 and H10. Own src/ui/quickWaiting.ts, CSS and stand-alone lobby test. |
| G27f | QA, feat/studio-explore 5195/4195 | After G27e display and G27d4. Prepare independent script first from the interface contract. Run after session binding and approval of the multi-client slot. |
| C01, H01 | Integrator, release/studio-unification, 5181/4181 | Fixtures, entry resolver and six focused tests. Observed locally. QA compared 24,576 score inputs with raceScores. Independent browser QA on a93967db loaded seven routes and checked six lobby actions. Live proof required. |
| C02, Release/P01–02 | Integrator, same checkout | Maintain this file, AGENTS, release index and landing copy. Recheck links and public claims at every cut. |
| R01–02 | Archivist, studio-archivist | Inventory and private Git preservation. Recovery QA must prove an independent restoration before retirement. |
| H12 | Preferences, feat/studio-preferences, 5184/4184 | Store and tests integrated at a93967db. Six focused checks passed. Used by the menu display controls. |
| H14 | Display, feat/studio-display, 5185/4185 | Menu display settings at 98fa65f0. Preview, persist, defaults and cancel. Game audio and full in-game access work remain open. |
| H02 | Integrator, after H01 | Play, Join, Explore, Settings and Dev panel integrated. Check scripts/check-studio-home.mjs against the published cut. The first public revision 4f32ef67 exposed an upright Solo startup error. The regression now types through the portrait keyboard after Go. H03 and H04 follow. |
| H16 | Diagnostics, feat/studio-diagnostics, 5187/4187 | From 4f32ef67 through 6798ed36. Both in-game and lobby diagnostics integrated. Independent consumer checks remain required. |
| H17 | Integrator, 5181/4181 | Port terrain report from 861da3bf to current generation with manual fallback, stale-result tests and Sandbox privacy. Uses H16 at 6798ed36. |
| C03 | Tools, feat/studio-receipts, 5188/4188 | At 0c20d0ce with C01. Own scripts/studio/receipt and unit tests. QA by integrator. No reuse of deployment or match checks. |
| H05 | Integrator, 5181/4181 | From 0c20d0ce with H02. Preserve action links, explain Race rules, mark Demo cameras and guard repeated launches in raceRoom, courseView and party. QA by diagnostics. |
| H17 hosted regression | Integrator, 4518 | Run 51236822616 failed at check-map-seed.mjs line 138. Exercise portrait and landscape in fresh windows with the same saved settings. Keep every geometry, replay and rematch assertion. QA via hosted photo job. |
| H03 | Cover, feat/studio-cover, 5189/4189 | From 4ab205eb and H02. Own src/ui/cover, ui/home.ts, home.css and focused test. Integrator verifies with H05. |
| C04 | Tools, feat/studio-receipts, 5188/4188 | Follow C03 fbd44f4a in the same checkout. Own scripts/studio/impact and tests. Integrator verifies invalidation before reuse. |
| R06 | Integrator, local Git | Retire only six named detached survey and story checkouts after archived manifests, R04 independent verification, R05 ancestry or exact deliverable, owner release and live replacement. Repair orphan tracking alias with exact target guard. Restore from private R02 and R03 on any mismatch. |
| C06 | Tooling QA, detached studio-tooling, 5190/4190 | From 4ab205eb. Compare GTFM_Party PR 39 to Chibinauts PR 1, pinned install and scan before and after, mismatch control. Integrator owns final dependency edits. |
| H06a–b | Integrator, 5181/4181 | From 2571fd1a with H05. Editor, room code and admission protocol in ui/join and raceRoom. Own check-studio-join script. Independent review by diagnostics. H06 remains open through both child stories. |
| H19 | Style, feat/studio-style, 5191/4191 | At 2571fd1a, H12 and H14. Own ui/settings/display, src/chibinauts/product/adapter, art/index and scoped style, focused tests. Integrator wires main.ts and home cover. Verify same six positions, controls and seed, independent QA. |
| H06b Sandbox verification | Integrator, 4181 | Sandbox test timed out on obsolete Race time after the new admission handshake. Check isolation with the active lock and sharing settings, and require an untimed room. Keep peer, grab, replacement and exit assertions. |
| H04a | Navigation, feat/studio-navigation, 5193/4193 | From 49b3a420. Own ui/surfaces, ui/home and check-studio-navigation. Bind to display through DOM. Leave room exits to integrator in H04b. |
| H13 | Audio, feat/studio-sound, 5192/4192 | From 49b3a420. Own ui/settings/sound and display, audio/instruments and check-studio-sound. Integrator wires party if required. |
| C05 | Build QA, feat/studio-gates, 5194/4194 | From 49b3a420, C04. Own scripts/studio/checks and tests. Capture gate commands, selection and fresh approval limits. Integrator verifies dependency graph behavior. |
| H18 | Integrator, 5181/4181 | From 49b3a420 with H05, H16 and H06b. Own mapSeed, raceRoom, party and admission rules, diagnostics and check-studio-admission. Network rules remain fixed for six seats. Preserve local seed controls. Independent review by diagnostics. |
| H04b | Integrator, 5181/4181 | From ea2e062d and H04a 0c67e4e4. Own ui/roomExit, party, raceRoom, check-studio-exit and Sandbox exit assertion. QA through navigation. Keep saved URLs and network clock, confirm before abandoning a seat. |

| H08 | Explore, feat/studio-explore, 5195/4195 | From 80793533 after H04. Own ui/explore, ui/home, home.css, main.ts wiring and check-studio-explore. Verify library access, failure recovery and return to the menu. |
| H22 | Routes, feat/studio-atlas, 5196/4196 | From 80793533 after H19 and H05. Own src/chibinauts/product/routes, product/adapter wiring, scoped routes.css, Studio href in raceRoom, route tests and check-studio-atlas. Three distinct existing presets, both presentations. |
| R05 | Ledger, detached studio-contract-qa | Recheck original inactive clean historical worktrees, independent recovery IDs, dispositions and changed-file guards against ea2e062d. Private evidence only. No removals. |

| H07 | Integrator, 5181/4181 | From 3d88f715 and H04/H06. Own invitation recovery in raceRoom, ui/recovery and check-studio-recovery. Keep retained code, offline tools, explicit Home, bounded failure and host closure separate from seat reclaim. Atlas owns the route selector and Studio link only. |

| H13/H04b regression | Audio QA, feat/studio-sound, 5192/4192 | At 3d88f715 public photo check 51245667207 failed. Fix landscape Demo map clearance and Race map under touch action at 568 and 804 without reducing visibility criteria. Own scoped layout styles outside home.css. Preserve every HUD assertion. |
| R06 | Integrator, local Git | From ea2e062d and completed R04/R05 comparison through 3d88f715. Verify each of 36 superseded and fully merged prototype and terrain review checkouts in the private 041626 register. Keep original refs during removal. Stop on activity, archive or checkout drift. |

| H21 Fieldbook data | Library, feat/studio-explore 5195/4195 | From 44edf319 with H19 and H08. Isolate catalog.ts and frozen generation 7 commissions. Own catalog tests. Preserve trialPhrase, challenge, settlements, importedCourse, verifiesCommission and commissions for pages. |
| G01 | Net, feat/studio-atlas 5196/4196 | From 44edf319 with C01. Own online/admit, guest begin in raceRoom and focused tests. Validate bound roster, route, settings, seed and role before Ready. Reuse H06 and H22. |
| H20 wheel, paint, sound | Extension, feat/studio-sound 5192/4192 | Merge 44edf319 from the previous HUD fix. Own chibinauts/wheel, paint, art/sound and tests. Integrator wires library pages. Separate checks for each historical asset against original authored events. |
| H21 library pages | Integrator, 5181/4181 | From 44edf319 after H19 and H08. Own pages, storage for proofs and notes, adapter, ui/explore, library styles and browser proofs. Keep shared six-player root and per-device preferences. Verify each route before advertising it. |

| G02a | Net, feat/studio-atlas 5196/4196 | From 48eecc02 and G01. Own online/events.ts and tests. Document consumer contract before extending the wire in G02b. |
| H23 | Saves, feat/studio-sound 5192/4192 | From 48eecc02 after H19. Own src/chibinauts/product/transfer, schema and tests. Integrator wires preview in pages.ts. No writes on preview. |
| H02 navigation refinement | Integrator, 5181/4181 | From 48eecc02 after H08, H21. Keep Settings and Dev panel discoverable from first view as Explore grows. Own home.css, ui/home.ts, check-studio-home. Require visible controls before scrolling on a standard desktop and portrait phone, keyboard and touch activation, no clipped form or cover, Back restores focus. |

| H23 preview UI | Integrator, 5181/4181 | From be166e2f and H23 read-only transfer types. Own src/chibinauts/product/pages, preview UI, scripts/check-studio-transfer. Download and preview by deliberate selection. Invalid or cancelled transfer leaves all keys unchanged. Verify on main Pages and retain the original site. |
| G02b | Net, feat/studio-atlas 5196/4196 | After G02a, own raceRoom, party and guest integration proof. Bind the verified envelope to real inputs and a per-wire membership, keep host checks, observations, rejoin, clock and CPU controls. Preserve existing public checks. Independent integrator and live QA before approval. |

| H24a, H24b | Saves, feat/studio-sound 5192/4192 | After H23 2dea35de. Own product/importPlan, importCommit and checks. Separate red commits. Integrator owns startup order, consumer and H24c. |
| H21 proof | Navigation, feat/studio-explore 5195/4195 | Preserve focused real first commission gameplay proof with public identity, controls and reload checks. Own scripts/check-studio-finish, use H21 at 48eecc02, no changes to mechanics. |

| R05 / R06 primary | Integrator, E integration and C primary | From 48eecc02 with recovered R01 tree 1. Integrate its two QA research documents at original paths. Require exact inventoried blob IDs in the replacement before switching primary to published main. Refuse if index, other untracked work, ignored collisions, owner, checkout, branch ancestry or live identity changes. Preserve local caches. |
| H24c | Integrator, 5181/4181 | After H23 preview 4881170e. Own preview, pages, main startup and transfer UI test. Saves additionally owns settings/schema and store re-export for validation before preferences load. |

| R05 / R06 follow-up | Ledger, detached studio-contract-qa | From 48eecc02 with the 36-tree receipts. Review the now-unbound 36 local branches and the next original batches where each proposal, review or fix was merged but has since changed. Identify future replacement and refusal proofs. No destructive actions. |

| G03 | Controls, feat/studio-atlas 5196/4196 | After G02b 3f02d990. Own focused six-client private draft, neutral release and camera checks. Fix only reproduced G03 blockers in party or input. |
| G04 | Recovery, feat/studio-explore 5195/4195 | After G02b 3f02d990. Own online/checkpoint and consumer in raceRoom, bounded history, recovery and observation tests. Coordinate any party changes. |
| R06 / R07 | Integrator and Ledger | At 3f02d990 verify the 36 unbound proposals/reviews, 23 initial-only and five superseded clean checkouts. R07 remains with Ledger. GitHub ruleset 29971893 prohibits every remote branch deletion. Preserve protections and continue local verification and consolidation. |

| G04a–c | Recovery, feat/studio-explore 5195/4195 | After G02. Start with G04a in online/checkpoint. Coordinate G04b and G04c after G03 releases party and associated tests. |
| H24c damaged recovery | Integrator | A damaged pending record must preserve original bytes and keep the six-player menu available in session-only mode. Own startup, local save adapters, preview, menu notice and transfer UI test. Require valid restart rollback and no writes to protected data under recovery failure. |

| H27 keyboard and pointer | Access, feat/studio-atlas 5196/4196 | From ffa7d6e9 after H04. Check keyboard only then switching from pointer in the front door through room entry, Settings, Dev panel, Explore and return. Own ui/input, scripts/check-studio-access.mjs. Integrator wires home. |
| P05a,b | Build QA, feat/studio-sound 5192/4192 | From 8c57d053 after C05,C06. Own tests/unit/edition/A1/release.ts first assertion group, scripts/race-sample and isolated instrumentation tests. Preserve required gates. |
| H25a–c | Integrator, 5181/4181 and 5218/4218 | Starting at 24645edb with G04b in integration. Main owns all runtime and compatibility tests. Separate Chibinauts release checkout from 0dc15b99 for the ownership transition with no source divergence. Verify deployed manifests, jobs and links separately. |
| P05d, P05c | Build QA, feat/studio-sound 5192/4192 | Following 000b36a3. Diagnose existing workflow drift and verify exact Studio jobs in tests/unit/edition/A1. Own formatting of scripts/level-study only after confirming no semantic edits or overlapping owners. |
| H25a rewind | Integrator, 5218/4218 | At a462498a. Untimed Studio cannot reach Rewind without all racers finishing. Own party.ts Studio clock and chibinauts-check. |
| G05a–c | Recovery, feat/studio-explore 5195/4195 | After G04c cbab4658. Start with pure guest policy under online and focused unit tests. Coordinate raceRoom and party before integration with H25b. |
| H25a Watch | Controls, feat/studio-atlas 5196/4196 | From 79ab1713. Own scripts/chibinauts-check.mjs. Adapt held touch, early and late Watch, reconnect, voted route and settled results to automatic starts and first-finisher clock. Preserve every player outcome. Verify in extension build. |
| P05c observer | Build QA, feat/studio-sound 5192/4192 | From 79ab1713 after 77f424d9. Verify historical observer preservation, retain immutable original and tracked runnable observer. Resolve import ordering in level-study independently with consumer and side effect proof. |
| H25b invitation gate | Integrator, 5181/4181 | [Extension run 51259052406](https://github.com/mcbradd/Chibinauts/actions/runs/51259052406) verified eight clients then failed scripts/online-match.mjs line 267. Check shared source in the room, deployed revision in each loaded bundle and report and both manifest IDs. Reopen the course on the other site. |
| H25c route audit | Compatibility QA, feat/studio-explore 5195/4195 | From c4134bbc, public 63447e9e and 9057b8a5. Verify H01,H05,H21–24 against both roots. Own scripts/check-studio-library, atlas, transfer-ui, explore, race, finish, join and navigation where existing assertions hard-code the main presentation. Fix test assumptions only after proving root behavior. |
| H28 inset | Controls, feat/studio-atlas 5196/4196 | From dd5989a5 after H28. Reproduce clipped 320×568 racer inset with expanded roster. Restore all six labels and the course within viewport. Keep unchanged scripts/check-race-hud.mjs and H28 tests green. Own HUD CSS, coordinate any other edits. |
| H25 Fieldbook | Controls, feat/studio-atlas 5196/4196 | From 2b683934. Reproduce the 0/6 extension build assertion at scripts/chibinauts-check.mjs on delayed library load. Check six valid commission links after page readiness and preserve the other checks. No workflow changes. |
| H27 queued close | Integrator 5181/4181 | At b6d395c7. Prevent a late exit prompt from moving focus after a host tabs to Start. Own ui/roomExit.ts and scripts/check-studio-focus.mjs. Delay the browser close notification, tab immediately, stay twice and keep the same room. Verify keyboard and mixed entry for all six on Pages. |
| H29a | Controls, feat/studio-atlas 5196/4196 | At 1dc5f630 after G18d and H15. Own src/ui/actions/quickRun.ts and CSS, fixture scripts/check-studio-quick-controls.mjs and focused tests. Keep touch, pad and network separate follow-ups. |
| G21c | Integrator, release/studio-unification 5181/4181 | After G21b. Own maker/run.ts, physical step adapter, integration fixture and focused tests, clock shared with G22. |
| G27d4 | QA, feat/studio-explore 5195/4195 | After G06 and G24 at 5061c85d, own online/quickResult.ts plus tests. Prepare pure result decision and liveness guard using trusted confirmations before G27d3 consumes them. Live closure needs the host adapter. |
| G27e display | Controls, feat/studio-atlas 5196/4196 | After G18, G24, G25, H29a at 5061c85d. Own src/ui/actions/quickPage.ts, CSS and stand-alone browser fixture. Display all phases and recap for authenticated local seat, pass controls to G27d3 after binding. Public entry remains gated on G27f. |
| G27d1 | Solver, feat/studio-sound 5192/4192 | After G01 G05 at 260d9e57. Own online/quickPeers.ts and dedicated peer admission tests. Use project PeerJS, authenticated seat, Watch, reconnect, version separation. |
| G27d2 | Integrator, release/studio-unification 5181/4181 | From G27a and G27c after wire verification. Own online/quickSync.ts, ordered frame and replay transport, stale refusal and fresh ledger tests. |
| G27c | Controls, feat/studio-atlas 5196/4196 | From f24fd6aa after G08. Own online/quickWire.ts plus tests. Admission and timing bind G18–21 commands with personal replay receipt. |
| G27a,b | Integrator, release/studio-unification 5181/4181 | From 8bd1b693 after G24, own maker/rotation.ts, orders.ts and tests. One maker, six simultaneous controllers, 90 neutral ticks, first crossings, five-second results, next and fresh ledger. |
| G25 | Observer, feat/studio-explore 5195/4195 | After G22 at 3b6212f0. Own maker/observer.ts, CSS and tests. Follow another seat and pin a public idea only after finishing. Supply recap function without writing other storage. |
| G26 | Solver, feat/studio-sound 5192/4192 | After G21c and G05 at 3b6212f0. Own maker/cpu.ts, tests. CPU makes, evaluates proof and adapts, runs as one seat in six, obeys G21 controls and limited observations. |
| G22, G24 | QA, feat/studio-explore 5195/4195 | From 28b93d89 after G23 and G21c post-step contract. Own maker/finish.ts and maker/ledger.ts. Capture once at 0–2399. Five-second result, signed totals, tie and rematch through six turns. Verify against shared travel before public use. |
| G21a,b | Solver, feat/studio-sound 5192/4192 | Following 3798cb54 and fb8e2a4f. Own maker/stampBank.ts, placement.ts, focused tests. Bind validated print requests at fixed ticks with K03, G09 and G10 decisions, one atomic public result. |
| G23, G22 preparation | QA, feat/studio-explore 5195/4195 | From C01, verify original raceScores and independent evidence over all masks and makers. Derive finish capture test cases under tests/unit/studio only before G21c. Implement after field step contract. |
| G11 | Net, feat/studio-explore 5195/4195 | At 532673b8 following G10. Own online/hold.ts and tests. Enforce hold, prefix custody and bounded release while all six retain their ordinary legal options. |
| G18d, G19 engine, G20 | Solver, feat/studio-sound 5192/4192 | At 532673b8 following G18c. Own maker/edit.ts, proof.ts, start.ts and tests. Add Undo and public Proof, restore accepted list for six independent racers and run 90 Count ticks before a neutral opening. Use the published C01 roles. Editor binds after G18d checks. |
| G18d editor | Integrator, release/studio-unification 5181/4181 | Following G18c at 532673b8 own maker/editor.ts and editor.css plus test fixture and real browser controls. H10 presentation and shared Make actions are integrated after K01, K02, G18d drawing and G19 consumer tests. Include K01 in the worker type check. |
| G18d drawing | Motion, feat/studio-atlas 5196/4196 | After G18c. Own maker/paint.ts and focused paint test. Adapt existing six avatars, docks, card and gate art. Render M1 with fallback, six moving bodies, two style options, camera and print aim. Editor controls and runtime integration remain with integrator. |
| K03 | Matter, feat/studio-sound 5192/4192 | After K01 at 48623c86. Own matter/budget.ts and tests. Quantized, staged body and joint checks for six seats. Preserve reaction, body and link reserves before G18d. |
| G10 | Net, feat/studio-explore 5195/4195 | After G09 at 48623c86. Own online/safety.ts and tests. Check a joint continuous plan for each exposed runner before accepting an attack. K02 supplies the real controller in the next integration. |
| P05b G15, H27 | Integrator, release/studio-unification 5181/4181 | At 41cb21f4 after public job 51273029299. Preserve all six fixed map draws in race-sample.mjs and test marker drift. Reproduce simultaneous Escape on roomExit and underlying raceRoom, restore Settings without re-opening or accidentally leaving. |
| K02 | Motion, feat/studio-atlas 5196/4196 | Following K01 sweep and 2e2bb804. Own matter/travel.ts and focused tests. K01 supplies surfaces, sweep and centres, K02 returns velocity, jump, contact, support and displacement of six riders. |
| K01 | Solver, feat/studio-sound 5192/4192 | At 0613e64a from C01. Six simultaneous users require a single replayable 60 Hz solver. Own src/games/edition/matter excluding travel.ts, budget.ts and links.ts, isolated K01 tests and worker test. Publish minimal field API before integration. |
| G17 | QA, feat/studio-explore 5195/4195 | After G07 at 2abcfe62. Own scripts/sandbox-online.mjs and isolated observer tests. Catch diverging identities, pickup, stale holder and ghost after replacement or leave across six clients. Keep normal public controls. |
| H04b, H27, H15b | Integrator, release/studio-unification 5181/4181 | At 90dd0182 repair raceRoom explicit Leave and party.ts reverse prompt. All guests get closure before Home. Unexpected loss still elects. Numeric and disabled device keys must show a working reverse chord. |
| G08, G09 | Net, feat/studio-sound 5192/4192 | At 67bb1b96 after G02. Own online/admission.ts and online/claims.ts and named focused tests. Shared window and batch decisions for Quick. Prove cutoffs and independence before integration. |
| H10 | Lobby, feat/studio-atlas 5196/4196 | At 67bb1b96 after H06,H07. Own src/ui/makerEntry.ts, makerEntry.css and namesake tests. Fixture for six-seat Quick briefing and preview. Keep unpublished until G27,H26. |
| G18 | Integrator, release/studio-unification 5181/4181 | After G08, own maker/edit.ts, editor integration and focused tests for six accepted edits, refusals, path witnesses and passive inspection. Survey maker history against current world first. |
| H15c | Controls, feat/studio-atlas 5196/4196 | From c4c48742 after d801935f and H28. Own touch.ts and related touch CSS plus scripts/check-studio-touch-layout.mjs. Reserve both sides of floating input, scale, blur, handoff, rotation and cancellation. Coordinate party.ts hooks with integrator. |
| H15b | Integrator, release/studio-unification 5181/4181 | At d8c4e371 following fc8233e1 H15a key resolution. Own ui/input/runKeyboard, focused tests, party keyboard and prompts. Test physical key identity, aliases, reset, text and held guards. Integrate only with completed settings. |
| H15a | Controls, feat/studio-atlas 5196/4196 | From a452aa63 after H12,H27. Own settings UI, controls data, persistence and unit/browser diagnostics. No party edits. Interface to H15b/c must preserve existing defaults. |
| G15 succession | Race QA and integrator, studio-sound and studio-unification | At 9543d2b7 with G14 evidence. Reproduce a repeated draw when successor inherits authority after a fresh tab. Race QA owns mapSeed.ts and tests. Integrate in party.ts, check each accepted opening and next including rematch, verify locked zero and previous seed exclusion without consuming local draft. |
| G13 chalk contact | Race QA, feat/studio-sound 5192/4192 | After G12 at 62e27a75. Seed 10 granted a first grip midair. Own river.ts initial chalk condition after a failing replay and owner test. Preserve grounded launches, hold, release and CPU reachability. |
| G13, G14, G15 | Race QA, feat/studio-sound 5192/4192 | At 6f0c2367 following G12. Verify each existing path separately with current primary evidence. Own focused tests under tests/unit/studio. Handoff any proven runtime gap. Use existing aggregate receipts for unchanged dependencies where valid. |
| G06d4 results | Authority, feat/studio-sound 5192/4192 | From a452aa63. Own scripts/check-studio-result-loss.mjs only. Target loss at provisional and just after settled. Test stopped or resumed counts with frozen totals, one advance and second stop. |
| G06d4 continuity | Gameplay, feat/studio-explore 5195/4195 | From a452aa63. Own scripts/check-studio-continuity.mjs only. Verify five independent seats and Watch across a host change, six rounds and rematch. Use the public controls. |
| G06d3 | Integrator 5181/4181 | From 5d910ebd. Commit failing end-to-end checks before adapting raceRoom and party. Wire approved G06d1 and G06d2 with G06d3a and b after each is accepted. Close the host in six-player generated Race. Verify five continue or all stop within budget when ballots are absent. |
| G06d3a | Authority, feat/studio-sound 5192/4192 | At 169e0ce0. Own online/standby.ts and online/succession.ts plus unit tests. Consume bound standby wires and directBallot for expiring takeover. Keep post-election channels gated and bounded. |
| G06d3b | Gameplay, feat/studio-explore 5195/4195 | At 169e0ce0. Own online/continuation.ts and online/lease.ts plus unit tests. Post-election authority and guest stream only. No raceRoom edits. |
| G06d2 journal | Gameplay, feat/studio-explore 5195/4195 | At d8c9cd36 after G06a and G04c. Own online/checkpoint.ts, journal tests. Update term, controller list and vote state only at authorized transfer. |
| G06d2 adapter | Integrator, release/studio-unification 5181/4181 | At d8c9cd36 after G06a and G04c. Own party.ts authority, simulation and command roles, avoiding controls and viewport hunks, adapter tests. Coordinate authority property in raceRoom. |
| G06d1 | Integrator, release/studio-unification 5181/4181 | At f06096ad after G06a and G06c1. Own online/ballot.ts and tests/unit/studio/ballot.test.ts. Consume direct bindings and frozen journal only. Verify majority, one installation and deadline with shuffled deliveries. |
| G06c2 | Authority, feat/studio-sound 5192/4192 | After 10bada7b. Own online/lease, raceRoom authority expiry, scripts/check-studio-partition and focused tests. Require fresh majority on frozen seats, bound to epoch and local clock. On loss fence and signal election once. G06d installs a successor separately. |
| R05–06 | Recovery QA, separate recovery checkout | Refresh verified remaining local tree and branch disposition against public 7951dd10. Check restored bytes and exact ancestry, protected cases and active writers. No removals by QA. |
| G06c1 | Authority, feat/studio-sound 5192/4192 | From 20d7ae3b after G05c,G06a. Own online/standby and protocol tests first. Coordinate raceRoom integration after G06b. |
| H27 touch, H28 | Controls, feat/studio-atlas 5196/4196 | From 665e0e96 after H27 gamepad. Own ui/input touch and viewport checks, menus at small sizes, blur, IME and rotation through the existing portrait game. Coordinate changes affecting shared party and HUD. |
| P05c terrain QA | Build QA, feat/studio-explore 5195/4195 | At 9543d2b7 after P05b. Resolve Biome diagnostics in scripts/terrain-qa only. Verify archive references, imports and equivalent executable semantics on focused fixtures. Split the terrain10-sensitivity callback and prove values. |
| P05c lint | Build QA, feat/studio-explore 5195/4195 | From 665e0e96 after the archive and AST batches. Resolve remaining 14 level-study diagnostics with independent consumer comparisons and no changes to recorded historical bytes. |
| G06b | Integrator, 5181/4181 | From bf2c5fb5 following G04c. Own ui/recap, scripts/check-studio-stop, unit cases and wire only after G05c releases party and raceRoom. Stop at last settled round and preserve a safe replay. |
| G06a | Authority, feat/studio-sound 5192/4192 | From 63447e9e after G04 and G05a. Own pure online/election and focused tests. No wire or workflow changes. |
| H27 gamepad | Controls, feat/studio-atlas 5196/4196 | From 63447e9e after H04, H27 keyboard and pointer. Own menu gamepad adapter in ui/input, bind from menu, dedicated browser checks. No active game input, seats or local setup changes. |
| H25 | Integrator, 5181/4181 | Following H24 and H01, H20–22. Check legacy links, manifests, upstream build and compatibility on both roots. Own launch, product adapter, build and site compatibility checks. Preserve both histories and old links. |
| G12 | Race, feat/studio-atlas 5196/4196 | After G03 1f948815. Validate the four generated objectives, common start, personal credit and contested alternatives with pure runner tests using original CPU course definitions. Own focused tests, coordinate any runtime fixes first. |
| Release/P05 development check | Build QA, feat/studio-sound 5192/4192 | At 1f948815 after C05. Reproduce reported Biome errors and identify the smallest independent repairs, affected gate consumers and test selection. Prove unchanged behavior and pass relevant checks before integration. No suppressed rules or assertion changes. |

**Baseline and rollback** — C01 starts from a4e7183e, H01 and H12 from ea6943c2, C02 from a13cf6ba, H02 and H14 from a93967db. Use the story IDs in the commit history for receipts. Revert only the faulty change and its dependent integration, then release and verify again. Recovery starts from the audit manifest. Preserve every original in place on failure.

**Fixed** — One project and entry, independent controls, separate generated Race and rotating Make & Race rules, original licensed presentation, unattended proof and ten fresh live votes. Plan approval is recorded at [hearing 2](docs/studio/reviews/round-2.md).

**Proposed** — The jury compares a $30 host purchase with five guest passes. The public browser game remains free. No commercial listing or purchase is implied.

**Open** — Remaining navigation and entry paths, library and transfer integration, strategic maker proof, content production, cost per accepted family, performance, archive restore, cleanup, full workflow coverage and the actual purchase verdict. Do not prune from the [survey](docs/studio/audit.md) alone.

## Public checkpoints

* [4f32ef67](https://github.com/mcbradd/GTFM_Party/actions/runs/51234066950) passed the generated race. Upright Solo still needed a separate navigation fix.
* [6798ed36](https://github.com/mcbradd/GTFM_Party/actions/runs/51235595466) passed the hosted match, portrait play and initial diagnostics checks.
* [0c20d0ce](https://github.com/mcbradd/GTFM_Party/actions/runs/51236822616) passed the six-client race. Photo verification hit a fullscreen resize error. Independent review reproduced a stale success message on clipboard refusal.
* [4ab205eb](https://github.com/mcbradd/GTFM_Party/actions/runs/51237746993) passed both hosted jobs including six rounds, rematch and landscape. Four public viewport checks and successful then denied clipboard retries passed. Keep the separate portrait and retry cases in the fast path. The [recovery log](docs/studio/audit.md#recovery-and-retirement-log) records the first six temporary checkouts retired.

* [3a229588](https://github.com/mcbradd/GTFM_Party/actions/runs/51240349784) passed both jobs. The live opening demonstrates bridge creation in the real physics system. Guests can correct a room code without truncation. [PR 39](https://github.com/mcbradd/GTFM_Party/pull/39) is integrated. Chibinauts still needs the generation 7 commission contract for historical links.

* [49b3a420](https://github.com/mcbradd/GTFM_Party/actions/runs/51242191992) passed six rounds and rematch with three clients per presentation. Independent public checks covered admission, Watch, reconnect and Sandbox replacement.
* [ea2e062d](https://github.com/mcbradd/GTFM_Party/actions/runs/51243370790) passed both jobs. Public admission, read-only rules, terrain reports and diagnostics passed. The host's seed lock applies across rounds and reconnects.

* [3d88f715](https://github.com/mcbradd/GTFM_Party/actions/runs/51245667207) passed the match, guest exit, user settings, history, mixed-style admission and six-client Sandbox. The photo job failed four HUD assertions on 568 and 804 wide screens and did not run its final group. The sound caption had added a row. The integrated fix passed the unchanged HUD suite locally. Verify both jobs again on Pages.

* [a108b8ad](https://github.com/mcbradd/GTFM_Party/actions/runs/51247505848) passed both jobs including six generated rounds, rematch and all four landscape regressions. Public Atlas votes agreed across all six seats on three presets, a host tie, guest majority and locked zero. Studio opened the generation 7 replay. Recovery, Explore and admission passed.

* [48eecc02](https://github.com/mcbradd/GTFM_Party/actions/runs/51249060513) passed both jobs with six rounds and rematch. The main site served all five library routes, 48 commission links, saved trials, typed replies, Watch, rejoin and Sandbox. A fresh browser finished Flag run through ordinary inputs in 3,684 simulation ticks. Its 30.700 s and 1/48 persisted on reload. The new controlled-clock run measured 3,590 ticks and also persisted. This verifies one delivery. It does not establish all 48 are playable.

* [3f02d990](https://github.com/mcbradd/GTFM_Party/actions/runs/51251545605) passed [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51251358383) and both online jobs. Live checks covered return focus at four viewports, admission, six moving seats, Sandbox replacement with a 128-character phrase, five library pages and progress export and preview. Flag run recorded 3,599 ticks (29.992 s) and retained the result. Windows WebKit exercised command validation separately. Fullscreen intercepted Host and the signaling connection failed there. Physical Safari remains unmeasured.

* [24645edb](https://github.com/mcbradd/GTFM_Party/actions/runs/51254463163) passed [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51254269442), six rounds and rematch, photos, CodeQL and steward. Public checks exercised interrupted imports, stale refusal, transfer choices, cancel, repeat and scene replay. They covered six independent cameras, private drafts, Sandbox replacement and shutdown, admission, Watch, reload and all five library screens. Flag run recorded 3,590 ticks and persisted. The primary checkout followed the verified main.

* [3942eed1](https://github.com/mcbradd/GTFM_Party/actions/runs/51257428114) passed [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51257243314), hosted match, photos, CodeQL and steward. A second public match with CHECK_SETTLEMENT=1 held back P6 in each of six rounds, refused forged or stale acknowledgements, confirmed all six final agreements and reached rematch. Public checks covered guest replay, late Watch, broken cursor rejection, keyboard-only and pointer switching with six users, cancellation and leave. A local two-root comparison reproduced rejection of the same source with different deployment IDs. Binding admission to the shared release let either site host six players and Watch. Verify both published roots after the compatibility deployment.

* [63447e9e](https://github.com/mcbradd/GTFM_Party/actions/runs/51258722192) and the [9057b8a5 extension](https://github.com/mcbradd/Chibinauts/actions/runs/51259052406) accepted one another's rooms. Both served the five library screens, transfer, replay and all 20 checked routes. Eight six-player rooms agreed on Atlas. Flag run recorded 3,590 ticks on each site. The extension's eight-client test passed but the subsequent match expected the deployment ID in a shared invitation and failed.

* [7951dd10](https://github.com/mcbradd/GTFM_Party/actions/runs/51261154547) passed the [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51261003813), photos, match, CodeQL and steward. [6cc0f847](https://github.com/mcbradd/Chibinauts/actions/runs/51261176728) passed sync, build, promotion, deployment and live verification, including both Watch arrivals and reconnect. Both ran six rounds and reached rematch. Source, tests, runtime assets, scripts, shared Vite config and package files compared equal. The primary and extension checkouts both advanced to their verified tips.

* [f06096ad](https://github.com/mcbradd/GTFM_Party/actions/runs/51263062059) passed the [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51262885997), photos, match, CodeQL and steward. [398cf904](https://github.com/mcbradd/Chibinauts/actions/runs/51263106764) passed both Watch arrivals, reconnect, six rounds and rematch. Public checks passed touch navigation, four menu sizes, six simulated gamepads, departure, silence, explicit Resume, settlement, ten standby connections and a five-guest recap. Keyboard return to Start failed after Stay. Delayed close reproduced the failure. A separate test reproduced settlement without a majority. Local f89d47a0 passed both regressions, checkpoint, viewport and 108 focused tests. Require fresh public proof.

* [dd5989a5](https://github.com/mcbradd/GTFM_Party/actions/runs/51265309774) passed the [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51265112652), six rounds, rematch, CodeQL and steward. The separate photo job caught a five-pixel inset overflow when the 320×568 roster opened. Public keyboard, delayed close, mixed input, rotation, draft, guest recovery, Watch, replay and stop checks passed. Two disconnected players plus a stale fourth receipt could not finalize a result. The four connected clients reached recap in 5.577 s. [c22265b1](https://github.com/mcbradd/Chibinauts/actions/runs/51265324506) failed on a cold Fieldbook check then passed a retry. Delaying the module by 750 ms reproduced the failure locally.

* [6e56e566](https://github.com/mcbradd/GTFM_Party/actions/runs/51267524607) passed [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51267365008), six rounds, rematch, photos, CodeQL and steward. The expanded roster retained 80 of 270 course pixels. The delayed Fieldbook probe checks all six links against their Studio layouts after the module loads. A local host replacement test on c5e69303 retained the five seats and course, elected P2 in 7.636 s, accepted P2 and P6 builds, agreed on one result and advanced once. Lost ballots previously consumed the full deadline before the browser could show recap. Reserving the last second for display passed on five clients. Public replacement evidence remains open.

* [97464c18](https://github.com/mcbradd/Chibinauts/actions/runs/51267601448) passed both Watch arrivals, reconnect, full rotation of generated races and rematch on 6e56e566.
* [7389ecd7](https://github.com/mcbradd/GTFM_Party/actions/runs/51269436858) passed [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51269240986), photos, match, CodeQL and steward. [78805958](https://github.com/mcbradd/Chibinauts/actions/runs/51269437703) passed all extension jobs and matched source, tests, packages and runtime exports. A public seven-client test cut the host connection. On locked 1008 with private tools, P2 took over at 7.040 s and Watch reached recap in 5.356 s. Five survivors agreed on 36 finishes and all five built again in the rematch. Loss before and after settlement yielded one advance each. A second loss stopped with identical results. Missing standby, guest cover and a partition with a stale receipt all passed. The separate keyboard test exposed a mismatch on intentional closure. Host replacement must not follow a confirmed shutdown.

* [8392d2da](https://github.com/mcbradd/GTFM_Party/actions/runs/51273029299) passed the generated match and [extension](https://github.com/mcbradd/Chibinauts/actions/runs/51273092476). Public Sandbox preserved held item 1 as more crates arrived. Five simultaneous grabs tied. P5 won the next grab, then released the same crate beside its duplicate. The hosted sampler failed because it still looked for a parameterless draw function. Separate public Back then Escape testing intermittently reopened Stay. Both dialog cancel events fired from one key.
* [64781a5c](https://github.com/mcbradd/GTFM_Party/actions/runs/51274699051) passed [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51274532008), online, photo, CodeQL and steward. Local sampler on 294336–41 recorded all 36 finishes. Public keyboard, pointer, protected shutdown, delayed close, denied storage, six remaps, both thumb sides, three sizes and rotation passed. During host loss P2 continued once both before and after agreement. Another loss stopped with equal recaps. Primary main advanced on the verified build.

* [a75f9e39](https://github.com/mcbradd/Chibinauts/actions/runs/51274716886) synchronized 64781a5c and passed the extension checks.

These are generated Race results. Rotating Make & Race, the content catalogue and the ten release judgments are open.

## Next check

Use `node --test tests/unit/studio/*.test.ts` with Node 24. Follow the [release guide](docs/production2/verification.md) and [wave gates](docs/studio/schedule.md). Verify revision, loaded routes and six clients on Pages. Reopen any failed claim and keep the last good evidence separately.
