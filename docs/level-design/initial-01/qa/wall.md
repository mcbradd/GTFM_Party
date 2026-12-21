# Personal climbing gear at the first viaduct

The focused check passed 43 poses on `1d5441485b857fd744ff17773bb796ac96810764`, source tree `6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95`. This fixture checks the human display separately because Demo hides it. No Demo races contribute to this result.

From a checkout with `npm ci` and Playwright Chromium installed, run `node scripts/initial-qa/wall.mjs`. It uses port 5560 and writes `test-results/wall-<revision>.json` with each displayed goal, anchor, legal grip, ascent, highest position, final floor, retention and credit. The original report has SHA-256 `aba6c2ba75bcda7d8c82845a95582875719b2b85c30dc11dffc18cbfeb9fb2d7`. A later commit changes the revision recorded in that report.

A temporary Vite hook starts a separate six-body scene for each pose. It moves P1 just above the floor, leaves the other racers idle and lets normal physics settle for 40 steps. P1 claims and picks up a climbing harness, reads the actual online goal, presses Up for one step and releases for 245. Geometry, contact, movement and credit run through the game.

| Profile | Offset | Grip centers | Cue from x 3110 on the landing |
| --- | ---: | --- | --- |
| 0 | 0 | 2846, 3110 | Existing climb action |
| 1 | +92 | 2938, 3202 | → 92 · Mill · Move to a wall or pier |
| 2 | +116 | 2962, 3226 | → 116 · Mill · Move to a wall or pier |

* At each center and both 14-unit limits the harness reached y −376 and earned one use. Shifted legal grips showed “Stop + ↑ Climb” without a movement arrow.
* All 17 denials at 15 units, the midpoint or a displaced former grip returned to y −1 with the harness retained and no credit. Each shifted distance led to a real grip. The ordinary jump peaked at y −104.14.
* Paired v6 and v7 checks at x 3110 matched for all three bank starts and the unshifted first deck. The original unshifted fallback still includes a redundant mill arrow such as “← 0” beside the climb action. The correction applies only to shifted walls.
