# Chalk approach limits and physical contact

The [focused replay](../../../../scripts/level-qa-chalk-guards.mjs) passed six cases on `49cf1dd59f5673ddb4c2059ceefa8af8a018c073`, source tree `b8d6395a5189e9b978895ed379696f1bec3b8246`. From a clean checkout with dependencies from `npm ci` and Playwright Chromium installed, run `node scripts/level-qa-chalk-guards.mjs`. It uses port 5560 and writes `test-results/chalk-guards-<revision>.json`.

Each row records the first maker (P1) with six simultaneous CPUs and no race timer. Ticks count from 1 at 120 Hz. The host ended unfinished races at tick 6201. Each receipt required same-layer collider contact within one unit, six real doses and a personal pickup record. The replay checks pursuit release on receipt.

| Case | Observed result |
| --- | --- |
| Stone | P2 jumped right on 2203 after steering right, collected at 2330, launched at 2477 and finished at 4165. All six finished by 5183. |
| Wall replacing stone | All six made ordinary launches with zero pursuit steps. P2 launched at 2203. Nobody collected or finished before the host ended play. |
| Active limit | P2 spent 480 steps from 2202 through 2681 across repeated jumps. Ordinary decisions resumed on 2682 and launch followed at 2727. |
| Elapsed limit | P2 spent 200 steps and 1000 ticks typing from 2202 through 3401. Ordinary decisions resumed on 3402 and launch followed at 3414. |
| Creator only | On 103175 block 1 only P3 targeted and collected P3’s bag at 1963. P3 finished at 3861. |
| Log edge | On 271325 block 0 the log ended at 3048. Ground placement failed at 3080 and passed at 3090. P2 launched and collected on 2047. |

The first four cases use 113150 block 0, obstacle at 3170 and elevated bag at (3270, 237). Only the two limit cases override P2’s inputs during pursuit, reversing direction near the launch line and jumping after landing to force misses. The elapsed case also holds typing. Both keep normal physics, contact and clocks. All five rivals finished in each. These two cases measure expiry under forced interruptions and are excluded from outcome comparisons.
