# GTFM_Party · Loop 03 · Independent game design SWOT

**Changes required.** The critical outcome is six racers reading a maker's raised placement in time to choose a route, keep control and earn a finish. A successful CPU correction leaves that player decision unproven.

Reviewed [spec v1](../spec-v1.md) at `deedb1abc8e7941415e5ad75710efc04b0b0da44`, blob `d11263330c9874963da12042fa206349461d1d28`, against game `161b435`, [discovery](../findings.md), [post-launch controls](../rising.md) and [QA](../qa/README.md) at `82fe59c`. This is a pre-implementation review. I did not inspect candidate or unseen results.

## Strengths

- The edit must reverse which path pays off on one course, with an earned place difference and a maker finish. This is stronger than a pickup count. On 161500 the fan reached chalk two ticks earlier when steered left but finished 13 ticks later.
- Keep the approach, rival claims and first launch intact. Changing the whole approach cost 971 finishes in the mixed field despite a large net gain. The later 24-room test isolated a more promising opportunity. Its 396 extra finishes were on raised diagnostic courses. The ordinary and prior challenges gained none in that test.

## Weaknesses

**D1 · A safe CPU correction can drop a player (lines 25–26, 36–37, 45).** With a vertical step axis and clear space, [lateral speed](../../../../src/games/edition/river.ts#L4003) of 280 at 120 Hz covers about 16 units in seven ticks and exceeds the [24-unit support limit](../../../../src/games/edition/river.ts#L3896-L3911) in eleven. A player who sees “release” at 16 has only about four steps of margin before detaching. The [normal online delay](../../../../src/games/edition/party.ts#L1319-L1322) alone is ten steps. A successful bounce and a missed input window on another tool could satisfy the current demonstration.

**D2 · Moving the bag cannot demonstrate a rider's way out (lines 27, 44–46).** The line test permits a maker edit to stand in for a rider choice. Of 204 unsupplied line riders in the post-launch test, 156 used another racer's line. A [nearby line takes priority at the bank](../../../../src/games/edition/river.ts#L4192-L4215). Merely equipping a fan may still put the player on that line. On 91918 and 185536 all 72 starts per course missed. A warning and a recorded miss alone do not establish a usable alternative.

**D3 · A narrow release needs evidence of what changed for a player (lines 44–51).** A skilled script could already steer in the published game. Both paths might reverse on both versions. Recovering all 139 observed steerable misses among 37,224 prior-recipe starts would add only 0.37 percentage points with everything else fixed. That calculation illustrates the scale on observed cases only. A result below two points is plausible enough to define the separate release decision now.

## Opportunities for revision

1. **D1.** Add a step case to the delayed guest check. Use an offset where steering looks useful, hold the indicated direction until a displayed correction can take effect, and include the missed 12-step window. Verify the real axis distance and supported landing. Where release cannot reliably arrive in time, give alignment advice before launch and neutral or location alone in flight. Preserve every requested input.
2. **D2.** On one unchanged course compare taking a rival's existing line with a deliberate pre-press adjustment under visible guidance. Show the actual chosen line or personal tool, a miss versus a receipt, funded climb and a valid finish with three personal uses on the successful branch. Keep the same five active rival policies. Try a stalled case first. If it remains unresolved, report it and demonstrate the decision on a reachable shared-line case. No need to redesign ropes or cure every diagnostic wipeout.
3. **D3.** Reuse a focal run for a matched player comparison against `161b435`. Freeze the visible-input policy, including its fallback when guidance is absent, before running it. Match gear, stance, maker, rival policies and input timing through the first changed display. For a below-threshold release require a specific new instruction that the player can act on in time and follow to an improved valid finish or earned place. Keep all safety checks. If only CPU behavior improves, report that limit. Keep the signed primary and [two-loop stopping rule](../protocol.md#comparison-and-exhaustion) independent of that decision.

## Threats

A rival's late rope can change the effective action after a player has already queued Up. Preserve the real press and log the actual outcome. Do not claim that a warning arriving afterward could avert the miss. Distinguish a narrow demonstrated benefit from a practical panel gain. Neither one negative loop nor an all-line stall establishes exhaustion of the remaining tactics.
