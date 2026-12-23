# Shared environment and course tools

GTFM_Party owns the six-player game, both presentations, Studio and all five library pages. [Chibinauts](https://github.com/mcbradd/Chibinauts) keeps the historical address and release history. Its compatibility publisher must pin all runtime paths to a verified main revision. During migration or an update, compare [main](https://mcbradd.github.io/GTFM_Party/build.json) `sha` with [extension](https://mcbradd.github.io/Chibinauts/build.json) `upstream` before inviting friends across sites. If they differ, use the main site for everyone.

The shared entry in `src/main.ts` recovers any interrupted import before loading saved settings. Each player can choose a presentation in Settings before joining. In Studio, save up to twelve scenes. Rewind during an untimed test to restore the course as it was at Go. Browser storage is shared under the same origin and profile. Use Studio library to export progress and review a transfer between browsers. A link copies a single course.

| Change | Source |
| --- | --- |
| Starting terrain and host-selected seed | [terrain.ts](../../src/games/edition/terrain.ts), [landform.ts](../../src/games/edition/landform.ts) |
| Course collision, shared start and finish | [river.ts](../../src/games/edition/river.ts) |
| Studio placement, objectives, previews and scoring UI | [party.ts](../../src/games/edition/party.ts) and modules it imports |
| Course links and saved scene admission | [raceLink.ts](../../src/games/edition/raceLink.ts), [savedCourse.ts](../../src/games/edition/savedCourse.ts) |
| Common release config and product adapter | [vite.shared.ts](../../vite.shared.ts), [product.ts](../../src/games/edition/product.ts) |
| Level experiments and diagnostics | [Level experiments](README.md), [Study runner](../../scripts/level-study/README.md) |

[Generation 11](../production2/landscape.md) gives all six seats a common clock and one host-selected map. Automatic draws a fresh seed on every turn, including rematches. A room can vote for an Atlas route to choose an opening map and suggested words. An explicit seed or lock takes precedence over the route. A course link records the generation, profile, maker placements and objectives. Open a copied link on either site to edit or race the same course. Versions 4 through 6 still open on generation 6 with their original link migration rules. Open the **Map seed** button to copy the active map seed or read its terrain ID, lake width, change in elevation and obstacle order. The lobby **Dev panel** accepts any valid map seed for the next fresh map. **Lock seed** holds the exact map profile across turns, rematches and later games until unlocked. In Demo, enter the new number under **Seed** and press **Restart demo** to start round one with scores reset. Network rules stay fixed during a match. Explicit course links and templates reopen their saved profile. The terrain ID includes the generation, profile and geometry checksum so builders can compare the actual starting field across releases. Trial geometry stays in the study evidence. The legacy Classic grid and handoff challenges keep their original entry points.

## Publish an update

Edit the shared source here and follow the [release and verification guide](../production2/verification.md). When the release lands on GTFM_Party main, the scheduled Chibinauts release incorporates and tests that revision, promotes the matching commit and publishes it. Changes to the editor, generator, course physics, word data and study tools propagate through that path. The Chibinauts build lists the shared GTFM_Party revision as `upstream` in its public `build.json`. Keep the wrapper, root instructions and publishing workflow in the compatibility repository. Develop the UI, art, checks and game here. Compare the checked-out shared tree against the pin before every synchronization. A changed adapter, changed art file or a non-descendant pin must halt publication.

Run the same [six-client runner](../../scripts/online-match.mjs) against the two published sites. Set `LIVE_URL` and `RELEASE_SHA` to the site and product commit. For Chibinauts also set `RELEASE_UPSTREAM` to pin the shared revision. Set `COURSE_PEER_URL` to the other site to open and re-export the opening course after the match. Both sites must report the same upstream source for this check.

## Current verification

Use the [round map checks](../production2/verification.md#round-maps). The Terrain 04 observer below targets the historical generation 7 decision and assumes the old room arithmetic. Use it only with its archived revision.

## Historical bare-terrain check

From a clean checkout of either product after installing the locked Node dependencies and Playwright Chromium, run the shared observer against its local native host. Pass a new output directory and a free port.

```powershell
$env:DEMO_PATH = "1"
node scripts/level-study/terrain04-accept.mjs ../bare-terrain-9383 4963 9383 live 14400 1
```

The observer opens the native lobby, seeds the room, disables the Atlas override for that run and substitutes an empty maker layout. Production movement, in-race creation, finish contact and clock still run for all six CPU racers. The manifest identifies the actual source and observer revision. Its records verify the geometry, each empty start and individual finishes. Use the frozen observers and revisions linked in the historical study for its exact replay.
