# Picking up chalk during launch

[Preregistered question](launch-protocol.md) · [Journal](launch.jsonl.gz) · [Reproduction](../../../scripts/level-analysis-launch.mjs)

An apparently useful jump for chalk can put the racer behind. In profile 280874, both normal departure and checking late beat immediate search even though all racers picked up the bag. The trial's four predictions about a contact advantage failed for each pair. Here we separately tested the explanation that a sideways jump costs a landing cycle when the usual climb already takes the racer through the bag.

## A concrete play

In block 0 on P5’s turn P6 had coffee, a grappling gun and a mask. P3’s bag appeared at (3072.74, 250), above P6's ordinary walk. The forecast tested actual bag contact against the body shape at each extreme of the release range. At y 264 the projected capsule touched from either extreme. Only the real collision during play provided doses.

| Direct assignment to P6 | Sideways jump tick | Line press x | Line starts | Receipt | First chalk climb | Finish | Points |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Immediate search | 2250 | 3053.58 | 2335 | 2251 | 2490 | 4114 | 1 |
| A · Suppress the early jump | — | 3069.91 | 2259 | 2271 | 2407 | 4031 | 2 |
| B · Preserve ordinary movement | — | 3072.24 | 2260 | 2262 | 2398 | 4022 | 1 |

With ordinary movement P6 started the line two ticks before receiving chalk. The next actual chalk climb consumed a dose. Collecting the bag 11 ticks later saved 92 finish ticks. The place depended on rivals too. P2 finished at 4033 in A and at 3947 in B, explaining how the slower of those two P6 finishes earned an extra point.

## All assignments

The study ran 252 diagnostic races outside the discovery hour. Every control replay matched the original gameplay fingerprint, including all six drafts and results. The 280874 comparison used all three policy rotations. Each intervention kept all 216 originally assigned starts in the denominator and measured timing among the same 72 direct assignments. Strict beats exclude the maker adjustment. Timing savings sum capped ticks across entrants.

| Profile and treatment | Ticks saved | Extra strict beats | Faster / slower direct | Other slower | Contact before / at / after first launch | Lost finishes / receipts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 280874 control | 0 | 0 | 0 / 0 | 0 | 27 / 0 / 45 | — |
| 280874 A | 1,864 | 27 | 23 / 3 | 2 | 1 / 0 / 71 | 0 / 0 |
| 280874 B | 1,557 | 18 | 23 / 3 | 2 | 5 / 0 / 67 | 0 / 0 |
| 29441 control | 0 | 0 | 0 / 0 | 0 | 16 / 0 / 8 | — |
| 29441 A | 680 | 1 | 9 / 0 | 1 | 7 / 0 / 17 | 0 / 0 |
| 29441 B | 1,188 | 2 | 11 / 1 | 1 | 14 / 0 / 10 | 0 / 0 |

**Both predictions passed on 280874.** The control included 26 lateral high-bag jump requests. A withheld that input while the projection held. Its 235 suppressed ticks include repeated held opportunities, so they do not represent 235 jumps. B avoided steering toward the bag there. Both saved over 720 ticks and B gained strict beats. The direct group’s line-first launches fell from 31 to 28 under each intervention. No draft changed. A few individuals took longer.

On 29441, a second umbrella course, the direction of both timing effects held across the 24 direct assignments. All three arms retained twelve rejected long zip line requests. In B two races also changed the timing or selection of accepted equipment drafts. The ordinary checks still applied. No drafts were pending. For 156582, 23002 and 173020, the projection never held and all gameplay matched the original mixed races. These controls include an elevated remote pickup, a raised left pickup and the edge of the horizontal range.

These finite cases support preserving a viable launch when its path can supply chalk. A forecast does not guarantee contact and must never grant credit or doses. Measure the real receipt. A blanket instruction to stand still or obtain supplies before every climb would contradict these plays. The selected cases cannot establish a population effect.

## Reproduce

The separate diagnostic used source `6515e70`, discovery host `8cb3f26` and the protocol committed at `5e21619`. Use the same source, dependencies and runner in this checkout with the completed discovery archives. The ledger includes fingerprints stripped only of wall timing and the extra probe field, plus raw file digests. Local raw evidence is in `C:\Projects\GTFM-level-evidence\loop-02-launch1`. The uncompressed ledger SHA-256 is `82e592a607683bbf4da429ca859a862a0843916018e3d5e4ae60f342f226c384`.

~~~powershell
node scripts/level-analysis-launch.mjs C:\Projects\GTFM-level-evidence\loop-02 test-results/launch-replay 4566
~~~
