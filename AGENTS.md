# Working together

## Always operate unattended

**GTFM_Party must run human-out-of-the-loop at every stage.** This rule applies across all threads, worktrees, contributors and automations. Human testing, approval, observation, troubleshooting or intervention must never be a prerequisite or a blocker. It supersedes any older project instruction that requires a person to proceed.

Use existing automation, independent agent review and reproducible gameplay evidence. If a step depends on a person, replace it with an unattended method, verify it and continue. Recover from failures within authorized access. Hand off unresolved technical obstacles to another project thread and continue independent critical-path work. Preserve permissions, release checks and safety controls.

For the six-player proof, run the [automated online match](docs/production2/verification.md) against the published build. Keep evidence tied to its revision. Distinguish automated observations, agent judgments and unmeasured subjective qualities. Voluntary feedback can inform decisions but never gates progress.

## Critical path only

**Work outside the critical path is forbidden.** This applies to every contributor, agent, worktree and automation. It takes precedence over older plans, issue assignments, contribution prompts and backlog items.

Read [HANDOFF.md](HANDOFF.md) and the [approved release spec](docs/studio/spec.md) first. The milestone is one six-player project with a single entry and unanimous live Double-A and US$30 judgments. Follow the [current wave](docs/studio/schedule.md) and its prerequisites. Preserve the [generated Race](docs/production2/scoring.md) as its own mode.

**Two-player mode and local multiplayer are extras and are off the critical path.** This includes handoff, couch play, shared-keyboard layouts and local controller or seat setup. Each device follows its own racer. Rivals may move off screen. Leave existing extras in place. Do not develop, maintain, test, polish or remove them as separate tasks.

Before researching, claiming, delegating or starting work, name the specific milestone outcome that would be blocked without it. If the outcome can still be achieved and verified without the task, skip it. If work in progress fails this check, stop it and return to the blocker. Do not bundle incidental improvements with required changes. Reject out-of-scope work at review and before merge or release. Only an explicit change in user direction can change the scope.

Use `GTFM_Party` for the base game and `Chibinauts` for its visual extension. These are the only approved names. Chibinauts shares the six-player race and takes its distinct style from the reference art. Courier is a possible future mode only. Never turn a role, theme, scene or mode into a title or edition. Check player-facing copy, links and release descriptions against this rule.

For every task, research working solutions before designing a new one. Check the project and relevant primary sources, then reuse or adapt proven approaches. Invent a new approach only when a concrete requirement remains unmet. Keep the research proportional to the decision and carry the findings into the work.

## Hand off hard blockers and continue

**When a hard blocker prevents progress on a critical-path task, hand it off to another project thread and immediately continue with the next independent critical-path task.** A hard blocker means the current thread has no viable way to advance that task with the information, access or resources available.

Send the receiving thread the blocked outcome, evidence, attempts already made, affected files and shared interfaces, and what would prove the blocker is resolved. Record which thread owns the blocker. If another thread already owns it, send new evidence there. Avoid overlapping edits and keep the blocked task open until the result is verified.

Continue without waiting for a reply. If no independent task is known, investigate the six-player loop for the next demonstrated blocker. If the handoff cannot be delivered, report that explicitly and continue any available critical-path work.

## Design for six players in one shared world

Before proposing or implementing any feature, explain how it works with six active players. Keep each player's camera, typing and controls independent. Check what each sees, who owns a contested object, who gets credit and what happens when actions coincide.

For generated Race, Solo and Demo use the same generated bell or parcel objectives and two-second Ready. No maker, points, preset clock or manual race end in Race. Start all six together. Count up without a limit until first valid tick T. Admit all seats through 2T inclusive or end earlier when all finish. Record ties and misses. Preserve a nonexclusive exit, at least one possible finisher and independent personal solutions. Check seat, device and update order.

For Make & Race and boards follow [the six-player contract](docs/studio/spec.md#what-six-people-do). Use src/core/raceScores.ts with first valid ticks or null, including the last legal tick. Each finisher earns one per later or missing rival. The maker also gets one on success or −5 total on a miss, even if all miss. Rotate once per seat per cycle. Keep clocks, placements and accounting separate between modes.

Racers cannot climb. Jump requires a real walkable support underfoot at launch. Holding, tapping, turning into a steep surface, touching a corner, equipping an item or changing input devices cannot refresh it. Never add wall grip, a jump from edge grace or a vertical step correction. Flight needs a separate deliberate action and visible personal equipment. Preserve multiple legal solutions and reject one-item shortcuts. Keep [the single-jump regression](scripts/check-studio-single-jump.mjs) on the release path for every physics change.

When changing equipment, generated terrain, CPU choices, cameras or race feedback, follow the [Photo 1 race contract](docs/production2/photo-1.md). Check actual contacts, uses and landings across six seats. Keep a viable route without refills, automatic movement or a mandatory word. Keep private build replies with the submitting player. Show each racer's own progress and all six map positions even when only three leaders are framed. Retain the Photo 1 checks in the published match workflow.

Follow the [round map specification](docs/production2/round-maps.md) for races. Only the authority draws a fresh random seed when each round ends, including before a rematch, unless **Lock seed** is checked. Send the agreed seed to every peer. Keep room IDs, wall time and guest preferences out of course generation. Derive every new map feature, CPU placement and visual layer from the seed and environment constraints. Share geometry across drawing, collision, navigation and placement. Preserve old links when changing generation. Confirm that a focused seed edit survives refresh and Restart demo. Check the visible opening structures, obstacle order and destination across seeds. A changed seed, checksum, palette or small position change alone cannot prove a distinct layout. Never restore the fixed crag, pine, crag opening in fresh races. Extend the [per-layer and live checks](docs/production2/verification.md#round-maps) for each new feature.

Preserve the [generated race rules and HUD budgets](docs/production2/race-creation.md). Humans can keep creating by default, including past the CPU planning budget. Never use that budget to gate human requests, recovery advice or controls. Keep the cliff beyond unaided reach. Require a different accepted personal creation to affect traversal at each of the hill, lake and cliff. A shared route never transfers credit. Keep **Made**, **Used**, remaining tasks and the next action visible. Keep standings expandable during play and visible in Demo. Check real playfield clearance, keyboard access and the local racer when changing overlays. Retain the late-build, contested-flag and screen checks in the [release proof](docs/production2/verification.md).

Reuse existing systems only where they directly resolve a critical-path blocker. Local or two-player results cannot establish the multiplayer proof of concept.

For terrain, movement, word effects or course links, follow the [landscape contract](docs/production2/landscape.md). Fresh and restarted rounds use the current generator. Keep old geometry behind explicit versioned links. Use the real slope and local water bounds for drawing, contacts, placement, navigation and recovery. Never assume a bank height or a tower. Compare normalized silhouettes across the seed range. Changing a hash, palette or position alone proves no variety. Keep actual movement tests for multiple solutions, denied one-item shortcuts, shared chains and independent finishes or misses across all six seats. A new effect needs a relevant environmental response and a check for unintended credit. Confirm the release with the [online proof](docs/production2/verification.md).

Follow [issue 3](https://github.com/mcbradd/GTFM_Party/issues/3) and the [test-first schedule](docs/studio/schedule.md). Claim a bounded story in its own checkout, prove the expected failure, implement, verify independently and publish. Reuse valid isolated evidence only within its declared boundary. Keep rapid prototypes on focused tests, required workflows and public online proof. Run the full sweeps at the integrated slice, content freeze and release candidate. Historical staffing locks and paper votes do not gate this work.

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
