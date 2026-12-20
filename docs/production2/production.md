# GTFM_Party • Proof of concept plan

[Issue #3](https://github.com/mcbradd/GTFM_Party/issues/3) · [Game spec](product.md) · [Release and debugging](verification.md)

## Critical path

[Critical-path work only](../../AGENTS.md#critical-path-only) is mandatory. **Two-player mode and local multiplayer are excluded.** Do not allocate time to them, even in parallel. Each player has an independent camera in the shared world. Sharing a device is optional and outside this milestone.

The proof requires six independent online clients to join the same match, take turns creating challenges with words and objects, compete simultaneously on the same course and clock, and agree on individual results and the next maker through six rounds. Verify this unattended against the public build. CPU fill and single-browser demonstrations cannot establish online agreement.

Before selecting a task, identify what currently prevents the group from completing or evaluating that loop. Work only on a necessary step to remove that blocker. If none is established, investigate the core loop before scheduling changes. Apply the same rule to verification and delivery.

## Work in order

| Cut | Ship on the same public URL | What to learn from play |
| --- | --- | --- |
| 1. Cross | Player camera, run and jump, gravity, solid plank, free placement, flag and instant reset. Start with crude shapes. | Can someone make the first crossing without being told where to click? |
| 2. Improvise | Add a crate and change one property at a time. Add water motion, bounce, word combinations and editing in place. Try players’ own phrases beyond the examples. Use shared properties and specific exceptions from [the language research](language.md). Ship each necessary change separately. | Does someone try a second route by choice? What did they expect a word to do? |
| 3. Interfere | Six players share one course and clock with individual cameras. Give each player independent control and finish credit. Rotate the maker and score against five rivals. | Can everyone read the race and act at once? Can the maker's invention backfire? Does the group want another round? |

Build on the six couriers and individual finishes in the shared crossing. Reuse Classic's match and seat systems where applicable. Consult the [scoring baseline and timing evidence](scoring.md) when changing movement, input, objects or the clock. Bring objects into the shared round with clear ownership and attribution. Avoid dependencies on the handoff mode's single courier, target or global win state.

When an outcome is unclear, compare automated strategies and have agents independently assess the available cues. Use observed failures to select the next change. If one object wins every time, change its tradeoff or the terrain. Only add an interaction if its absence blocks the proof.

## How to work

One implementer owns the current cut under #3, including the entry point. Use `src/games/edition/`, `src/main.ts` and the smallest necessary UI changes. Reuse working code where it shortens the path. Share only the phrase, body properties, starting scene and finish result needed by the current interaction. No prerequisite framework or migration.

Use the local dev server for immediate feedback. Make one player-visible change, commit and push it live. Give the player the link and one thing to try. Expect minutes between small adjustments. If a change starts growing, cut it back to the first visible effect. Use a short observation from play to choose the next change. Skip status paperwork.

Stop the old work queues, including W003, qualification fixtures, staffing approvals, contract reviews, commercial evaluations and sample gates. Preserve earlier work. Do not schedule parallel content or polish while the core idea is uncertain.

## What would demonstrate the concept?

Use the [unattended online match](verification.md) to establish maker rotation, simultaneous competition, independent objective credit, scoring and rematch. Compare strategies on word-built courses. Record when a combined property changes the action required, which alternatives work and when a maker's own plan backfires. Independently derive points from the observed finishes.

Use reproducible multiplayer evidence to decide what belongs in a vertical slice. Evaluate readability and replay potential through independent agent critique. Never wait for human participation. A scripted rematch shows that replay works. Enjoyment and purchase intent remain judgments. The final quality decision still requires all ten stakeholder agents to review the playable build.

[Pre-pivot archive](https://github.com/mcbradd/GTFM_Party/blob/8cb846300122133b1f04493228a928b7b6470d6a/docs/production2/production.md) · Historical reference only.
