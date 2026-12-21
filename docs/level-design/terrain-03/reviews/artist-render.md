# Terrain 03 · Native diagnostic visual review

Frozen candidate `777347b3b3c1e8ec16d7f6c1c548b7661e00c720`, source tree `6fb863a6708169d5096e2de40aa7d6764647c7fb`. **No visual blocker in the sampled views. Diagnostic only.** K's registered water failure remains disqualifying for release.

## Method

[Compact native frames and coordinates](../qa/artist-render/) were captured at 1280×720 and 844×390 in the registered discovery panel. The images are quality-85 WebP copies of native screenshots. The isolated Vite observer used a test-only generation 11 dispatch, mapping the test host's v7 decode to 11 and serializing the diagnostic scene as v7. The public source and decoder were unchanged. The empty-course Demo launched six stock CPUs with both timers off, no maker or preplaced objects. Natural in-race creation remained enabled. No score or role analysis was performed.

The native camera follows the three racers nearest the flag. A stage capture may show a different leading seat from the previous frame. The JSON samples record scene positions and upper shelves immediately before screenshot acquisition. They can differ from the image by a frame. The burst frames are successive browser captures with time between them.

## Observations

* 22896 T1, k3, width 560. The first-crossing swimmer and bank exit are visually distinct from the water. At the second crossing, the P6 cable seats at both banks, with P5 in the water below. Desktop and phone bursts show the rider advancing beneath the line. The independent simulation trace records x 994.86 to 1548.93, beginning tick 860. The rider's feet can overlap the dark background and the line label can obscure the upper span. The adjacent frames clarify movement.
* 12042 T2, k5, width 560. The phone and desktop cable views show the second bank and both posts. The grip views show the later tower. Simulation records the P6 forward ride from x 1975.76 to 2532.16 beginning tick 1586. These are separate views of the course, not continuous images of one seat.
* 11282 T1, k6, width 790. First and upper grip samples show the real deck face and bright lip on the full-width course. No two-bank cable is inferred. At offset 124 the upper bearing meets the landing edge exactly. Phone HUD and overlapping badges can hide feet, so the recorded physical bearing and actual grip/landing traces remain necessary.
* Unchanged groups k0, k1 and k2 were sampled in 13643, 13582 and 24343 respectively. Available first, grip and finish-approach views are retained. The finish images show the flag approach. Actual finish events must be verified from the simulation record. k4 shares width 560 and was covered by geometry checks, not by a separate native motion sample.

## Decision and limits

No false bank edge, floating post or misleading deck face was identified in the sampled frames. The sample does not establish unobstructed access for every seat or every profile, and a close pair can conceal a stalled third racer. Retain the independent collision, all-seat, water and pace checks against both live and v9. The apparent usefulness of a cable cannot establish the registered water safeguard. No holdout was opened for this review and no public release is approved.
