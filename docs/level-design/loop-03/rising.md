# Steering after launch · Results

**Keep the normal ground approach.** In this paired sample, a simple direction choice after leaving the bank recovered 396 finishes on raised layouts without losing one. Straight up solved several central cases but lost 21 existing finishes on other layouts. Fixed lines were the main remaining exposure. This is a directional control experiment. It cannot establish what a player sees, prefers or can execute.

## What changed

The [predeclared comparison](rising-protocol.md) used 24 discovery rooms, three for each prior recipe. The first selected room was number 49 and the last was 111. Each contributes 12 races per field and policy. All 4,320 simultaneous races ran outside the official hour. All 864 stock races matched the original deterministic records. Ground decisions through the launch, typing rules, tool priorities, claims and contact checks remained unchanged. Each policy ran across all six seats. Rivals could still alter another entrant’s arrival or choice.

The diagnostic field uses the independently drawn elevated course in each room. Every row below includes 1,728 assigned starts and 288 maker starts.

| Control | Actual contacts | Finishes | Maker finishes | Gained / lost finishes vs stock |
| --- | ---: | ---: | ---: | ---: |
| Published game | 1,102 | 1,046 | 173 | — |
| Straight | 1,289 | 1,229 | 205 | 204 / 21 |
| Continuous tracking | 1,512 | 1,442 | 239 | 396 / 0 |
| Left, neutral or right every 12 ticks | 1,512 | 1,442 | 239 | 396 / 0 |
| Same cue after 12 ticks of normal steering | 1,513 | 1,443 | 239 | 397 / 0 |

1. **Tracking beats straight on both outcomes.** It produced 223 additional contacts and 213 additional finishes. Straight lost 14 fan, six vault and one flap finish in five rooms.
2. **The coarse cue retained the gains.** It matched continuous tracking on each entrant's finish status. Gains occurred in 16 rooms. Of 396 gains, 348 had the same launch tick, x and y, mechanism and creator as stock. All but one began on the same tick. The first mechanism was unchanged across the whole field. Eight races changed draft records. Of the 1,046 existing finishes, six became faster and two slower. Net time among those finishers fell 105 ticks.
3. **The delay prediction failed.** The one additional finish in the delayed field involved a grappling line that received no steering requests. In 253593, block 0 with P4 making, P5 fired on tick 2099. Its x moved from 3074.628 to 3075.001 across the fields. The closest recorded gap fell from 1.372 to 0.999. The latter received chalk on 2174 and finished on 3861. This illustrates the one-unit contact boundary and interference from changing a field together. It does not support prescribing a delay.
4. **Ordinary and challenge totals held.** The ordinary course had 1,717 contacts, 1,643 finishes and 273 maker finishes per policy. No ordinary steering requests changed. The challenge had 1,716 contacts, 1,644 finishes and 273 maker finishes. Its cue changed steering for 52 starts, all on recipe 4. Three challenge finishes slowed by one, four and four ticks. No contacts or finishes were gained or lost there. All 216 raised-center starts on recipe 2 already had a receipt, leaving no missed contact there to recover. This differs from the [earlier challenge sample](../loop-02/panels.md#remaining-opportunities).

## Where a real choice mattered

* On 240279, block 0, P1 made and raced. The bounce launched on 2180 at x 3073.19 in both fields. Straight missed the bag at (3116, 78). The cue supplied 24 rightward ticks, reached it on 2229 and finished on 3940.
* On 161500, block 0, P1 made and P2 used a fan. From x 3074.17 on 2047, normal steering missed (3044, 78). Twelve ticks left earned a receipt on 2113 and a finish on 3847. Straight earned the receipt two ticks later yet finished on 3834. Earliest contact can cost time at the landing.
* On 81603, block 0, P1 made and raced. From x 3073.12 on 2090 the fan missed (3080, 175) under normal steering. Holding neutral supplied P1 on 2125 and finished on 3889.

After the cue all 1,070 starts with a steerable first mechanism in the elevated field had received chalk. Of the 646 that took a line first, 204 lacked a receipt, including 156 on someone else's line. Those 204 came from just four rooms, 15467, 78832, 240279 and 253593. The remaining 12 starts never launched and lacked a receipt. A recommendation to steer a tethered racer would misdescribe that action. The maker and the racer need to distinguish a straight line’s exposure before committing and the opportunity to steer on a free rise.

## Audit trail

[The exact journal](rising.jsonl.gz) retains the predictions, selections, SHA-256 digests, each result with first-tool breakdown and individual losses, and terminal verdicts. Uncompressed SHA-256 is `9120be3898551efed1a61047a4edffd915fb10f9e30c5a1b6e0c75db655e4e88`. The [runner](../../../scripts/level-analysis-rising.mjs) at `4274e64` wrote 360 files to `C:\Projects\GTFM-level-evidence\loop-03-rising`. Each file's digest, gameplay fingerprint, contacts, finishes and maker finishes were rechecked. Follow the [replay instructions](README.md) to reconstruct the runs. Journal site `stock` identifies the elevated field and probe `stock` the normal controller. Loss IDs use zero-based room race index and seat. Text uses P1 through P6.
