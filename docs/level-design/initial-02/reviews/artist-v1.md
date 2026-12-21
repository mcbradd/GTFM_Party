# Initial 02 · Game artist review of v1

**Changes required in [v1](../spec-v1.md), lines 18–20.** Reviewed `80b4eeb`, blob `8a268163705dc6dc691f9d6a9617156a038e13b9`. I support the geometry trial. Two distinct plank placements need separate visual checks.

## Strengths

Keeping the water boundary at x340 gives all six racers the same visible takeoff. [QA](../qa/README.md) at `a886cc3` and the [replay](../replay.md) at `5aa4b81` show P1, P4 and P5 recovering footing without a jump press. A plain raised bank communicates that footing. No spring effect or action prompt is warranted.

## Weaknesses

[Millwater](../../../../src/games/edition/millwater.ts) paints the bank first. [drawPlatform](../../../../src/chibinauts/art/world.ts) leaves a bright strip extending six units below y320. A separate 16-unit block ending at y320 leaves that lower stripe exposed. It could read as a loose prop on an uninterrupted flat floor.

Explicitly allow the rock treatment to suppress the buried strip across its bearing only. Require a single bright top at y304, a joined face into the quay and the original y320 edge elsewhere. Keep the short bank surface beside the crate intact.

## Opportunities

Use known [trial records](../evidence/trials.jsonl.gz) for native phone and desktop sequences. Room 19855 turn 5 has a bare step with three arrivals between ticks 203 and 261. Room 4288 turn 2 has a flat bank without a span. Keep stock untimed Demo play, natural drafts and usual framing.

## Threats

A single “live span” check can miss either failure. Require both cases below, comparing the visible edges with projected placement before and after racer overlap.

* **48116 turn 5.** At tick 306 the plank begins at x356.20 with its top level with the rock. Preserve visible separation across the 16.20-unit opening when uncovered. No painted connection across water.
* **29968 turn 1.** At tick 168 the plank starts at x302, seated on y304 with its own top at y288. Keep the contact clear, the exposed 22-unit approach and the actual walking height visible.

These are acceptance conditions. The existing stalled control image cannot establish how the new landing reads in play.
