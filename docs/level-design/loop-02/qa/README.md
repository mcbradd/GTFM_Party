# Independent checks for shared supply access

[Protocol](../protocol.md) · [Browser and race evidence](preflight.json) · [QA runners](../../../../scripts/level-qa2/)

The six-player test needs the maker and five rivals to have access to the same supply. These checks distinguish the claim, each racer's physical receipt, any eventual use and the first valid finish. They use the game source from `6515e70`. The steering diagnostic and pilot checks are separate from the timed discovery sample.

## Can all six reach the displaced bag?

In profile 103175, block 1, P1 as maker, P3 successfully submitted climbing chalk at tick 1962. The bag appeared at x 3107.721. The six closest signed gaps to the collider were 3.539, 2.337, 2.548, 2.856, 2.021 and 1.789. Contact requires at most one unit of separation on the same layer. Nobody received any doses. All six missed in 45 seconds and P1 scored −5.

The initial plan was to test the same racing inputs with a brief change when an eligible racer reached the usual departure point. Use horizontal controls toward the existing bag, withhold Up and return to normal decisions at contact. Test each seat alone, complementary groups and the whole field. Success required actual contact, three personal uses and a finish for a previously stranded racer. Full recovery required all six in the same race. No bodies, deadlines, word permissions or physics were changed.

| Who steered toward the bag | Contact | Finished | P1 score |
| --- | ---: | ---: | ---: |
| None | 0/6 | 0/6 | −5 |
| P1 alone | 1/6 | 1/6 | 6 |
| P2, P3, P4, P5 or P6 alone, one race each | 1/6 each | 1/6 each | −5 each |
| P1, P3 and P5 | 3/6 | 3/6 | 5 |
| P2, P4 and P6 | 3/6 | 3/6 | −5 |
| All six | 6/6 | 6/6 | 4 |

Only nominated racers finished. P1 took two rightward input ticks, each other seat one. In the all-six run the contact ticks were 2114, 1964, 1963, 2552, 2352 and 2165. Finishes were 3879, 3733, 3861, 4316, 4221 and 3958. P4 used five doses after opening with P5’s line. Every other seat used six. P3’s claim supplied all six racers including P3.

After those ten runs, two additional controls matched the number of intervened ticks per seat while withholding Up. Neutral input and walking away each gave zero contacts and zero finishes. This isolates the effect of steering toward the supply on that course. A short pause alone did not help. The runner used the simulation's actual bag position and ordinary CPU movement controls. This establishes physical reach. It does not measure what a person sees, how long they take or how often such a bag occurs.

## Host fidelity and maker legality

* The unmodified local build raced a real-time Demo in randomly assigned room 16374. The accelerated stock host reproduced the six original layouts, all 36 finish ticks or misses, each score and all cumulative totals. This is a local fidelity check. Published client verification is separate.
* On profile 271325, the last log ends at x 3048. The game rejected an 82-wide umbrella centered at 3048 or 3080. A center at 3090 cleared it. The corrected generator sets a minimum of 42 units beyond the log. The actual preview validator accepted 2,688 requests, covering all 42 family and width combinations, eight recipes and eight arms. The requests include 877 distinct course links. Acceptance checks the layout and claims. It does not guarantee physical access.
* The pilot's journal, scores, contacts and timing checked out across 528 races. An additional observer ran inside the chalk collision branch on pilot profiles 103175, 187409 and 41795. All 168 replayed races matched the original gameplay fields exactly. It witnessed 810 receipts within tolerance, then 4,551 funded chalk ascents. The largest signed gap at a receipt was 0.989. Two supplemental fixtures at 103175 and 271325 added 192 races across the eight arms, including a raised supply and the maximum-width creek. These are separate executions, not independent samples of player outcomes.
* The first QA observer draft discarded the maker transform when returning from non-party modules. The layout equality check caught the missing pieces. The corrected observer preserves every transformed module. An extra carriage return on the instrument's final blank line in the simulator checkout accounts for its different raw digest. The terminal auditor verifies that exact byte difference against Git.

## Terminal audit

The [raw journal audit](terminal.json) passed on the final 455 profiles. Adding the union of recorded racing intervals gave 3,607.901 active seconds in 3,631.722 seconds elapsed. The replayed seed draw reproduced every room, profile and recipe after the 641 exclusions. Each of the 277 triggered profiles had its hypothesis recorded after the initial observations and before the five intervention arms began. The audit checked every compressed file's digest, ordered event boundaries, course contents, control assignments, deposits of six doses, consumption, personal credit, points and totals. It counts recorded verdicts. The method review independently evaluates the hypotheses.

The 33,000 races contained 198,000 starts, 148,925 receipts, 845,714 chalk ascents and 141,651 finishes. Every finisher used chalk at least once in this sample. That observation alone cannot make chalk a game rule. The scorer handled 989 tied pairs and three finishes at tick 5400. In 4,897 races the host ended a frame one simulation step after the last finish. Scores matched the actual finish ticks throughout.

| 5,460 races per condition | Finishes out of 32,760 | Maker finishes | Races with no finish |
| --- | ---: | ---: | ---: |
| Original maker layout and normal approach | 31,114 | 5,200 | 1 |
| Added supply or umbrella and stone, normal approach | 13,645 | 2,255 | 2,309 |
| Same generated layout with competing approaches | 25,257 | 4,198 | 0 |

The same-layout contrast captures the combined effects of multiple competing CPU choices. The engineered layouts expose a handling problem frequently by design. Their failure rate cannot be projected onto ordinary generated layouts.

The one original-layout wipeout was profile 192467, block 0, P1 as maker. P1's umbrella was accepted at tick 1884 and remained at x 3048.111 after use. P2's chalk was accepted at 1920 at x 3108.111. P2 launched on the next step. All six launched from around x 3072–3074, obtained zero chalk and missed. This repeated the 103175 failure on a fresh room. The [additional replay](replay-192467.json) matched all 36 recorded races on that profile and observed 184 same-layer receipts across them. Its extra simulation time is excluded from the hour.

## Reproduction

Use a checkout containing both the QA scripts and the loop 02 study scripts from `8cb3f26`, with the baseline source tree `9153133e2164e919a8401a205e56f808baf36a3d`, project dependencies and Playwright Chromium. The production script samples a new random Demo room and writes the observed seed for the accelerated replay. The original pilot and discovery logs reside outside the app. Run from the repository root.

```powershell
$raw = 'C:\Projects\GTFM-level-evidence'
$out = 'test-results/loop-02-qa'
npm run build
node scripts/level-qa-production.mjs $out
node scripts/level-qa2/stock.mjs $out
node scripts/level-qa2/layout.mjs $out
node scripts/level-qa2/edge.mjs $out
node scripts/level-qa2/chalk.mjs $out
node scripts/level-qa2/arms.mjs $out
foreach ($profile in 103175,187409,41795) {
  node scripts/level-qa2/arms.mjs $out scripts/level-study/approach.mjs "$raw/loop-02-pilot4" $profile
}
node scripts/level-qa2/audit.mjs "$raw/loop-02-pilot4" "$out/pilot.json" --pilot
node scripts/level-qa2/audit.mjs "$raw/loop-02" "$out/hour.json"
node scripts/level-qa2/arms.mjs $out scripts/level-study/approach.mjs "$raw/loop-02" 192467
```

The steering receipt encodes seats as bits with P1 in bit zero. A sign of 1 moves toward the bag, 0 stays neutral and −1 moves away. The prior evidence plan, full contact observations, captured scorecards and replay hashes are retained under `qa/loop-02` in the local evidence directory. The terminal audit uses sibling folders `pilot-01`, `pilot-02`, `pilot-03` and `loop-01` to reconstruct the exclusion set. The optional `--prefix` audit reads completed levels while a run is in progress. It cannot certify an hour.
