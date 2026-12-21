# Placement reactions · issue #3

Claim for feat/placement-reactions. Six simultaneous racers must see what supports each build and never climb empty air. Own edition river, draw, impacts, placement rules, scripts/placement and this audit. Preserve wire input, creator visibility, contest order, common clock, independent exit and scores.

## Consensus table

Read placement-inventory.txt as maker | racer | inputs. Match the first role, then add every slash trait. Dash means unavailable in this mode. Same rule for synonyms and material/size edits after parsing. Preserve original sprite, device action, vehicle steering, power, lift, climb, belt, wind, magnet, bounce, passenger and claim logic. Reuse Rapier, airspace.anchor, impacts and item-qa catalog/renderers.

| Role | Placement and motion | Trigger and readable effect |
|---|---|---|
| picture, pickup, gear | suspended interaction token | glint, keep shared or individual claim, no heat |
| anchor | maker pins with visible bolts, race builds require terrain base, spans over channel use bed pier, cable eyelets and gust exempt | settle puff, retain contact and device outputs |
| sink | gravity onto land or through water | contact chips, splash then bubbles until retirement |
| float | gravity then bob or commanded dive | splash and surface wake |
| flight | motor or wings support | trailing streaks during motion |
| gear-step | actual static footing to one valid overhead shelf | world-fixed rails, feet and hooked top, moving rung highlight, cancel on drift |
| ice material | lit hearth contact | melt surface into drops and steam, retain structural core |
| flammable | same | darken and spark, cool when separated |
| bomb, grenade, landmine, gunpowder | physical only | heat lights timed fuse, single starburst, preserve device and objective, no score or knockback |
| bank, log, rock, crag, pine, stones, arch, left+right, mill, viaduct, layer deck | existing solid or one-way cap, structural bearings keep aircraft collision | landing dust at actual cap, no added collider |
| air, water, creek, bed | open fall, splash and buoyancy, solid bottom | retain recovery, bed impact |

## Draft 1
Gate racer fixed candidates before word claim, never refresh ascent on props. Keep effects by ownership, simulate on race tick, static reduced poses. QA regenerates inventory against frozen table, simulates each behavior class in six-seat races, samples generated terrain until every kind observed, tests heat, step and unsupported placements, reuses item art checks. Verify Pages and online match.

## Draft 2 after round 1
The artist challenged free bolts and duplicate gear, the designer challenged remote supports and the engineer challenged ambiguous heat and alias tests. These refinements override draft 1.

1. Pictures and pickups always ignore heat. Gear-step overrides the gear pose during use only. Store origin x and feet y on static terrain within 2 units with grace and no upward travel. Use existing target and rested limit. Cancel at 24 horizontal drift, down, mode change or completion. Ignore stale activeTool. Show seat-colored shoes and hooked ladder to the fixed target.
2. Race solids need bottom overlap on a cap, bank or solid within 32 vertical and 64 horizontal of requested center before claim. Only span or magnet at channel height (top bank−16) gets a bed pier. Cables need a grounded builder and poles to surface below both ends. Only gust exempt. Author pins have muted struts to nearest terrain below. Backing is decorative. No score or claim change on refusal.
3. Same ownership set, one active hearth within 6 collider units, once per tick. Heat ramps for 48 ticks then holds, cools on separation. Physical bomb, grenade, landmine, petard, ammunition, explosive, nuke and gunpowder including plurals burst once on full heat or pad launch. Spent casing stays cracked, reusable pad remains functional. No damage, route removal or objective credit. Distinct steam, char, fuse, radial flash and crack shapes stay legible with reduced motion.
4. Compare every spelling in both modes against reviewed manifest. Simulate both modes per signature with real six-seat worlds, check generated cap landings, terrain coverage, grace rejection, drift, role isolation, simultaneous ownership and credit, preserve shared retirement and private bed. Exercise visual reactions at race scale without labels in owner, rival and reduced views and retain evidence. Run online recovery, switches and step gear.

## Draft 3 after round 2
The designer distinguished search tolerance from contact. Engineering found missing vertical candidates and overlapping triggers. Art challenged occlusion and rail alignment.

* Snap exactly to bank, log, rock or shelf/deck y including vertical routes. Require at least min(12, half width) bearing and same layer for decks. No bearing scenery or props. Include support edges in candidate search. Require grounded builder for cables and vertical climbs, including during countdown at common spawn. Check actual foot x and y, no descending or dropping through. Only permit piers inside either channel at bank−16 top. Anchor both cable ends down to solid ground, bed or cap. Reject unreachable climbs. No restriction on falling cargo.
* Draw rail from origin to exact hook. Guide stationary climb toward hook at up to walk speed, dismount at 24 from interpolated axis. No boost on dismount. Verify grace without floor, edge overlap and real six-seat step run.
* Gate on same layer, enabled burning hearth, powered if required. Count contact once. Latch burst on cargo or racer launch or heat irrespective of seat order. Use underlying explosive names in manifest. Redraw effects above object below racers and finish, maximum 42 radius, no camera motion or full-screen flashes. Recess plain dark struts, no rungs. Reduced mode uses static geometry. Capture cooldown and spent states, overlapping seats and clipped rails. Test opposing seats on common support, dry pier refusal and duplicate igniters.

## Final implementation contract
All three reviewers accepted round 3 with these binding clarifications. Bank−2 countdown feet are allowed without grace. During play use settled feet on real terrain. Never retain an unreachable fallback. Clamp ladder progress and auto-align only on neutral input. Lose upward velocity and buffered launch when leaving rails early. Keep hooks world-fixed through clipping. Use hollow burst rays and a separate spent latch, independent of rendering and claims. The original table and rounds above apply cumulatively with later refinements taking precedence. Treat generated observations as regression evidence and visual judgments as separate from subjective play quality.

## How to validate the inventory

Run `npm run qa:placement` with the project dependencies and Playwright Chromium installed. The targeted checks also run separately with `node scripts/placement/<name>.mjs`. The automated online match remains the release proof. The fixtures below deliberately reposition actors and objects to isolate causes.

| Check | Evidence and failure rule |
|---|---|
| inventory | Regenerate [the table](placement-inventory.txt) from the live parsers and item-qa catalog. Include nouns, forms, alternate readings, representative adjective hosts, gear, rigs and explicit edge phrases. Compare both modes with the committed rows. An added, removed or reclassified input fails. Inspect the changed rows against the reaction contract before revising the table. |
| inventory physics | Subdivide roles by dimensions, shape, density, friction, weight, movement, handling, equipment and device properties. Release each distinct variant in a six-seat field. Racer builds run once shared and once private. Fixed items must hold position, aircraft stay aloft, gravity must move loose bodies, wide spans may catch the bank. Check swimmer draft, diving, jumpers, sinking water entry and finite state. |
| terrain | Verify bearings and six-seat landings on every generated shelf of seeds 0–5, including both stone and arch heights. Check bank, log, rock, rear decks, foot drops, both water entries, beds, recovery, pier height, rim overlap and support credit. Unknown surface types fail. Add explicit contact and negative cases when adding a terrain type. |
| scenarios | Exercise countdown, unsupported builds and retry, deliberate drops, drift, six simultaneous climbers, heat thresholds, cooling, switched-off sources, inert cards, ownership, launches and all charge families. Check exact ticks, body retention and who earned credit. |
| visual | Render production frames with text suppressed at race scale for owner and rival in ordinary and reduced motion. Compare masked regions with effects disabled. Check clipping, crowding, isolation, heat stages and simultaneous bursts. Pixel changes establish visibility in the sampled region. Judge recognizability separately using the images and the existing item-qa recognition workflow. |
| published match | Verify the public build SHA and six independent online clients across maker rotation, shared plank and cable, private gear, pickups, switches, recovery, scores and restart. |

Evidence under `test-results/placement` includes the proposed inventory, `coverage.json` linking every accepted input to its representative per mode, `outcomes.json` with traces and failures, and `visual/report.json` plus PNGs. Terrain and scenario runners print JSON. For a regression, reproduce with the recorded word, mode and seed, add a failing targeted case, fix the rule or drawing and rerun. Keep failed observations distinct from intended behavior. A new role needs an explicit expected response and a runtime assertion. Grouping tests equivalent physical parameters, so a passing representative cannot establish that every synonym has appropriate art or meaning. Unbounded adjective combinations and all possible random seeds are outside a finite sweep.

## Findings and final refinements

The three independent agent reviewers reached consensus on 230 initial role pairs. Detailed trait splits and explicit edge inputs expanded this to 322 rows covering 49,884 inputs, including 42,217 valid maker and 35,225 valid racer inputs. A word can occur in both modes. The table includes unavailable spellings so a newly accepted word is visible. The tests cover 655 maker and 501 racer physical variants. The extra charge trait distinguishes real fuse devices from ordinary springs and picture cards.

* Fixed placements previously searched for empty space without requiring support. The new search also tries the opposite side on a blocked climb. A downward fan uses a short frame above a solid surface or a channel bed. Countdown aircraft hover within boarding reach above crate height. Rejections retain the word and suggest ground or a ledge.
* A carried step icon rose with each stride. The new rail spans the planted foot and the actual shelf. It cannot follow the player into the sky.
* On the generated field, 245 buoyant probes snagged on rear aircraft barriers. Falling loads now use the ordinary terrain contacts. Tall loads displace shallow water before bottoming out. Amphibious wildlife paddles in water while retaining its walking and boarding rules. Active divers can reach the bed. Shared sinkers follow existing retirement rules at depth, private loads can settle on the bottom.
* Both channels now agree on pier elevation and first bed contact. The artist found stacked device labels obscured the burst. Crowded labels now move above the device. Heat effects leave support, action, cargo, finish and score state intact.
