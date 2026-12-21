# GTFM_Party · Independent game programmer review · Loop 02 v1

**Changes required before implementation.** For #3 each racer must be able to act on the same physical bag, with independent receipts and consistent first finishes across devices.

I reviewed [spec v1](../spec-v1.md) at `75166d061995adbe6f8887887d13d94f83264d00`, blob `7969879639f5ed76e1321c9088f5cfe9c8b73860`, against game `6515e70`, the [findings](../findings.md), [QA](../qa/README.md) at `7210309` and selected raw traces. This assessment covers a proposal. No candidate or published build was tested.

## Strengths

* One shared prop with six independent `usedPickups` sets matches `river.ts:4728–4743`. A real layer match and one-unit collider tolerance already handle simultaneous receipt. The ordinary 192467 trace shows P2 missed despite creating the bag. On 280874 P6 started a line at tick 2260, received six doses at 2262 and finished at 4022. Taking the launch can be correct.
* Keeping placement and generation intact preserves the maker's opportunity to change the race. The eight legal recipes and ordinary panels answer different questions. Reusing the established release and replay checks is appropriate.

## Weaknesses

**P1 · The release forecast can describe a different racer** (lines 15, 34, 44). `party.ts::cpuTarget` normally aims at mill + 320 before pickup. The existing non-grip player hint in `ascentRoute` targets mill + 298. Consider an unobstructed early-log field and raised chalk at (3100, 237). At y 264, the CPU samples x 3070 and 3090 can both touch. A straight step launch from the suggested x 3058 is 42 units away horizontally. The capsule radius 14, bag half-width 18 and contact tolerance 1 permit at most 33. This is a geometric counterexample, pending in-game confirmation.

Use the nominal band for a maker reference or CPU forecast. For personal advice evaluate the actual or explicitly advised departure position, available tool or line, clearance and direction. When uncertain give location alone. Reproduce the offset with ordinary player controls on a legal layout. Check both the miss and a correctly aligned launch. Keep the marker honest when a line arrives or the player releases at another position.

**P2 · Claim status and receipt are independent** (lines 23, 31–36, 48). A rival can win the word while the local request is pending. A refusal must leave the actual shared supply discoverable when typing ends. Keep any conflict notice. A creator-only race build must never become a rival's destination. Check which prop is eligible per seat, its identity and whether it was already used. Compare first receipt tick, source, doses and assists separately.

## Opportunities

For P2, observe accepted builds **before** generating the next movement input on every peer. On 192467 P2 submitted at 1920 and launched at 1921, the first observed step with the new prop. Waiting for a render or the post-physics observer loses the decision. In the contested replay, let the failed claimant collect the winner's shared bag. Compare pursuit state, input edges and contact before guest results overwrite. Keep the existing post-physics pickup branch authoritative even for a launch and receipt on one tick.

## Threats

**P3 · False progress can make a detour endless** (lines 42–48). `terrain.jumpAhead` sees generated solids only. A placed stone is a prop. Repeated jumps can change distance or briefly lose footing at the same obstruction. Check the actual solid colliders and supported return path, excluding sensors and the selected object's old position during a preview. A horizontal contact prediction behind a wall cannot justify an action.

Define a finite total pursuit bound per racer and bag in shared ticks, plus a clear exhaustion rule. A bounce, unchanged landing or redraw must not restart it. Preserve ordinary launch and drafting when exhausted. Demonstrate a reachable far-side stone and an unreachable bag on the same layer, with an available launch, five active rivals and different host/guest render cadences. Record attempted inputs, time to resume, and any repeat engagement. Confirm no unintended neutral tool release during a directional jump.

These corrections concern guidance, input sequencing and evidence. No change to contacts, terrain, scoring or packet format is necessary.
