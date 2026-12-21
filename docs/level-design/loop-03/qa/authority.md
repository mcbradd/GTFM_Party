# First launch, contact and peer timing

The [authority check](../../../../scripts/level-qa3-authority.mjs) passed on `3c4146f0a83a755c988527c448c65243f8519194`, source tree `aeb1b58fe39685c9eb019a0a81d3e0169cb61f7a`. With dependencies from `npm ci` and Playwright Chromium installed, run `node scripts/level-qa3-authority.mjs` from a clean checkout. It uses ports 4560 and 5560. The compressed JSON in `test-results/first-rise-<revision>` retains the layout hashes, settings, directions, physical contacts, credit, times and scores. Ticks start at 1 on the 120 Hz race clock. All tests used 45 seconds.

## Can a racer stay on course without reversing?

Profile 147731, block 0, P2 maker. P1 launched with balloons from x3074.313 at 2073. The bag was at (3088, 52). The [historical cue](../rising.md) was replayed by replacing only the pilots’ airborne direction requests. The current arm used the production controller. Counts include ticks 2074 through 2155. Each sign matched the actual horizontal displacement.

| Controller | Left | Neutral | Right | Contact x | Six doses | First landing | Finish |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Twelve-step pilot | 36 | 0 | 46 | 3097.644 | 2155 | 2217 | 3859 |
| Current | 0 | 82 | 0 | 3074.313 | 2155 | 2217 | 3869 |

The current launch held neutral across the entire window. Both contacts were recorded in flight at separation −1.741. Both runs spent all six doses, earned three personal uses and scored 5, 3, 0, 3, 4, 1 in seat order. P1 arrived ten ticks later with the current controls.

## Do host and guest agree before scoring?

Profile 192467, block 0, P1 maker and host, P2 guest, four CPUs. Two independent browser games used the [packet replay](../../../../scripts/level-qa/drive.mjs). The host advanced each tick and the guest rendered every third tick. Scripted key events and word submissions exercised the actual controls. At tick 2100 the two player seats began using the [goal reader](../../../../scripts/level-qa/read.mjs). This is a timing diagnostic with predetermined opening inputs.

The wire compared every seat’s state on both peers **before** delivering the result. Each record includes position, first commitment tick and tool, target and sample tick, correction and neutral tick, end reason, stop tick, requested and received directions, contact, doses, personal credit and first finish. The trace includes the starting state. Scores were checked independently.

| Case | States compared | First finishes in seat order | Points in seat order |
| --- | ---: | --- | --- |
| Loose giant board | 5401 | —, —, —, —, —, — | −5, 0, 0, 0, 0, 0 |
| Fixed giant board | 5401 | —, —, —, —, 4192, — | −5, 0, 0, 0, 5, 0 |
| Same step | 4763 | 3931, 4126, 4762, 4298, 4283, 4052 | 6, 3, 0, 1, 2, 4 |
| Late supply | 4764 | 4093, 3961, 4763, 4287, 3877, 4052 | 3, 4, 0, 1, 5, 3 |
| Raised supply | 5401 | —, —, —, —, 4284, 4052 | −5, 0, 0, 0, 4, 5 |

* P1 pressed Up and Down at 1724 without committing. In the board tests the grappling gun fired at 1826, and neither shot left an active tether by the end of that tick. The loose board caused a miss. The fixed board caught the shot, closed immediately and earned one personal use. A fresh spring launch at 2051 worked in both worlds without reopening the window. The board cases deliberately test a blocked shot and a short attachment. Neither led to a maker finish.
* In the same-step race P1 supplied the bag. P1’s steps and P2’s wing launched at 1746. Both seats received six doses that tick from the same bag, at separations −32.000 and −15.749. Both stopped targeting immediately.
* In the late race P2 deployed chalk in flight. P1 bounced at 1746 without a bag, first sampled P2’s supply at 1761 and stayed neutral. P2 received six doses on 1761. P1 received six on 1790 at separation −4.953. Both racers spent all six in each of the two successful races.
* With a bag at (3116, 78), both player seats stayed neutral and missed. CPU P5 turned right after 2500, stopped requesting lateral motion at 2514 and collected at 2574. CPU P6 turned right after 2243, stopped at 2256 and collected at 2281. Both spent all six doses. Neither reversed or resumed the correction.
* After the same-step test, the other five maker turns and the first 90 ticks of a rematch started with empty commitment, gear, doses, assists, builds and finishes. Both peer traces agreed throughout.
