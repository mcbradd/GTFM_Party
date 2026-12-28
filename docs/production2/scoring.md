# GTFM_Party permanent race rules

[Play](https://mcbradd.github.io/GTFM_Party/) · [Landscape](landscape.md) · [Verify the published match](verification.md)

These rules govern new online, Solo and Demo races. They supersede all earlier maker turns, obstacle editing, points, optional clocks and manual race endings. The host synchronizes play and races under the same rules as everyone else.

## One field, six independent solutions

Use the same [seeded course generator](../../src/games/edition/cpuCourses.ts) in every mode. Stage all six on the left. The field sets a bell, a parcel or both. Each racer must satisfy those tasks personally and solve the hill, lake and cliff with three different creations of their own before reaching the right platform. A creation counts where it helps its creator travel. Placing, carrying or repeatedly using one item cannot solve all three.

Climbing requires a suitable creation of your own. Neither contact with scenery nor jumping against a wall grants another jump or a grip. Preserve multiple solutions. Every generated round must leave at least one racer capable of finishing, including after competing claims. Rivals may run out of options or time. Keep equal starting progress, independent controls and a flag that accepts simultaneous arrivals.

## One clock

1. Give all six two seconds of Ready. At Go, start at zero and count up on the shared simulation clock. Before a valid finish there is no deadline.
2. Capture each seat’s first valid finish tick. When the first arrival qualifies at tick **T**, count down from the elapsed race time. The deadline is **2T**. Subsequent arrivals, retries and network delays cannot move it.
3. Resolve all six seats on the deadline tick before closing the race. End sooner if all six finish. A racer still unfinished at expiry records a miss.

For example, if two racers finish at 18 seconds, both take first. The next finisher takes third. A finish at exactly 36 seconds counts. Record elapsed finish times from Go, even while the clock counts down. Use ticks for place and ties before rounding for display. A miss has no finish time. There are no points, bonuses, penalties or cumulative scores.

## Equipment across the match

An accepted creation reserves its item classes for all six racers through round six. A rejected draft spends nothing. The next course gets fresh scenery and objectives, with all previous class owners retained even on a locked map or after a host change. Rematch starts a fresh inventory. Adjectives can describe new items on the next map. Each animal suit reserves its species too. The course protects enough unused equipment for later rounds. Automatic ground and swimming effects require movement. Hold Fly continuously for one powered ascent. If the last available pilot burns out while no other route remains, that kit unfolds a private safety net at the cliff. Its staggered platforms require separate jumps from actual landings. They cannot supply a second powered ascent or a second obstacle credit.

## Between rounds

At every round end, including round six, the authority reserves a fresh random [next seed](round-maps.md#1-choose-the-seed-once) unless **Lock seed** is checked. The completed result keeps its original map. P1 advances from review and can start a rematch after six rounds. Demo advances automatically. Explicit historical course links retain their original layout for replay only.

---

## Historical timing evidence

The observations below document older prototypes. Their scores, fixed limits and maker turns have no bearing on current generated races.

## Timed play on public builds, December 19, 2026

Chromium ran at normal speed. Times in the seat columns are game seconds from the displayed results. Wall seconds measure elapsed browser time from observing the race start to observing results, excluding the countdown. Rendering, frame limits and observation delay can separate those clocks. The simulation tick determines credit. A dash means a miss.

### Shared river, build 179.1 ([9230517](https://github.com/mcbradd/GTFM_Party/commit/9230517))

Select Add arrows. Two scripted keyboard seats held right and jumped about 540 ms later. Four CPUs ran alongside them. Round 1 used the starter bridge. In round 2 the maker removed it and both keyboard seats stayed still. Rounds 3–6 used the CPU layouts and repeated the opening inputs. Each row identifies the maker.

| Maker | P1 | P2 | P3 | P4 | P5 | P6 | Wall s | Maker change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| P1 | 2.600 | 2.600 | 3.083 | 3.183 | 2.683 | 2.783 | 3.562 | +5 |
| P2 | — | — | — | — | — | — | 20.269 | −5 |
| P3 | 2.600 | 2.600 | 2.883 | 2.983 | 3.083 | 3.183 | 3.546 | +4 |
| P4 | — | — | 2.808 | 2.908 | 3.008 | 3.108 | 20.418 | +5 |
| P5 | 2.600 | 2.600 | 2.683 | 2.783 | 2.883 | 2.983 | 3.045 | +2 |
| P6 | — | — | 3.192 | 2.692 | 2.792 | 2.892 | 20.413 | +4 |

The first tie gave P1 +5 and P2 +4. The wipeout took P2 from 4 to −1. Final totals were 13, 7, 15, 14, 13 and 8. P3 won and Rematch cleared all totals. In [build 180.1](https://github.com/mcbradd/GTFM_Party/commit/8c6064e), delaying the maker by one second on the starter bridge produced sixth place at 3.583 s and +1, behind five CPUs at 2.683–3.183 s. The river runs at 120 simulation steps per second. A 0.100 s lead already separated adjacent finishes. Keep the common start and avoid per-seat input delays.

### Classic, build 178.1 ([d6375f5](https://github.com/mcbradd/GTFM_Party/commit/d6375f5))

In the previous Classic simulation at e2630aa, P1 had the fastest CPU cadence on every map and won all six. Pure placement scoring would have paid that seat 31. The shared races now rotate CPU timing so each seat cycles through every profile and each CPU maker gets the same middle pace. Maps and pace can still interact. Classic records ticks of 0.1 s on the host. Remote input can arrive later than local input.

Choose Watch for six CPU seats. The winning seats in round order were P5, P6, P1, P2, P3 and P4.

| Maker | P1 | P2 | P3 | P4 | P5 | P6 | Wall s | Maker change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| P1 | 7.9 | 14.9 | 18.7 | 19.2 | 3.9 | 5.8 | 19.196 | +4 |
| P2 | 6.8 | 9.2 | 15.0 | 18.8 | — | 4.6 | 20.001 | +4 |
| P3 | 4.7 | 7.2 | 9.3 | 13.6 | 17.7 | — | 20.008 | +4 |
| P4 | 19.5 | 4.4 | 6.4 | 8.6 | 13.7 | 16.6 | 19.504 | +4 |
| P5 | 16.7 | 19.6 | 4.3 | 6.5 | 8.7 | 14.8 | 19.594 | +4 |
| P6 | — | — | — | 5.8 | 8.7 | 11.6 | 19.999 | +4 |

Final totals were 14, 15, 16, 16, 16 and 16. P3–P6 shared the win. The 19.6 s finish and five misses show that the 20 s limit mattered. Three misses in round six removed three pairs from the pool, explaining the 93 points across all seats instead of 96. Keep the current clock for this baseline.

These observations cover automated browser play. Six people competing in the same match, network latency and enjoyment still need observation. The river wipeout was deliberate. The measured completion rates cannot establish a typical player's risk.
