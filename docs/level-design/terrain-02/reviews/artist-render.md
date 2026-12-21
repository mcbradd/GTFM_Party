# Terrain 02 · Native artist motion verification

Candidate `d2a9048b1a8a587e897a98ff2815f9b58cdc9583`, source tree `bc103223829a01b3d6ac5e4d70d1fba01ec1cb4b`. **Visual signoff for the sampled geometry.** This does not establish competitive gain or authorize publication.

## Capture and scope

[Native frames and coordinates](../qa/artist-render/) come from room 14150, built candidate, stock six-CPU empty-course Demo at native cadence. Both timers were off. The test-only empty hash removed preplaced objectives and props. Ordinary in-race creation remained enabled. The stock HUD is visible and its scores were not analyzed.

An in-memory Vite observer exposed the scene for passive position sampling and screenshot triggers. It did not alter camera, inputs, movement or timing. Desktop 1280×720 and landscape phone 844×390 were captured separately. The native camera follows the three racers nearest the flag. Stage images therefore show the leading group, with possible changes of leading seat. Position JSON was sampled just before the screenshot and may differ by a frame.

## Observations

* Offsets 124, 24 and 104 were visible on turns 1, 2 and 3 respectively. First and grip frames show the bright deck lip above the subdued structural face. The 124 upper bearing meets the first landing edge at its outer limit. No floating support or false walkable edge was evident in the sampled views.
* The 124 bank and upper frames show the approach and successive support. The finish frames show the flag and a racer approaching it. The simulation's finish event remains the authority for actual completion.
* The 124 first and grip bursts show successive native screenshots. Camera motion and overlapping seat badges sometimes hide feet at the grip. On the phone the overview occupies the right edge, and the HUD reduces the vertical view. Contact is clearer as the pack separates. The bursts are successive captures, with browser capture time between them.
* Independent simulation records show 14150 T1 P1 left and P2 right, with P5 left. T2 P1 right and P2 left. T3 P1 right and P3 left. These observations establish actual approaches and finishes for those seats. They do not establish every seat's competitive access on every layout.

## Decision and limits

No visual blocker was found in the sampled geometry. Preserve the live viaduct face treatment on v10 and keep the exact bearing containment test. Inspect physical grip, clearance, landing and finish for all six in the full comparison. A visible flag or a bright lip alone cannot certify a finish. The sample cannot establish route diversity, pace safety or a general competitive improvement. No fresh panel was opened by this review.
