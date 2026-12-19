# Technical Art review

## Product specification

### Strengths

- The 13 × 7 grid and fixed camera give the board a predictable visual budget. Mint and gold gates, directional graphics, and a dark outline language give illustration a clear starting point for a readable tile set.
- Curated nouns and modifiers make the art surface enumerable. Reusing common trait marks can teach a player how unfamiliar objects behave, and stamped objects can reuse the same visual vocabulary in the maker preview and the race.
- Putting the course ahead of scenery and pairing audio cues with visible cues are sound priorities for a phone party game. Reduced motion is an explicit product requirement.

### Weaknesses

- The gate colors are described, but start, exit, hazards, blocked cells, and permanent walls need distinct silhouettes or marks as well. Water touching fire changes the board state. Showing water and fire art without a distinct extinguished state can make an apparently lethal cell look identical to a safe one.
- A modifier can alter movement, damage, or timing while retaining its noun silhouette. “Make adjective changes visible” leaves it possible to ship multiple mechanic changes as nearly identical glows. The player needs to identify behavior from the stamp at tile scale and learn the same vocabulary in the maker preview.
- Six players start on one cell. Six visible faces on top of each other cannot deliver meaningful seat identity. Rendering all of them beside the cell can cover the route. Local priority alone does not define whose status survives the overlap or how other players are accounted for.
- Six illustrated screens can become six incompatible visual vocabularies. The tiny creature detail, cut paper, skyline and lighting can all compete for the same contrast range as the maze. The specification gives no compact-screen layout for the board, controls, preview, clock or score during text entry.

### Opportunities

- Use one semantic overlay vocabulary for gate roles, hazards, movement direction, terrain and suppression. Let illustrated scenery vary while holding wall and floor semantics consistent across stops.
- Make the entry cell with six co-located racers the reference for the cast hierarchy. A clearly anchored local runner and a compact occupancy indicator can show both position and seat count without pretending racers occupy adjacent cells.
- Use a dense but valid course as a preproduction case. Include similar solids, modifier states, hazard suppression, doors and both ordinary and reduced-motion views. Ask first-time players to identify the local runner, both gates and the effect of example stamps before racing.

### Threats

- A desktop screenshot can conceal phone-scale failures. The grid alone spans 13 columns, and the actual space per cell shrinks further once the touch controls and HUD reserve display area.
- Motion and sound can accidentally carry essential information. A launch, hazard reset or completed run that relies on particles, animation timing or audio becomes ambiguous under reduced motion or with sound disabled.
- Spectators can infer an invalid or stale route if the visual transition after undo does not immediately match the recomputed simulation state.

**Blocker and vote.** HOLD. Define observable board-readability criteria at 640 × 360, including gate and terrain identification without color or audio, modified and extinguished states, and visible local identity and occupancy during six-player overlap. Include an explicit layout decision for the maker while the soft keyboard is open.

## Production plan

### Strengths

- Separating pure rules from rendering makes it possible to feed authored edge-case boards into art reviews and use the same fixtures in browser checks.
- Named owners for course illustration, cast and sound provide accountability. The gate for screenshot review and attribution gives integration concrete evidence to collect.
- Existing requirements for rerendering derived states, silent default and reduced motion provide testable foundations when connected to real render states.

### Weaknesses

- “Render gates, walls and every object” tests asset presence. It can pass with unreadable semantics or with missing modified, active, suppressed and restored states. The cast sample has no defined overlap scenario or acceptance criterion.
- Sole-file ownership does not settle presentation interfaces. Course, editor, results and cast all need the same seat identity, cell geometry, layer order and display-state vocabulary. Starting them in parallel without a reviewed shared contract invites duplication and conflicting assumptions.
- Touch emulation can exercise pointer events and viewport width. It does not supply evidence for native keyboard resizing, browser chrome, landscape safe areas or mobile rendering cost. The plan reports soft keyboard risk but gives no acceptance case for editing and then returning to the board.
- The schedule assigns six themes and six racers in a sprint without an approved vertical slice or production limits for texture dimensions, animation density, frame-time observation and exported assets. Attribution at merge cannot replace assigning asset ownership at creation.

### Opportunities

- Freeze a presentation fixture and contract at Gate 1. Specify semantic state IDs, seat identity, cell-to-screen mapping and layer order with a fallback for unknown or unavailable artwork.
- Before expanding the theme set, ship one reviewable vertical slice to an internal preview. Capture compact landscape at maximum course density, active and extinguished hazards, six stacked racers, modifier preview while typing, and reduced motion.
- Split course evidence into deterministic visual states and human readability checks. Store screenshots with viewport, seed or fixture, phase and expected behavior so visual regressions can be reproduced. Record an observed phone check where hardware is available and identify any emulated-only results.

### Threats

- Exhaustive 0–6 seat coverage can pass while the everyday six-racer entry cell remains unreadable. Network checks and screenshots need intentionally selected course and cast states.
- Adding illustrations before validating mobile clarity drives rework across every export. If scaling reduces the gameplay marks as well as the decoration, late performance cuts can make the original problem worse.
- If the release catches clipping or inconsistent stamp states after art, cast and editor have diverged, integration becomes the first owner of problems that span all three files.

**Blocker and vote.** HOLD. Add an accountable preproduction presentation gate before building all six stops. Require a shared render-state contract and an executable compact-screen fixture, and record keyboard coverage and unresolved device limits at the gate.
