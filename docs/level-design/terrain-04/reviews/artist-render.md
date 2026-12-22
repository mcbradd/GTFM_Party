# Terrain 04 · Native visual verification

Frozen implementation `9139a4fd8086ad9faf4fd27a8cfd6b677cbb4ec0`, source tree `33fba0b6cf613b0423bba3afc7c17f98051ef8bd`. **Sampled visual contact checks pass for the isolated candidate.** This review grants no release approval.

## Method

[Compact native captures and position records](../qa/artist-render/) cover discovery rooms 27978, 12979 and 9383, first turns, with upper offsets +24, +104 and +124 respectively. Separate 1280×720 desktop and 844×390 landscape-phone runs used the stock six-CPU Demo, test-only empty course hash, both timers off, no maker or preplaced objectives or props. The observer checked generation 12 and empty opening state at race start. In-race creation and movement remained natural. The HUD's stock score fields were not analyzed.

An in-memory observer exposed scene positions for stage-triggered screenshots. It did not change camera, movement, inputs or timing. JSON is sampled immediately before screenshot acquisition and can differ by a frame. Images are quality-83 WebP copies. First-landing and grip pairs are successive browser captures with time between them. The camera follows the three racers nearest the flag, so a visible leader can change between stages. Stage labels identify the trigger, not a certified contact event.

## Findings

* Both creek surfaces, the exposed banks and the log remain distinguishable in the sampled frames. In 27978 the second-crossing phone view shows the swimmer below the line and the bank edge beside the log. The line label and crowded approach can briefly obscure contact.
* First-landing and upper-grip frames cover all three alignments. The bright top lip remains distinct from the darker riveted structural face. At +124 the bearing reaches the first landing's edge exactly. The phone overview and seat badges can hide a racer's feet; adjacent frames improve the view. Treat obscured contact as unverified.
* Upper and flag-approach frames show the tower and destination moving together. A visible flag does not prove a finish. Use the simulation's actual grip, clearance, landed support and finish events for all six, including delayed arrivals.

## Limits

No false edge, floating bearing or blocked swimmer was identified in the sampled views. These views do not establish equal competitive access on every layout or resolve the prior moving-flag HUD assertion. The signed absolute-coordinate and collider checks, all-seat paths, pace, water and stall safeguards remain necessary. The isolated test does not establish live delivery. No fresh panel was opened by this review.
