# Initial 01 · A shared landing with two competitive ways up

## Decision and scope

Give the maker and five rivals enough room to reach either real pier after their first ascent. On two turns the upper tower stands directly over its original supports. On four turns it stands farther right. A straight arrival near the right wall can keep its short continuation on the first layout. On the shifted layouts a central arrival can reach either wall. All six can approach and finish together. No reservation, queue or shared control is introduced.

Change the **initial generated level** for new games. Preserve the common start, water, log, bluff, opening objectives, independent word use, shared lines, score and three final ledges. Preserve all six available upper rises. Of 756 [discovery](findings.md) entrants, 123 used five funded chalk transfers and 633 used six. The observed variety comes from different approaches and winners across turns. No CPU changed sides between confirmed transfers. The study cannot establish repeated decisions at every storey or player enjoyment.

Use only stock six-CPU **Demo** for gameplay comparisons. No editing or player building phase. Retain the automatic start templates and in-race words. Do not change a CPU decision, aim, lane assignment, gear choice, input, timer, scoring or movement rule. Preserve the camera, controls and HUD policy. The one display correction below reads the real wall location for the existing action. The online match is a separate release check.

## Build the selected rotation

Use one pure calculation from profile `s` in [terrain](../../../src/games/edition/terrain.ts) and [shelf generation](../../../src/games/edition/collapse.ts). For new extended courses set `d = [0, 92, 116][(floor(s / 6) + s) mod 3]` without consuming a random draw. In a fresh match this index is the room plus the zero-based turn, modulo three. Every match offers two of each alignment, once after each ground order.

1. Widen only the first viaduct deck from 368 to 608. Keep its bearing at x 2978 and top at y −1 for the usual bank y 320 and mill x 2760. Its walkable ends become 2674 and 3282. Preserve the underlying arch, footing, bank access and opening. Keep other generated shelves and sockets intact.
2. Shift the five higher viaducts and their bearings, mill roof and bearing, all three final ledges and flag horizontally by `d`. Retain all heights, widths, thicknesses and support types. Keep `terrain.mill`, entrance, rendezvous, shared ground and launch points unchanged. Do not stack a diagnostic transformation on the implementation.
3. Use the same geometry in standing contacts, neutral anchor resolution, wall reach, line casts and drawing. At +116 the entire second bearing x 2914–3274 fits with eight units to spare on the right. The last grip band ends at 3240. Verify all three displacements, all consecutive loaded surfaces, actual nearby shelf clearance, sky and arch openings, common fall plane and complete roof support for the final ledges.

| Displacement | Upper axis | Left grip | Right grip |
| --- | ---: | ---: | ---: |
| 0 | 2978 | 2846 | 3110 |
| +92 | 3070 | 2938 | 3202 |
| +116 | 3094 | 2962 | 3226 |

These centers use the [real grip test](../../../src/games/edition/airspace.ts) and its 14-unit tolerance. Verify both faces from each **elevated** takeoff with a funded launch, valid grip and actual target landing. At the bank compare both bands to the corresponding original profile. The log in profile 11 already covers x 2826–2958. Do not require a nonexistent left launch there or open a shortcut through that solid. Keep both previously available faces wherever the original course allowed them. Preserve independent use credit, legal airborne approach, release, drop, recovery and contested creations. No free dose, new item or duplicate credit.

## Honor the physical wall in the existing display

The [programming review](reviews/programmer-v1.md) identified a stale fallback distance for personal climbing gear. In [party.ts](../../../src/games/edition/party.ts), keep `ascentRoute` and **all CPU targets** unchanged. Only where the existing player display would give a mill distance for a wall tool on a shifted viaduct, resolve its target from the current floor, actual next bearing and usable grips. Use the existing anchor and contact checks. On a legal grip show the existing climb action without sending the player away or printing a zero-distance arrow. Outside the bands, point to a real available grip. If none can be resolved, keep the existing movement or footing advice without a false target. Preserve current priorities for rope, chalk, supply, cargo, recovery, typing and release. No extra prompt, new language, steering, claim or simulation state change.

Check the fallback independently of Demo, which hides it. On the +116 first landing a grounded racer holding a climbing harness with no pending task or rope can use the neutral grip at x 3226 or x 2962. At x 3110 the same wall action must fail without granting height or credit. A displayed distance there must lead to a real band. Verify the corresponding +92 centers, the unshifted layout and original bank behavior. Check through the shared geometry and existing display path without changing Demo competitors.

## Read the junction in motion

Keep the original arch opening and its two legs. The [art review](reviews/artist-v1.md) found that the lower right head ends at x 3143.9 while the +116 right leg sits at 3187–3241. Make the existing **48-unit slab read as a continuous beam** distributing both upper feet into the lower arch. Preserve a single bright walkable edge and the real outer ends. If needed, strengthen the dark fascia inside the existing solid. Do not invent a ledge, climbable surface, opening or collision box. The arrival notches stay at x 2846 and 3110. Chalk strokes belong on the actual outgoing grips. Keep clear floor between them. At +116 the incoming right notch at 3110 must not look like a continuation of that wall.

Retain native captures from real, unedited, untimed Demo play on desktop and a narrow supported phone. For **each alignment** show approach, crowded arrival and first transfer. Include both slab ends, feet, opening, the 222-unit-deep viaduct head, roof and flag as the view climbs. This head is masonry. No dial is needed. Inspect adjacent frames when characters, ropes or normal cropping briefly hide the junction. The approach and departure geometry must read during play, including the outer edge under the longest overhang. Keep normal framing and HUD. Reject a misleading grip, floating overhang, clipped objective or hidden landing edge. Do not rely on an empty post-race view.

## Preserve the world in every link

Emit `#race=7.` for new geometry. Keep the five-field payload with its seed, marker or parcel index, ordered pieces, switch requirement and snack count. Preserve [validation](../../../src/games/edition/raceLink.ts), placement limits, older word migrations and ownership checks. Versions 4–6 still construct the old deck and unshifted tower. Preserve that generation when reopening, displaying, copying and remixing. When legacy names normalize to current piece names, serialize the old geometry as version 6.

Carry generation into world construction before collision bodies exist. A matching numeric seed with a different generation needs a fresh world. Cover standalone load, same-seed reload, saved round, match review, copied and remixed links, Demo templates, online preview, acceptance and shared start. Preserve rejection of malformed or mismatched links. Check generation as well as agreement across peers. A shared wrong version is still a failure.

Use profile 0 with a free parcel at (3230, 0). It clears the old first deck ending at x 3162 and overlaps the widened one. Require acceptance only on the old geometry. Alternate old and v7 for the same profile, reopen a valid v7 example and verify the actual deck, marker and generation of copied links. Leave unrelated saves and local extras alone.

## Freeze the test before fresh play

The [design review](reviews/designer-v1.md) found that both sides supplied firsts within 3/21 original matches and 21/21 on rotation. It also found 43/126 rounds with every contestant later. Of 30 new close splits, seven belonged to these slower rounds and missed the original cutoff. Steering tools took 74 of 126 first shares from 291 starts. The following guardrails address these risks. These are practical design decisions for this experiment.

### Verify the built candidate

Launch fresh pages with original countdown, automatic templates and advance, shared items, both timers off and ordinary draft cadence. Use the candidate directly with the observer’s `control` path. Repeat the 21 [discovery rooms](protocol.md). Match `rotation` on generated coordinates, openings, per-seat speeds, drafts, real routes, credits, finish ticks, points and six cumulative totals, allowing the intended generation tag. Check the two supported faces and bank exclusions independently. Retain the original safe log in 2065 round 6. Reproduce the large delays in 2065 round 5 P6, 32572 rounds 2 P3 and 3 P6, and 9197 round 6 P5. Inspect 13680 rounds 3 and 6. In round 6 P3 reached the left route at finish tick 4327, precisely the new cutoff and outside the old 4294 cutoff. No place changed. Compare with width alone, which gave 70 close splits and no rounds where everyone slowed.

### Measure the paired effect

Freeze the implementation before opening six fresh blocks, **42 independent rooms** and **252 scheduled opportunities**. Pair with `b2eb26d` using the same seeds. Keep all turns and seats of a room together. Use [the original protocol](protocol.md) and 2,500 paired whole-room bootstrap draws within the seven residue classes. On unresolved rounds retain the observed prefix. Never advance or grant points for an interrupted observation. Identify unplayed opportunities and inspect extended runs separately. Do not pool alternative arms, rematches or clocks.

**Primary.** Count a scheduled opportunity once when opposite-pier finishers are both within 120 ticks of first. Use the [same classifier](../../../scripts/level-study/piers.mjs) on both versions. It inspects the first funded post-launch chalk attempt and requires actual grip, neutral anchor and confirmed target landing. A failed first attempt cannot be replaced with a better later one. Require at least **+5 percentage points** of all scheduled rounds on fresh rooms, a paired 95% interval excluding zero and corroborating discovery direction. A round with no observed qualifying pair contributes no success. Report matched completed rounds separately.

**Pace and routes.** Also require **+5 percentage points** on matched completed rounds using the original winner’s finish plus 120 ticks in both builds. Report gained and lost splits under both cutoffs, rounds where all six slowed, first-to-second gap, first-to-last wait, ties, water/tool sequences, slower entrants and the complete-match share with a first or shared first from each pier. Keep median first and last times each within +5% on matched completed rounds. Require at least 20% of verified users on each side and a narrower absolute gap in fractional first shares. Examine every new censor, persistent block, failed input, new systematic rejection and individual delay of 360 ticks or more. Reject improvements from artificial ties, lost access, stalled rivals or flattened challenge. A small timing change alone is permissible.

**Tool and seat balance.** Freeze three families by actual first ascent. Steering includes flap, lift, vault and fan. Straight includes step, spring, bounce and thrust. Lines include personal and borrowed lines. Report missing or other launches separately. For each family and displacement report starts, fractional firsts, strict opponents beaten without the maker adjustment and finishes within 120 ticks of first. Also follow the original entrants in paired races even if ownership, gear or first launch changes. Report each matched seat and maker within each displacement because the CPU route formula and the rotation share a modulo-three component. Inspect repeated losses tied to a particular seat or tool, including under 30 WPM.

Reject the rotation if any family takes at least two thirds of all first shares, any family takes less than one tenth, or the close-finish rate of any original family’s matched entrants drops more than five percentage points across the rotation. Count a tied winner’s share as one divided by the number tied, without changing game points. Apply the share limits to all observed winning rounds and close rates to matched completed rounds. A steering majority in every block must be disclosed even if it passes. Concentration on one alignment can be useful if the other alignments keep alternatives competitive. Reject a repeatable loss of playable access even below these numerical bounds.

## Release order

1. Require independent game designer, programmer and artist agreement on this same revision before implementation. Preserve all three v1 SWOTs and these dispositions for rereview.
2. Before publication, complete implementation, focused geometry and compatibility checks, actual render evidence, paired comparison and the required pre-release checks. Retain adverse attempts. Investigate ambiguous results under the registered expansion rule. Keep a failed treatment offline.
3. After deployment verify the served revision, the [unattended online six-client match](../../production2/verification.md), actual hosted Demo and both generations of links. Confirm the intended v7 prefix before decoding **and** the new geometry on every applicable peer. Keep failures open until resolved. Record limitations and compare with every prior in-scope loop before continuing.
