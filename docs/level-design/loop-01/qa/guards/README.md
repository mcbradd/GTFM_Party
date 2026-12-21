# Mill equipment and finish credit

Eleven focused six-racer replays passed at [40443a6](https://github.com/mcbradd/GTFM_Party/commit/40443a60b7a210cd7ff4228e8f543c7dceb3a8b8). The game source tree was `66a19081edc12aad87720b064c070b6f448f2b61`. Two scenarios deliberately exhausted the available options. Both racers correctly missed while the other five finished.

From a clean checkout containing the [runner](../../../../../scripts/level-qa-guards.mjs), install dependencies with `npm ci` and Playwright Chromium. Run `node scripts/level-qa-guards.mjs` with port 4560 available. The runner saves the source revision, script hashes, all six first finish ticks, requests, equipment and changes in advice under `test-results/mill-guards-<revision>.json`. Compare the source tree when replaying from a later documentation commit.

Each row selects a round from a six-seat [study host](../../../../../scripts/level-study/instrument.mjs) match. The timer is 120 seconds at 120 ticks per second. Blocks are zero-based. Seats and makers start at P1. A dash means no qualifying finish.

| Check | Profile / block | Maker | Racer | Finish tick | Observed result |
| --- | --- | --- | --- | ---: | --- |
| Stride | 343019 / 0 | P5 | P3 | 3892 | At momentum 17 boots gave no credit. The neutral step reset momentum to 0 and the next step earned credit at 3696. The duplicate request left three builds. |
| Seven with skis | 80849 / 1 | P4 | P5 | 5618 | The seventh build supplied skis. A roof step earned credit at 5409. |
| Seven without gear | 80849 / 1 | P4 | P5 | — | The last build was a bucket. Across 9,102 ticks at the cap there was no eighth draft or suggestion and no extra drop. |
| Used wheel | 331275 / 1 | P4 | P1 | 4179 | The already credited wheel stayed worn. The shoe earned the third use at 3988. |
| Seven through normal play | 349403 / 1 | P1 | P1 | 4670 | Already at seven on arrival, P1 used worn tools and qualified at 4472. |
| Sail | 325841 / 0 | P2 | P6 | 4830 | The equipped flag earned its effect in the air at 4681. |
| Brake | 345983 / 0 | P5 | P3 | 4452 | The equipped anchor earned its effect in the air at 4312. |
| Ineffective sail | 165103 / 0 | P6 | P2 | 7632 | After an ordinary ascent failed to earn sail credit, P2 equipped skis, dropped from layers 3, 2 and 1 and earned credit on the roof at 7444. |
| Ground words taken | 344513 / 0 | P1 | P1 | 4472 | P1 drafted an anchor at 3708 and earned brake credit at 4332. |
| Ground words taken | 351671 / 0 | P2 | P5 | 4598 | P5 drafted a brake at 3864 and earned credit at 4458. |
| Last word contested | 344513 / 0 | P1 | P1 | — | P2 claimed the anchor at 3824 during P1's draft. P1's request failed at 4272. P1 kept two builds and two uses, stopped typing and stayed on the roof. |

The stride setup held a movement direction for 17 ticks and sent two normal build requests. The two seven-build setups changed one racer's requested words through ordinary CPU typing. Both replaced gloves with a ladder and fins with a paddle. The contested setup sent one rival request. No replay assigned gear, positions, clock values or points. A separate read of a copy with the shoe slot removed confirmed that an unavailable shoe could not be recommended and the spent wheel was still excluded.

The runner observes the advice function independently of rendering. It does not measure on-screen legibility, network agreement or enjoyment. The two ground-word cases were investigated after the offset 96 comparison. They are regression examples and cannot count as unseen evidence.
