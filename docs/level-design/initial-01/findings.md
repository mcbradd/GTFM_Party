# Initial 01 · Where the six-CPU race converges

**Test the three-position rotation in new games.** It produced a close race on opposite physical piers in 87 of 126 rounds, up from 60 on the original. The alternatives stayed competitive in 73 rounds even at the original winner’s cutoff. All 756 entrants finished, including every maker. Keeping two of the six upper towers directly over their original supports restored firsts for straight launches while giving up some of the higher split count seen with two positions. This is a discovery result. The [proposed implementation](spec-v1.md) still needs independent review and comparison on unseen rooms.

## What changed in the experiment

The user specified natural six-CPU Demo races without player building. The [protocol](protocol.md) began again from `b2eb26d`, retaining the unedited automatic template, all six real competitors, ordinary in-race typing, movement, scoring and **no timer**. Results from the earlier mixed strategies do not count. The [21 launches](protocol.md#what-repeats) cover seven ground-layout families in each of three blocks. Each room generates six different levels. Repeated seeds check exact behavior. The 15 conditions below are paired observations on those 21 rooms.

Firsts split one share among tied leaders for analysis. Points follow the actual game. A pier is identified by the first funded chalk transfer after initial launch with a real grip and confirmed landing on the targeted support. “Both” counts rounds with both sides among finishers. “Close” additionally requires at least one finisher from each within 120 ticks of that round’s winner. “Old cutoff” repeats the count against the original winner’s tick plus 120. Medians and times are in 120 Hz ticks.

| Condition | Closed rounds | Left starts | Left first shares | Both | Close | Old cutoff | First median | Last median |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 126 | 103 | 4 | 86 | 60 | 60 | 4011.5 | 4800 |
| Whole tower +76 | 126 | 113 | 26 | 92 | 61 | 53 | 4064 | 4838.5 |
| Whole tower +92 | 126 | 132 | 36.5 | 101 | 67 | 50 | 4067 | 4848.5 |
| Whole tower +116 | 126 | 188 | 42.5 | 120 | 88 | 69 | 4054.5 | 4843 |
| Final ledges centered | 126 | 105 | 3 | 87 | 60 | 59 | 4020.5 | 4786.5 |
| Final ledges mirrored | 126 | 105 | 4⅓ | 87 | 58 | 57 | 4006 | 4785.5 |
| Creek 610 | 126 | 103 | 2.5 | 86 | 58 | 57 | 3985.5 | 4845 |
| Creek 790 | 126 | 100 | 2 | 82 | 56 | 53 | 3999 | 4830 |
| Log near creek | 126 | 102 | 2 | 86 | 59 | 51 | 4002 | 4817 |
| Log farther from creek | 120 | 101 | 4 | 84 | 58 | 48 | 4023 | 4835.5 |
| Wider first landing | 126 | 118 | 9 | 95 | 70 | 70 | 4011 | 4842.5 |
| Wide landing, upper +92 | 126 | 206 | 62 | 117 | 93 | 73 | 4053.5 | 4851.5 |
| Wide landing, upper +116 | 126 | 263 | 79.5 | 125 | 104 | 83 | 4047.5 | 4843 |
| Alternate +92 and +116 | 126 | 229 | 72.5 | 120 | 99 | 77 | 4047.5 | 4862 |
| Rotate 0, +92 and +116 | 126 | 192 | 49 | 113 | 87 | 73 | 4047.5 | 4813.5 |

The farther log had 124 observed rounds, four unresolved and two later rounds unavailable. Left counts represent verified users. The first median includes only rounds with a finisher, and the last needs six finishers. No provisional points were awarded. For all other arms, six entrants started and finished each of the 126 rounds.

## What the controls ruled out

* [Approach alignment](hypotheses.md) was a useful direction, but the primary +92 whole-tower prediction **failed**. Left usage gained 29 of 756, short of ten percentage points. The responses were ordered across offsets. The larger shift helped more, especially after a line. Yet all three whole-tower shifts removed the original bank grip at x 3110. They also changed three original foundation feet from bed to bank in each arm. Moving the whole tower is unsuitable.
* **Terminal alignment failed.** Centering or mirroring the finish barely changed first shares. The mean left-minus-right roof-to-finish gap was −0.26 ticks originally, −1.12 when centered and −0.22 when mirrored. No 12-tick gain appeared.
* **Neither ground prediction held.** Narrowing the creek changed close yield by two rounds and left wins by half a share versus wide. Narrow arrivals at the mill were 14.49 ticks later on average. The span also crosses a built-in land-first eligibility boundary, so this contrast cannot isolate swimming speed. The change in pier choice was too small to warrant a threshold sweep. Moving the log nearer gained just one close opportunity versus farther and lost two left first shares.
* **Reject the farther log.** In rooms 2065, 32487 and 30310, round 6, its edge reached x 3082. All six stayed around x 3098 without chalk. In 3091 round 4, P1 reached the roof short of a third use. A rejected line was common to both runs. Only the original produced P1’s parachute draft at tick 1920. P5 claimed it on the altered course. All 19 unresolved racers remained unfinished through 57,600 ticks in separate untimed observations. This counterexample argues for keeping the original approach clear.
* [The supported first landing passed](landing.md). Width alone gained ten close races but only five left first shares. With the upper +116 arm, all three blocks improved over both original and width-only. Both sides remained above 20% use. The close count rose even under the original cutoff. The +92 dose produced smaller effects as predicted. Keeping the original support retains the real bank grip while opening walking space on the next floor.
* [Two distances](variation.md) passed their route criteria but removed all observed spring firsts. [Three positions](rotation.md) restored two and reduced the added cost. The first deck is wider on every turn. Above it, each displacement occurs twice, once after each ground order. In each turn the observed 21-room distribution was a permutation of 8, 8 and 5. Every combined round matched its corresponding fixed treatment on all fields except cumulative scores. This checks internal consistency within the same sample.

## Competition and costs

| Initial ascent | Starts before → after | First shares before → after | After, within one second |
| --- | ---: | ---: | ---: |
| Step | 85 → 83 | 52.5 → 22.5 | 63 |
| Line | 218 → 220 | 19 → 19.5 | 70 |
| Fan | 79 → 79 | 8 → 13.5 | 61 |
| Lift | 80 → 79 | 2 → 14 | 58 |
| Thrust | 87 → 87 | 1 → 1 | 60 |
| Spring | 30 → 30 | 7 → 2 | 22 |
| Flap | 46 → 46 | 9.5 → 17.5 | 39 |
| Vault | 87 → 87 | 17.5 → 29 | 68 |
| Bounce | 44 → 45 | 9.5 → 7 | 32 |

For the original straight-launch set (step, thrust, spring and bounce), two shifted positions cost 65.95 ticks per matched starter, three positions 48.62. Their first shares totaled 16 and 32.5, respectively, versus 70 before. All four still approached on the right in the proposed sequence. Line and steerable tools supplied the new left-side wins. Actual winners using both sides matter more than merely moving the meeting point. The share of close races with different water or tool sequences stayed 124/126. First ties fell from seven races to four. Rejected attempts stayed 31. No draft remained pending.

The three-position sequence gained 30 close splits and lost three. The net +21.43 percentage points has a descriptive paired room interval of +14.29 to +28.57. Using the earlier cutoff the gain was +10.32 points [+2.38, +19.05]. The three blocks went from 20/19/21 to 28/29/30. In 14089 round 2 and 28661 round 1 a previous right-side leader now went left. In 30310 round 2 a faster left leader moved the close cutoff earlier, hiding a still-competitive opposite finish at the previous cutoff.

Of 756 matched starts, 131 finished sooner, 160 unchanged and 465 later. Mean added time was 39.57 ticks, including 19.19 before first launch and 17 between first launch and first chalk. Positions at first launch hardly moved on average. Mean absolute horizontal displacement to first chalk grew from 59 to 109 units. Mean first-to-second gap rose from 19.50 to 20.55 ticks and mean first-to-last spread from 1015.86 to 1025.48. Under 30 WPM, 96 starts all finished with 54 ticks added on average. No seat gained or lost all its opportunities. Seat P1 lost 17 aggregate points, P6 gained 15. Review those unadjusted seat differences on independent rooms.

Four delays reached 360 ticks. In 2065 round 5 P6 and 32572 rounds 2 P3 and 3 P6, line launches followed by fan or lift required six chalk rises instead of five. Those cost 361, 385 and 488 ticks respectively. In 9197 round 6 P5 typed an additional coffee, picked up chalk at 3992 instead of 2945 and finished 487 ticks later. In the other direction, 22047 round 2 P5 no longer had to build chalk and gained 198 ticks. Changed rival timing matters even with identical CPU rules. Zero starts were denied in these combined runs. The timing cost and persistent steering advantage deserve another independent challenge.

## Reproduce the evidence

The [replay instructions](replay.md) pin the original collectors. The [discovery archive](evidence/records.json.gz) contains normalized per-seat and per-round facts, per-room source digests and full gameplay fingerprints. [Computed results](evidence/results.json.gz) include per-arm and paired tables, timing decomposition, block checks, censor records and 2,500 whole-room draws summarized as intervals. The original local host records are under `C:\Projects\GTFM-level-evidence\initial-01`. The [analysis](../../../scripts/level-analysis-demo.mjs) verifies hashes, geometry, original templates, scores and the alternating sequences against their exact counterparts.

~~~powershell
node scripts/level-analysis-demo.mjs sample $raw $newReport
node scripts/level-analysis-demo.mjs archive $raw $newArchive
~~~

Use a new archive directory. Compare gameplay fingerprints on replay because the machine-specific manifest start time changes. Original archive SHA-256 digests in the order above are `2cad4ad4c5c54e86b55e8d5d1ea2352a2d43ea6a35545e2b3fd5934be5b59f41` and `1c123f88e4672637d26fd596b9a211024dae73971d878d56627e2cdba3e23226`.
