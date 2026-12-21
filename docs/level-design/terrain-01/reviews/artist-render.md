# Terrain 01 · Native artist motion verification

**Visual assessment for candidate `b2184a2654b32e974ad8d2acbce4a10350984f2a`, source tree `49b3817b01a1ba2d1fb5e04db4a2217ea8e3447c`.** The candidate's edges and cable landing are legible in the sampled native views. This limited visual result does not override the failed fresh completion safeguard. Do not release this candidate.

## Evidence

[Native frames and coordinates](../qa/artist-render/) were captured from the candidate's built browser output using the empty-course launcher in `scripts/terrain-qa/native.mjs`. An in-memory observer exposed the running scene for passive position sampling and screenshot triggers. No movement, inputs, terrain, camera, choices or timing were modified. Stock six CPUs, no preplaced props or objectives, no building phase, timers off. Natural in-race creation remains enabled. The ordinary HUD displays stock score fields; this review does not analyze scores or roles.

* Room 2968 turn 1 P6, desktop 1280×720 and landscape phone 844×390. The 0, 2 and 3 cable frames show the line, water below and far-bank post. P6 is visibly under the line and the riding message identifies the action. The far bank's bright top remains distinct from the water surface. The phone compresses the scene and crowds the right edge with the overview; the landing is still recognizable in these frames. Adjacent captures are separate samples, not a pixel-accurate physics overlay.
* Room 6174 turn 1, desktop. The approach, water, exit and climb frames show the log and bank, the open water line, departure toward the mill and upper ledges. The camera follows the three racers nearest the flag, so these are successive camera views of the leading group, not a continuous single-seat trace. The cliff and supports can occlude background detail. The bright walkable lips remain distinguishable from the dark structural faces.
* The independent simulation record identifies 2968 T1 P6's forward ride from x 978.74 to 1514 in 149 forward steps, with no reverse steps. The screenshots independently establish visible presentation, and the trace establishes travel. Sampled JSON positions are taken immediately before screenshot acquisition and may differ by a frame.

## Limits and decision

The screenshots cover a small selection of discovery play. They do not certify every profile or every finish. The phone's overview can compete with the landing when the pack spreads. No false bank edge was identified in these samples. Check actual contact and finish events against physical coordinates in the full comparison. The unchanged upper climb and visible flag alone do not prove a finish. The known new unfinished matches remain disqualifying regardless of this visual assessment.

To repeat the visual inspection, build the specified candidate with the native empty-course observer, launch discovery rooms 2968 and 6174 at the listed viewports, and sample the running scene when a racer has `mode.item.climbPath === "cable"` inside the creek. Capture adjacent native frames and compare the lip, post, swimmer and racer positions. The original native launcher documents the opening assertions. No fresh rooms were opened by this review.
