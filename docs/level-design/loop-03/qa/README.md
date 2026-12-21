# Loop 03 · Independent six-racer checks

[Issue #3](https://github.com/mcbradd/GTFM_Party/issues/3) requires the maker and five rivals to compete in a shared course. A raised, legal bag can be missed by a launch that begins directly below it. The [receipts](preflight.json) cover local unattended diagnostics against release 161b435. They stay outside the discovery hour. The comparison uses the same game source as the release and keeps the ordered shared world, collision rules, word ownership, launch requirements and score calculation.

## Production and pilot

* Two normal-speed, 45-second Demo matches used a local production build. The driver fixed only the single room draw, to 46812 and 22377. It advanced all six maker turns, read actual scorecards and copied each course. The accelerated observer on stock settings reproduced all 12 links, 72 first finish ticks or misses, individual scores and running totals, including a tie and a maker miss.
* The editor rejected the boundary test at (3120, 237) beside the stone at x3170. The final 54 recipes, their reflections and lower controls passed 6,804 of 6,804 layout validations in all 42 terrain family and creek-width combinations. These represented 2,655 distinct course hashes. Lower controls, reflected coordinates and the clearance clamp can repeat a course. A legal link alone says nothing about access from a particular launch.
* A separate observer checked the actual collider and layer when the game issued six doses. Profiles 280827, 100451 and 192467 produced 48 exact match replays across the ten pilot arms. The 288 races contained 413 starts with active airborne control, 1,160 genuine receipts at separation at most 0.998542 and 6,554 funded climbs. The comparison drops only elapsed-time measurements and the additional observer fields. All 1,008 pilot races passed the independent archive, schedule, scoring, use and elapsed-time checks.
* Both QA room draws and every pilot room were already among the 1,096 exclusions. The seed, terrain, two opening blocks, rotations and assigned tactics are separate from the control each player could execute. Assignment to intercept a shared line, for example, can yield no steering at all.

## Did early sideways movement cause the earlier misses?

Before the controlled replay we recorded a hypothesis for the 64 known no-contact starts on the [previous common challenge courses](../../loop-02/panels.md). If early sideways acceleration carried a racer away from the bag, withholding **only lateral input after takeoff** until contact or 40 units beyond bag height should recover the pickup with the same launch. An improved result with a changed launch would require another check. A pickup alone could not establish a finish.

Run all 12 historical raised-center profiles with two opening blocks, all maker turns and all six racers moving simultaneously. The treatment covers only the first lift, vault or fan rise when eligible for the same-layer bag. All word choices, ground movement, controls on ropes and subsequent decisions use the normal game logic. The [CPU](../../../../src/games/edition/party.ts) ordinarily steers toward a lane on the next deck. The [movement code](../../../../src/games/edition/river.ts) gives each of these tools a different vertical speed curve, so lateral travel before contact varies.

| Outcome | Released | Hold neutral after takeoff |
|---|---:|---:|
| Receipts | 800 / 864 | 864 / 864 |
| Finishes | 751 / 864 | 815 / 864 |
| Maker finishes | 126 / 144 | 137 / 144 |

All 64 prior misses, comprising 26 vault, 24 lift and 14 fan starts, acquired the bag, spent all six doses, retained their original personal uses and finished. No other finish or receipt was lost. Of the 64 starts, 57 had exactly the same launch tick and position. Seven launched on the same tick but shifted by up to 0.55 horizontal units in the joint trial. A separately recorded follow-up changed only one of those seven racers in each replay, retaining the other five released policies. Each matched the original position, tick and tool, then obtained the bag, spent all six doses and finished. This supports the mechanism for these specific misses. The 49 other nonfinishers still require separate explanations.

On 301712, block 0 with P1 maker, P1 vaulted at tick 2225 from x3070.21, then steered right at 2226. Its nearest measured collider separation was 6.24 against the one-unit tolerance. With neutral steering, contact came at 2245 and finish at 3984. P4's lift began at 2219, steered left and missed by a separation of 15.25. Neutral steering gave contact at 2237 and finish at 4024. P2's bounce was unchanged. On 280874 P6 retained the shared-world line launch at 2260, contact at 2262 and finish at 4022. On 134267 P2 kept contact **before** thrust at 2191, launch at 2223 and finish at 4898.

## New discovery counterexamples

On 242824, block 1, P4 maker took off with a fan in both released and mixed races at tick 2187 from x3072.718. Released steering missed. Neutral steering on 52 steps through 2239 obtained the bag and led to a finish at 3954 with the same boat, windmill and shoe uses.

On 140843, block 0, P3 maker rode P2's shared line in both races. Released takeoff at x3075.25 on tick 2179 reached separation 0.843 and finished at 3864. In the mixed field the vertical assignment departed at x3073.28 on tick 2180. It missed at separation 2.404 despite three uses. Neither line could be steered in flight. The two arms can differ in **ground approach** as well as airborne steering. Also, the study's nearest sample may be after landing while the first ascent is still the sole recorded launch. Use a time-bounded trace for flight-only claims.

## Completed hour

The [independent audit](terminal.json) reproduced the profile and both recipe draws for 517 distinct rooms from seed 3588448343. All 517 archived files matched the journal hashes. Merging the actual racing intervals across concurrent workers and discarding gaps gave 3,604.499 seconds of active races over 3,631.993 seconds elapsed. The run contained 38,856 races and 233,136 starts. Every score and running total agreed with the first finish ticks, including 963 tied pairs and 19 finishes on tick 5400. In 8,996 races the host closed one tick after the last recorded finish. Points still used the first finish tick.

On the generated elevated layouts the released field had 25,691 finishes, 4,270 maker finishes and 541 total wipeouts in 6,204 races. The mixed field had 28,886 finishes, 4,797 maker finishes and 231 wipeouts. Of 37,224 starts in the mixed field, 10,769 had an airborne intervention and 7,744 actually changed lateral input. In the two equipment arms the requested first mechanic was observed on 20,329 of 28,080 assignments. These are field-level outcomes. A role assignment may change the ground approach, have no effect or encounter a shared line.

The journal registered hypotheses on 195 courses and reported support for 173 of 354 ordered comparisons. This audit checked the recorded sequence, assignments, totals, geometry, clocks, credit and use. Independent strategy analysis covers the verdict calculations.

## Reproduction

Use source tree d6dc3c67c32346b092ec132a77dd0fcaa4b96c50 with the study scripts from b700085 and this QA directory. The commands below assume the loop 02 journal, loop 03 pilot and discovery archives are sibling directories under an evidence root. Store new outputs separately. The original raw receipts are in the local evidence root under qa/loop-03. The three observer files instrument, flight and flight-metrics used CRLF on their final line in the study checkout. The audit accepts those exact byte variants.

~~~powershell
$out = "test-results/qa03"
$root = "C:/Projects/GTFM-level-evidence"
New-Item -ItemType Directory -Force $out
npm run build
foreach ($room in 46812,22377) {
  node scripts/level-qa3/production.mjs $out $room
  node scripts/level-qa3/stock.mjs "$out/$room"
}
node scripts/level-qa3/layout.mjs $out
node scripts/level-qa3/arms.mjs $out scripts/level-study/flight.mjs "$root/loop-03-pilot1" "280827,100451,192467"
node scripts/level-qa3/drift.mjs $out
node scripts/level-qa3/drift.mjs $out --isolate
node scripts/level-qa3/audit.mjs "$root/loop-03-pilot1" "$out/pilot-audit.json" --pilot
node scripts/level-qa3/audit.mjs "$root/loop-03" "$out/terminal.json"
~~~

Top-level maker and player identifiers in the compact examples use P1 through P6. Embedded route and contact arrays retain zero-based creator indices from the host. A null creator denotes maker-placed equipment.
