# GTFM_Party • Proof of concept game spec

[Issue #3](https://github.com/mcbradd/GTFM_Party/issues/3) · [Build order](production.md)

**Six players compete on the same playfield. They take turns designing the minigames they all compete in.** A maker uses nouns, adjectives and placement to set a short challenge. The maker and five opponents then play at the same time. The fun comes from surprising other people, improvising under pressure and sometimes losing to your own invention.

Mario Party is the reference for party structure and short competitive minigames. Scribblenauts is a reference for creating and interacting with objects and moving through the scene. Every mechanic must serve the six-player round. The proof of concept remains open.

Follow the [critical path](production.md#critical-path). Two-player mode and local multiplayer are out of scope. The six-player competition must work without requiring players to share a device. Existing control examples below do not authorize local multiplayer work.

## Shared playfield requirements

* Fill the viewport with the world and overlay the controls, objective and clock. Follow the local racer during play. Rivals may leave the screen. Players can tell who is carrying an object, which device they are targeting and who has finished.
* In Demo, frame the three unfinished racers closest to the flag, or everyone left when fewer than three remain. Hold the shot while the group stays inside the middle two thirds of the clear play area. Ease into a pan at the outer sixth. Widen only when the group spreads out and wait for a sustained regroup before tightening the shot.
* During the build turn the maker can use the shared editor. During play each seat controls its own movement, targeting and actions. A word entry, selection, failure or retry by one player must leave the other five in control.
* Decide how contested items work before adding a rule. A single bell can be passed between players. A personal delivery needs an attainable opportunity for every seat. An exclusive prize needs a clear winner and round ending. Never give all six credit simply because one player changed a shared object.
* Keep objective progress and results per player. Preserve the round state for the remaining players when someone finishes. A shared clock ends the round. Resolve simultaneous actions consistently and explain the result on screen.

## The shared field

Millwater generates a shared quay start and an elevated flag from the round’s terrain profile. The open channel exceeds a running jump. The maker places obstacles. Human racers have unlimited builds by default. Only CPU planning has a seven-build budget. Each racer must actually use three different personal creations before finishing. Follow the [generated race contract](race-creation.md) for terrain checks, individual credit and HUD space. Standing on a support, riding, climbing, carrying, activating a device, directing wind or magnetic force, and using gear can earn credit. Simply picking up chalk gives no credit. Repeated uses and color changes to the same noun count once. Loose objects fall to the first surface below them. Fixed objects occupy that surface’s layer at the placed height. Landing on the next higher surface moves a racer one layer back. Down drops toward the next foreground surface. The quay, sluice, wheel deck and flume have distinct elevations and parallax. A runner interacts with objects on their own layer.

### Millwater generation rules

Follow the [round map specification](round-maps.md). The authority draws a fresh random seed for each automatic round, including the opening and rematch. A typed seed applies once. Lock seed keeps the same environment until unlocked. All six participants receive that seed and generate the same 8 × 8 field with 375 world units per cell before the maker places objects. A course link retains the generation, seed, maker edits and objectives.

- Start at the lower left quay. Generate an open column beside the starting grip, then vary the order of the obstacles and the location and height of the four- to seven-storey mill on the right. Keep the entire bottom solid, including both underwater beds. Generate a 264–342 unit opening beyond a normal jump, with stepped submerged banks. Give the second basin 610–790 units of water and two docking edges. Seed the bank positions, waterline, bed depth, obstacles and approach to the mill.
- Reserve a two-by-two open patch for turning and gliding. Reserve a matched pair of road tiles with 710 units of level surface for wheels, balls and cargo. Preserve a 144-unit step for ladders, and headroom above it for launch devices.
- Fill remaining cells using the [simple tiled Wave Function Collapse model](https://github.com/mxgmn/WaveFunctionCollapse). Pair road ends, leave headroom above arches and keep the flight valley open. Every occupied cell bears on a lower structure or the valley floor. Split stone pinnacles and arch crowns terminate a stack. Only stone carries stone. Timber can rise on masonry or other timber. Trace both ends of a road independently. Footings that cross water continue to the bed. The mill has its own continuous viaduct. Recessed supports sit behind the playable plane so pedestrians land on the caps and attached platforms. Flying hulls and airborne powers also collide with structural supports and same-layer builds. A racer must stand on terrain before rising more than 600 units from their last footing. Ground village scenery and trees on their parent surfaces. Clouds, flying creatures and animated objective markers can remain airborne. Propagate horizontal and vertical constraints until stable. Choose among cells with the fewest remaining options and backtrack on contradictions.
- Keep the first mill rise beyond a running jump. Above it, support two sets of staggered landings on the actual piers. One side rewards steering. The other trades an extra jump for wider footing. Let racers take either side or spend unused gear. Reserve equivalent effects across the room. One bag of chalk grants one supported climb to one contact winner. The [Photo 1 specification](photo-1.md) defines the contact rules, per-seat HUD, camera, map and regression checks.
- Use the same footprints for drawing, placement and collision. No route, waypoint sequence or required vocabulary is generated. Players decide how to combine creations and where to change elevation.

The maker can place a gold parcel above ground or attach it to a creation. An attached parcel follows the carrier and stays at its last marker position if the carrier disappears. On those routes the courier must touch it before finishing. A splash keeps each runner’s pickup credit until the round ends. The gap defeats an ordinary jump. The water carries loose objects downstream. The channel has a solid bed and a step back to the near bank. Falling in preserves position and credit. Allow a course overview while building.

* Open the six-player room. Start Player 1’s build turn when the sixth player joins. Show the objective and word field. Start the clock on the first placement.
* Walk with A/D or Left/Right. Up or W steps onto low ledges or jumps. Space also jumps. Jump through thin platforms from below and land on top. Down or S steps off a ledge or drops through the current support when there is room underneath. Type a phrase, press Enter and click to place its preview anywhere it fits. While typing, letters and Space edit the phrase. Escape cancels. Use continuous coordinates for movement, aiming and collisions. No tiles, snapping, lanes or placement sockets.
* A printed thing has shape, weight and contacts. Drop it, stand on it, push it or combine it with something already there. Let the player pick an existing object and change its properties in place. Keep the results of previous experiments until the player removes an object or resets.
* Show which word failed and keep the draft editable. Never silently turn an unknown noun into a box. Offer a few examples without prescribing a solution.
* Reaching the flag on foot or riding something counts. Celebrate with a simple visible response. Rotate the maker after all six finish or the shared clock expires.

## Interacting with objects

* Each resolved phrase defines handling, activation and platform behavior independently. A fixed bell can ring. A loose bell can also be carried. Weight, size and anchoring affect what the courier can lift. A flat board can support a landing from above while letting the courier jump through it from below. Other objects still collide with it.
* Move your own creations by dragging or selecting Move and choosing a destination. During attempts the maker's objects remain protected from remote editing. Approach them to interact under the same rules as your own objects.
* **Pick up / Drop** (F) attaches or releases a nearby portable object. **Activate / Turn off** (E) controls a nearby or held device. Try a `triggered bell` for a silent start, or a `fixed triggered fan` for a stationary device. Switching on a wired device still requires power. When several objects are in reach, click the object name or press R to cycle through them. Shift+R goes back. The left stick click cycles on a controller. Drop always releases the held object. Pressing a letter while writing edits the phrase instead.
* [Nintendo's controls guide](https://www.nintendo.com/eu/media/downloads/games_8/quick_start_guide/QuickStartGuide_3DS_ScribblenautsUnlimited_EN.pdf) separates movement from nearby interaction. [Rapier collision groups](https://rapier.rs/docs/user_guides/javascript/collider_collision_groups/) allow a platform to exclude the courier without changing contacts with other objects.

## Proof of concept for free typing

Players should feel they can type anything. Start with their own words, including synonyms, compound nouns and stacked adjectives. Use [the existing language research](language.md) and [5th Cell's production account](https://media.gdcvault.com/GD_Mag_Archives/GDM_November_2009.pdf#page=28). Inherit physical traits from a category, refine individual objects and let shared rules respond to those traits. A magnet should attract metal whether it came from the noun or an edit. Keep misses editable and suggest real words. Judge the result by whether a player recognizes their idea and can use it as expected.

## What words should do

Start with **plank**, **crate** and **spring**. Use rough shapes with different proportions and physical behavior. Change length with **long**, buoyancy with **floating**, restitution with **bouncy** and mass with **heavy**. Apply properties to compatible bodies, including things in the scene. Allow several adjectives in one phrase. Make shape, motion and contact explain each effect.

A long plank can span the banks if it actually rests on both. A floating crate can carry a courier until the current sweeps it away. A bouncy crate can launch a jumper. A long floating plank might catch a drifting crate and form a raft. These are examples of physical consequences. The flag checks arrival on its layer after the runner has used three different personal creations and met the maker’s objectives. Never check a phrase or a recipe to award success.

Consider a living interaction only if it resolves a demonstrated blocker. For example, a bird carrying light objects might drop its cargo when the player makes it heavy. Let that same rule help or hinder any of the six players.

## Party round and scoring

Each player takes one turn as maker. Both timers default to off until proof of concept acceptance. P1 can enable independent build and race limits in the lobby dev panel (initial values 35 and 45 seconds). The maker locks the layout and starts one race for all six. Untimed races end when all six finish or P1 confirms an early end. A finisher earns one point for every later or unfinished opponent. Equal finish ticks give no points against each other. Missing earns zero for rivals. The maker gets one extra point for finishing or loses five for missing, including a total wipeout. Add every seat's points once and rotate the maker. After six rounds the highest total wins, with ties shared. See [scoring and timed play](scoring.md).

## Current prototype and next work

[Race together](https://mcbradd.github.io/GTFM_Party/) runs six couriers on one word-built river course. Classic uses the same scoring on its grid. The existing local race and two-player handoff are extras. Neither is an active development target.

Use six independent automated clients and agent review to evaluate readability, competition and replay potential. Players may frame the same course independently. Defer extra worlds, progression and polish until the core loop is demonstrated. Human feedback is optional and never gates development.

[Pre-pivot archive](https://github.com/mcbradd/GTFM_Party/blob/8cb846300122133b1f04493228a928b7b6470d6a/docs/production2/product.md) · Historical reference only.
