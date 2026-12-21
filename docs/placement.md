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
