# GTFM_Party · Initial 01 · Independent game design SWOT

**Changes required before implementation.** The three alignments deserve a trial. The adoption criteria can still reward a new advantage for steering equipment and a slower field. Settle how to judge those risks before opening fresh rooms.

Reviewed [spec v1](../spec-v1.md) at `c7e1945`, blob `a98124cf6f1014c05ff663d8da708547c1ff7b8d`, [findings](../findings.md) at `dbdf4e3` and [QA](../qa/README.md) at `d9ed7d1`. I independently grouped the existing 21 discovery rooms in the control, landing and rotation records for `b2eb26d`. I used the first actual ascent, first funded and landed pier, fractional firsts and actual finish ticks. All six CPUs used ordinary untimed Demo play. No build phase, forced actions, new timer or fresh data.

## Strengths

- **Variation within one match.** Both piers supplied a first or tied first somewhere in the six turns of 3/21 original matches, 7/21 with width alone and 21/21 with rotation. This is stronger evidence of repeat variety than the pooled 77–49 split. The [opening and final template](../../../../src/games/edition/cpuCourses.ts) repeats, but the rotation gives those two turns different alignments.
- All 756 rotation entrants finished. Keeping the original bank foot and log protects actual grips and avoids the demonstrated displaced-log stall. Different generated approaches can change places without assigning a tool or modifying the scoreboard.

## Weaknesses

**D1 · The winning launch family changes (lines 5, 23 and 41).** The four tools receiving [normal lane steering](../../../../src/games/edition/party.ts#L3223-L3236) are flap, lift, vault and fan. In rotation they earned 24, 24 and 26 of the 42 first shares per block. That is 74/126 firsts on 291/756 starts, up from 37/126 on 292 starts. This family meets the [observational dominance criterion](../protocol.md#discovery-and-decisions). With +92 and +116 together it took 59.5 of 84 firsts. All 245 step, spring, bounce and thrust starts still used the right pier. Their aggregate first shares fell from 70 to 32.5, though 177 still finished within one second. This may be a useful trade, but “no material loss” leaves it undecided.

**D2 · The moving cutoff inflates the apparent gain (lines 39–41).** All six finished later in 43/126 rotation rounds. Seven of the 30 newly close splits were among these and failed the original cutoff. In room 13680 round 6 every racer kept the same strict place. P3 switched left and finished at 4327, outside the original cutoff of 4294 but exactly at the new cutoff. Across all rooms rotation still improved the original-cutoff count from 60 to 73. Width alone reached 70 with zero rounds where all six slowed. A single extra original-cutoff success on 252 fresh rounds would satisfy the current secondary condition.

## Opportunities for the revision

1. **D1.** Freeze three groups by first ascent, treating steerable tools, straight tools and lines separately. Report actual starts, fractional firsts, strict beats and close finishes by family and alignment. Check the same baseline entrants even when line use or ownership changes. Before fresh play, define when new dominance disqualifies rotation. For example, require each family to retain close finishes and earned firsts across the match sample, and reject repeated steering dominance if either alternative loses competitive access across the rotation. Report the share of complete matches with firsts from both piers, keeping censored matches explicit. Compare paired seat changes within each displacement. The [route formula](../../../../src/games/edition/party.ts#L3032) modulo three equals seat plus the displacement index modulo three. Equal turns per alignment alone cannot exclude a seat effect.
2. **D2.** Retain the registered primary. Give its existing original-winner cutoff guard practical weight, for example require the same five-point gain there on matched rounds. Keep all scheduled opportunities in the primary. Report how many gained and lost splits survive both cutoffs, how often all six slow, and what happens to first-to-last wait and slower entrants. Review 13680 rounds 3 and 6 alongside the largest delays. Use the existing width-only evidence to explain the extra pacing cost. No new bot policy or study duration is needed.

## Threats and claim limits

The [CPU commits to one valid side](../../../../src/games/edition/millRoute.ts#L108-L132). No rotation entrant switched sides between confirmed chalk transfers. The observed variation concerns which launch and pier win across turns. It does not establish repeated creative decisions on each floor or strategic equilibrium. Correct “six stages of chalk climbing” to describe the available rises. Of 756 rotation starts, 123 used five funded transfers and 633 used six. Keep the default Demo and public six-client checks distinct. Enjoyment remains unmeasured.
