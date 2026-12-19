# Chibinauts

The [six-player maker loop](https://github.com/mcbradd/GTFM_Party/issues/3) is the shared foundation. This repository owns its own product, art and public site. Keep the original reference archive private. Only publish original work and runtime assets with recorded distribution terms.

- The game developer owns `src/chibinauts/` game logic, controls and the main UI. The art and library developer owns its art, library and runtime licenses. Coordinate types in `edition.ts`.
- The release integrator owns `rooms.ts`, `index.html`, `vite.config.ts`, `.github/`, the root documentation and deployment. Bind player actions to their assigned wire and keep Watch read-only.
- Use shared simulation modules directly. Keep simultaneous credit, the common clock, independent finish ticks, tie handling and maker rotation from `src/core/raceScores.ts`. Keep all six couriers on one field.
- Use separate clean checkouts. Review the [release guide](.github/release/README.md) before committing changes outside the product paths or publishing. Never push this branch to the upstream repository. Verify the live site and both revision identifiers after publication.
