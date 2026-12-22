# Working together

## Always operate unattended

**GTFM_Party must run human-out-of-the-loop at every stage.** This rule applies across all threads, worktrees, contributors and automations. Human testing, approval, observation, troubleshooting or intervention must never be a prerequisite or a blocker. It supersedes any older project instruction that requires a person to proceed.

Use existing automation, independent agent review and reproducible gameplay evidence. If a step depends on a person, replace it with an unattended method, verify it and continue. Recover from failures within authorized access. Hand off unresolved technical obstacles to another project thread and continue independent critical-path work. Preserve permissions, release checks and safety controls.

For the six-player proof, run the [automated online match](docs/production2/verification.md) against the published build. Keep evidence tied to its revision. Distinguish automated observations, agent judgments and unmeasured subjective qualities. Voluntary feedback can inform decisions but never gates progress.

## Critical path only

**Work outside the critical path is forbidden.** This applies to every contributor, agent, worktree and automation. It takes precedence over older plans, issue assignments, contribution prompts and backlog items.

The current milestone is proving the [six-player maker loop](docs/production2/production.md#critical-path). Six players take turns creating short word-built minigames. All six compete simultaneously in the same playfield, score independently and rotate the maker through a full match.

**Two-player mode and local multiplayer are extras and are off the critical path.** This includes handoff, couch play, shared-keyboard layouts and local controller or seat setup. Each device follows its own racer. Rivals may move off screen. Leave existing extras in place. Do not develop, maintain, test, polish or remove them as separate tasks.

Before researching, claiming, delegating or starting work, name the specific milestone outcome that would be blocked without it. If the outcome can still be achieved and verified without the task, skip it. If work in progress fails this check, stop it and return to the blocker. Do not bundle incidental improvements with required changes. Reject out-of-scope work at review and before merge or release. Only an explicit change in user direction can change the scope.

Use `GTFM_Party` for the base game and `Chibinauts` for its visual extension. These are the only approved names. Chibinauts shares the six-player maker loop and takes its distinct style from the reference art. Courier is a possible future mode only. Never turn a role, theme, scene or mode into a title or edition. Check player-facing copy, links and release descriptions against this rule.

For every task, research working solutions before designing a new one. Check the project and relevant primary sources, then reuse or adapt proven approaches. Invent a new approach only when a concrete requirement remains unmet. Keep the research proportional to the decision and carry the findings into the work.

## Hand off hard blockers and continue

**When a hard blocker prevents progress on a critical-path task, hand it off to another project thread and immediately continue with the next independent critical-path task.** A hard blocker means the current thread has no viable way to advance that task with the information, access or resources available.

Send the receiving thread the blocked outcome, evidence, attempts already made, affected files and shared interfaces, and what would prove the blocker is resolved. Record which thread owns the blocker. If another thread already owns it, send new evidence there. Avoid overlapping edits and keep the blocked task open until the result is verified.

Continue without waiting for a reply. If no independent task is known, investigate the six-player loop for the next demonstrated blocker. If the handoff cannot be delivered, report that explicitly and continue any available critical-path work.

## Design for six players in one shared world

GTFM_Party is a party game. Players take turns creating short minigames for their opponents. During play the maker and five rivals compete simultaneously in one shared playfield. Word creation and movement are tools for that competition. The concept is still being tested before a vertical slice.

Before proposing or implementing any feature, explain how it works with six active players. If it depends on exclusive control of a shared cursor, pausing everyone to type, or taking six separate attempts, redesign it or leave it out. Check what each player sees and controls, who owns a contested object, whose action earns credit, and what happens when actions coincide. Keep the objective readable, the round short and the maker's score understandable.

Use [six-player scoring](docs/production2/scoring.md) and `src/core/raceScores.ts` for simultaneous races. Capture each seat's first valid finish tick on the shared clock, including the last legal tick. Pass null for misses. Each finisher scores one per later or unfinished opponent. Ties give neither player credit against the other. The maker adds one for finishing or takes −5 for missing, even when everyone misses. Accumulate all six totals and rotate maker once per seat. Changes to terrain, words, movement, spawns, clocks, bots and input can change who scores. Keep a common start, independent credit, a nonexclusive exit and equal access to the course. Check whether the maker can actually finish and whether a seat, device or update order gets a head start.

When changing equipment, generated terrain, CPU choices, cameras or race feedback, follow the [Photo 1 race contract](docs/production2/photo-1.md). Check actual contacts, uses and landings across six seats. Preserve a route after the first use without refills, automatic movement or a mandatory word. Keep private build replies with the submitting player. Show each racer's own progress and all six map positions even when only three leaders are framed. Retain the Photo 1 checks in the published match workflow.

Follow the [round map specification](docs/production2/round-maps.md) for races. Only the authority selects a fresh automatic seed at each round boundary. Send it to every peer. Keep room IDs, maker turns, wall time and local preferences out of course generation. Derive every new map feature, CPU placement and visual layer from the seed and environment constraints. Share geometry across drawing, collision, navigation and placement. Preserve old links when changing generation. Confirm that a focused seed edit survives refresh and Restart demo. Check the visible opening structures, obstacle order and destination across seeds. A changed seed, checksum, palette or small position change alone cannot prove a distinct layout. Never restore the fixed crag, pine, crag opening in fresh races. Extend the [per-layer and live checks](docs/production2/verification.md#round-maps) for each new feature.

Preserve the [generated race rules and HUD budgets](docs/production2/race-creation.md). Humans can keep creating by default, including past the CPU planning budget. Never use that budget to gate human requests, recovery advice or controls. Make the first ascent exceed unaided movement on every generated field. Credit three different accepted personal creations through actual use before a finish. A shared route never transfers credit. Keep **Made**, **Used**, remaining tasks and the next action visible. Keep standings expandable during play and visible in Demo. Check real playfield clearance, keyboard access and the local racer when changing overlays. Retain the late-build, contested-flag and screen checks in the [release proof](docs/production2/verification.md).

Reuse existing systems only where they directly resolve a critical-path blocker. Local or two-player results cannot establish the multiplayer proof of concept.

For terrain, movement, word effects or course links, follow the [landscape contract](docs/production2/landscape.md). Fresh and restarted rounds use the current generator. Keep old geometry behind explicit versioned links. Use the real slope and local water bounds for drawing, contacts, placement, navigation and recovery. Never assume a bank height or a tower. Compare normalized silhouettes across the seed range. Changing a hash, palette or position alone proves no variety. Keep actual movement tests for multiple solutions, denied one-item shortcuts, shared chains and all six finishers. A new effect needs a relevant environmental response and a check for unintended credit. Confirm the release with the [online proof](docs/production2/verification.md).

Follow the [proof of concept plan](docs/production2/production.md) and [game spec](docs/production2/product.md) on #3. They supersede the old assignment lock, work queues and qualification gates. Build one playable interaction at a time. Until Alpha, keep verification to the unattended online match, required release checks and focused diagnostics for observed errors.

Claim one issue per prototype. Record the intended behavior, paths you own and shared interfaces. Give each developer or agent a separate checkout. For example, in PowerShell from the main checkout

```powershell
git fetch origin
git worktree add ../party-input -b feat/input origin/main
Set-Location ../party-input
npm ci
$env:PREVIEW_PORT = "4181"
npm run dev -- --port 5181
```

Use different port pairs for concurrent work. Keep node_modules, dist and test-results local to each tree. Use `git worktree list` to see active checkouts. Never reset another contributor's files.

| Path | Responsibility |
| --- | --- |
| src/core | Pure simulation, rules and seeded randomness. No Phaser or DOM imports. |
| src/scenes | Phaser lifecycle, camera, drawing and input adapters |
| src/ui | Browser overlays, typography and responsive layout |
| src/audio | User-initiated sound and cleanup |
| src/main.ts and index.html | Shared entry points. Coordinate edits before integration. |
| tests/unit and tests/browser | Rule tests and production browser scenarios |
| public/licenses | Attribution and redistribution terms |

For a new minigame, use src/games/<slug>/ with its own scene, rules and imported assets. Keep source art under art/<slug>/ and record authorship and redistribution terms alongside it. Only publish runtime exports. Agree on event names and payload types before editing shared code. Assign one integrator for dependency updates and workflow changes.

Review the diff and push the topic branch. Maintainers can fast-forward main directly. Include new asset licenses. Confirm Pages serves the expected revision. Share the URL and the action to try.

For in-scope word work follow [object delivery](docs/AI-CONTRIBUTOR.md). A confirmed assignment on issue #5 reserves one JSON file under objects/ or adjectives/. A reservation alone never authorizes work outside the critical path.
