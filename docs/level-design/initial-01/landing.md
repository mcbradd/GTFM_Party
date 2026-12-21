# Initial 01 · Keep the original foot of the tower usable

## Observation before this contrast

The [first probes](hypotheses.md) made the following change on the same 126 scheduled races. All six entrants completed each one. “Earlier cutoff” uses the original winner’s time plus 120 ticks.

| Whole tower movement | Left starts | Left first shares | Close on opposite piers | Earlier cutoff |
| --- | ---: | ---: | ---: | ---: |
| 0 | 103 | 4 | 60 | 60 |
| +76 | 113 | 26 | 61 | 53 |
| +92 | 132 | 36.5 | 67 | 50 |
| +116 | 188 | 42.5 | 88 | 69 |

The primary +92 prediction failed. Only 29 of 756 net starts changed to left, below ten percentage points. At +116, 104 of 218 initial line users later used the left pier, up from 20. Fan, lift, flap and vault supplied most of the left wins. But an entire translation moves the bank’s physical grips away from the unchanged rendezvous at x 3110 used when seeking a bare wall. All 756 original starts opened the ascent with a separate tool or line. That observed success cannot establish other routes remain accessible.

## Next tests before implementation design

Keep the first deck at y −1 and its support at x 2978. Widen the first landing from 368 to 608, centered on the original support. The footprint becomes x 2674–3282. The most displaced upper bearing at x 3094 ±180 retains eight units of right margin. This should offer enough room for a racer to choose either upper face from a real landing while keeping both ground grip bands. Preserve true pitch, height, existing six chalk doses, final approach layout and built-in objectives. All arms use the same 21 unedited Demo launches.

* `landing` changes only the width. It isolates the effect of landing surface, including the natural effect of deck width on where a steering CPU aims. Predict that width alone will fail to improve both left first shares by ten percentage points and close opposite-pier finishes by five points.
* `terrace116` is the primary new test. Translate **only** the five higher viaducts, their bearings, the roof, three ledges and flag by +116 from original. Keep the widened first landing and both original bank grip bands. Compare against `landing` and the unmodified control. The upper-alignment explanation predicts at least seven additional close opposite-pier races and at least 12.6 additional left first shares against each. Require improvement in at least two blocks. Also require a smaller absolute side gap, at least 20% of users per side, a gain against the original winner’s cutoff, complete matches, and no greater than 5% increase in median first or last time. Report each condition even if the joint test fails.
* `terrace92` repeats this at +92 as a lower dose. Compare how many use the left route, whether both routes are competitive and which launch types enable them. Predict a smaller left share and lower dual-route yield than +116. Check absolute traverse distances, time from first launch to first chalk, changed drafts, grip use and earlier movement to distinguish real choices from rearranging delays.

A wider platform cannot be adopted on simulation counts alone. Verify supported load, neighboring shelf clearance, neutral anchor reach, both visible and physical grip bands at the bank and at the new landing, plus viable launches by different ordinary approaches. Check old links. No changes to CPU, timers, words, credit or input are part of this comparison.
