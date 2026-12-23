# GTFM_Party • Generated Race

These rules describe the current generated Race prototype. The [release design](../studio/spec.md) defines the separate Make & Race rules, single entry and US$30 Double-A acceptance targets.

[Issue #3](https://github.com/mcbradd/GTFM_Party/issues/3) · [Build order](production.md)

**Six players race from left to right across one generated landscape.** Each uses words to invent solutions while racing. A rival who claims a useful tool first can force everyone else to improvise. The first valid finish starts the countdown for everyone still racing.

Mario Party is the reference for party structure and short competitive minigames. Scribblenauts is a reference for creating and interacting with objects and moving through the scene. Every mechanic must serve the six-player round. The proof of concept remains open.

Follow the [critical path](production.md#critical-path). Two-player mode and local multiplayer are out of scope. The six-player competition must work without requiring players to share a device. Existing control examples below do not authorize local multiplayer work.

## Shared playfield requirements

* Fill the viewport with the world and overlay the controls, objective and clock. Follow the local racer during play. Rivals may leave the screen. Players can tell who is carrying an object, which device they are targeting and who has finished.
* In Demo, frame the three unfinished racers closest to the flag, or everyone left when fewer than three remain. Hold the shot while the group stays inside the middle two thirds of the clear play area. Ease into a pan at the outer sixth. Widen only when the group spreads out and wait for a sustained regroup before tightening the shot.
* Each seat controls its own movement, word entry, targeting and actions. A word entry, selection, failure or retry by one player must leave the other five in control.
* A bell activation counts for each racer who presses at the same tick. A parcel stays available to everyone. Resolve exclusive pickups once. Sharing a surface or triggering a change in the landscape never transfers personal credit.
* Keep objective progress and results per player. Preserve the round state for the remaining players when someone finishes. A shared clock ends the round. Resolve simultaneous actions consistently and explain the result on screen.

## The shared field

Follow the [shared landscape specification](landscape.md). The host picks one seed for everyone. Each round ends with a fresh random seed for the next round or rematch unless **Lock seed** is checked. An unlocked typed number applies to a launch or explicit Demo restart. Explicit saved links retain their generation, seed, placements and objectives for replay.

All six stage on a broad platform at the left edge. They start from equal progress on the same tick. The flag stands on a broad platform at the right edge. Either end may be high or low. A continuous physical landscape connects them. Expect a long incline, a deep lake, a cliff and a cluster of trees and buildings. Read the signs and minimap for the local order. Let objects roll, let racers steer above the canopy, and provide a way out of the water. A burning or demolished structure changes support for all six on the next simulation step. Keep each racer recognizable through the facade.

Use [the same generated objectives](../../src/games/edition/cpuCourses.ts) for new online, Solo and Demo races. Ring a bell, collect a parcel or do both, as shown in the briefing. There is no course editor or maker turn. Humans have unlimited builds by default. The seven-build CPU plan uses ordinary words, physics and claims.

* Once the room fills or P1 starts with CPU racers, show the course and objectives for two seconds of Ready. Begin movement and race time for all six on the same tick.
* Walk with A/D or Left/Right. Up, W or Space jumps from a footing. Down or S drops through a thin platform when there is room underneath. While typing, letters and Space edit the phrase. Use continuous coordinates for movement, aiming and collisions. No tiles, snapping, lanes or placement sockets.
* Each hill, lake and cliff needs a different creation of your own to affect traversal there. One powered ride can earn one solution. Keep progress after a fall. Meet the generated objectives and reach the right platform on foot or riding something. See [creation rules](race-creation.md) for word claims.
* Jump from walkable support once per press. Land before the next jump. Contact with a wall, trunk, steep face or corner cannot grant lift or another jump. No climbing, even with chalk or gloves. Use operates powered flight or a grounded launch separately. Preserve multiple routes and at least one possible finisher on every field. Some rivals may be unable to finish.
* Give a printed thing shape, weight and contacts. Show which word failed and keep the draft editable. Never silently turn an unknown noun into a box. Offer examples without prescribing a solution.

## Interacting with objects

* Each resolved phrase defines handling, activation and platform behavior independently. A fixed bell can ring. A loose bell can also be carried. Weight, size and anchoring affect what the courier can lift. A flat board can support a landing from above while letting the courier jump through it from below. Other objects still collide with it.
* Shared objects may carry several racers. The creator retains personal use credit. Keep equipped gear and powered ascent personal even when other items are shared.
* **Pick up / Drop** (F) attaches or releases a nearby portable object. **Activate / Turn off** (E) controls a nearby or held device. Try a `triggered bell` for a silent start, or a `fixed triggered fan` for a stationary device. Switching on a wired device still requires power. When several objects are in reach, click the object name or press R to cycle through them. Shift+R goes back. The left stick click cycles on a controller. Drop always releases the held object. Pressing a letter while writing edits the phrase instead.
* [Nintendo's controls guide](https://www.nintendo.com/eu/media/downloads/games_8/quick_start_guide/QuickStartGuide_3DS_ScribblenautsUnlimited_EN.pdf) separates movement from nearby interaction. [Rapier collision groups](https://rapier.rs/docs/user_guides/javascript/collider_collision_groups/) allow a platform to exclude the courier without changing contacts with other objects.

## Proof of concept for free typing

Players should feel they can type anything. Start with their own words, including synonyms, compound nouns and stacked adjectives. Use [the existing language research](language.md) and [5th Cell's production account](https://media.gdcvault.com/GD_Mag_Archives/GDM_November_2009.pdf#page=28). Inherit physical traits from a category, refine individual objects and let shared rules respond to those traits. A magnet should attract metal whether it came from the noun or an edit. Keep misses editable and suggest real words. Judge the result by whether a player recognizes their idea and can use it as expected.

## What words should do

Start with **plank**, **crate** and **spring**. Use rough shapes with different proportions and physical behavior. Change length with **long**, buoyancy with **floating**, restitution with **bouncy** and mass with **heavy**. Apply properties to compatible bodies, including things in the scene. Allow several adjectives in one phrase. Make shape, motion and contact explain each effect.

A long plank can span the banks if it actually rests on both. A floating crate can carry a courier until the current sweeps it away. A bouncy crate can launch a jumper. A long floating plank might catch a drifting crate and form a raft. These are examples of physical consequences. The flag checks arrival on its layer after the runner has used three different personal creations and met the generated objectives. Never check a phrase or a recipe to award success.

Consider a living interaction only if it resolves a demonstrated blocker. For example, a bird carrying light objects might drop its cargo when the player makes it heavy. Let that same rule help or hinder any of the six players.

## Round timing and results

Follow the [permanent race rules](scoring.md). Count up from Go with no limit until the first valid finish. Count down from that elapsed time and accept every qualifying arrival through the zero tick. End earlier if all six finish. Show places, elapsed times and misses without points. P1 advances after review. Demo advances automatically. After six rounds, offer a rematch.

## Current prototype and next work

[Race together](https://mcbradd.github.io/GTFM_Party/) runs six racers on one generated landscape. The existing local race and two-player handoff are extras. Neither is an active development target.

Use six independent automated clients and agent review to evaluate readability, competition and replay potential. Players may frame the same course independently. Defer extra worlds, progression and polish until the core loop is demonstrated. Human feedback is optional and never gates development.

[Pre-pivot archive](https://github.com/mcbradd/GTFM_Party/blob/8cb846300122133b1f04493228a928b7b6470d6a/docs/production2/product.md) · Historical reference only.
