# GTFM_Party · Independent game design SWOT · Loop 01

**Changes required.** I would keep the proposed surfaces and scoring. I cannot sign off on the test of player choice yet.

Reviewed [spec v1](../spec-v1.md) at `0c52a0e771f9ff18e283fadfc67ece458993b909`, blob `d5dd6815d19e68287ba46ba69b0bc5ba16f30cb8`. I checked the archived evidence at `b868a2c` and production rules at `a8dddaf`. This is a design judgment before implementation. No candidate, holdout, live play or human preference was measured here.

The [six-player goal](../../../production2/product.md) is for the maker and five rivals to improvise on one course. Each racer should be able to see an opportunity, take it with their own controls and finish while five others keep racing. A maker who finishes last earns one point. A miss costs five. A shorter walk that loses eligibility can therefore cost at least six points under [the scoring rule](../../../../src/core/raceScores.ts).

## Strengths

- The existing [grip check](../../../../src/games/edition/airspace.ts#L38-L57) accepts both piers. The [current aim](../../../../src/games/edition/party.ts#L624-L633) favors the right even at the left grip. Equal marks and a local cue address a real contradiction without giving the first arrival exclusive access.
- [Paired probes](../qa/README.md) found a practical advantage. For 470 left users finishing both ways, the new approach saved 38.48 ticks on average. A separate drop and walk recovered three persistent misses without changing the five rivals' outcomes in those long trials. Keep both remedies tied to actual use.

## Weaknesses

1. **A split can be cosmetic** (lines 53–56). In the pilot 198 of 576 races had close finishers on opposite supports, yet the original count of distinct close routes stayed at 522. A seeded steering target followed by six straight climbs can deliver that split even if following the cue never helps an individual beat a rival. A scripted crossover demonstrates freedom of movement. It says little about why someone would choose a side.
2. **The player and CPU get different advice when it matters most** (lines 31, 38, 54). P1 lost a finish twice with unrestricted nearest after another racer's line and a personal pole. A guarded CPU can pass both regressions just by taking the old right route. The player following the nearer grip can still reach the flag at two uses. None of the three persistent recovery probes was a missed maker in that long sample.
3. **The last input can invalidate good advice** (lines 30–32, 45). Holding sideways while entering the marked band and pressing Up fails the neutral-direction condition in [ascend](../../../../src/games/edition/river.ts#L3913-L3938). At the other end, one Down press does not promise three drops. An extra press on the roof can [drop through the roof itself](../../../../src/games/edition/river.ts#L4279-L4297).

## Opportunities for the next draft

Require these three focused demonstrations alongside the existing panel, using normal inputs in one shared field with five active rivals. Reuse discovery cases and the existing HUD reader. No new geometry, incentive or broad testing program is needed.

1. **Show a consequence in each direction.** From paired six-racer traces, identify a left-favoring landing and a right-favoring landing. For each, hold the focal seat, maker, approach, gear, credit, timing and rival policies fixed through the decision. Compare taking each legal pier. Record first supported landing after chalk, finish tick, strict opponents beaten and all misses. Show that the nearby choice can save finish time in both examples and change a strictly earned place in at least one. A launch abandoned before landing cannot establish this. Keep the panel metric separate. Limit the claim to competitive approaches if the later climbs remain interchangeable.
2. **Test the exposed player path.** Retain both CPU checks. Also replay 187409 and 41795 with P1 following the actual player advice after line then pole. Record the suggested side, actual first chalk grip, personal count at the roof, effective item and finish. Exercise the nearer left route explicitly if needed. Require the original 45-second finishes to remain attainable this way. Include a maker following the same low-credit recovery under ordinary controls in a six-seat case. Verify the maker's earned result and all rival ticks. Do not give the maker a special rule.
3. **Make the instructions executable.** Show a stop cue while sideways input would block takeoff, then the fresh Up action when legal. Test crossing the band while steering, releasing, launching and landing with Up held. On a recovery from the top, cue a fresh Down on each supported upper ledge, clear it on the roof and name a usable action there. Drive this sequence from the displayed prompts without hidden coordinates. Verify one dose per launch, no extra drop and a genuine third use. With exhausted options or a replaced tool, require an honest count and no futile drop loop.

## Threats

The [online match reader](../../../../scripts/online-match.mjs#L411-L501) already releases movement for a chalk prompt and confirms a chalk climb. It can pass while masking the moving-input error and never identifying the pier. Keep its coverage and attach focused evidence of the local prompts and actual outcomes to the served revision. Report observed route use separately from claims about enjoyment or perceived fairness. Leave the displaced bag case in its recorded follow-up.
