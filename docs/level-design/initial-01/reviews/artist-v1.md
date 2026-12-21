# Initial 01 · Game artist review of v1

**Changes required to the visual checks in [v1](../spec-v1.md), lines 27–29.** Reviewed `dbdf4e3`, blob `a98124cf6f1014c05ff663d8da708547c1ff7b8d`. I support the layout experiment. This is a design review before a rendered candidate exists.

## Strengths

The continuous pale edge, darker masonry and paired chalk strokes already distinguish floor, support and grip. [QA](../qa/README.md) at `d9ed7d1` found that widening the first deck preserved both bank grips across discovery. Shifting just the upper tower gives six racers a visible reason to steer after arrival without another prompt.

## Weaknesses

The eight-unit socket margin at +116 says little about the apparent weight of the tower. In [foundations.ts](../../../../src/games/edition/foundations.ts) the lower right head ends at x3143.9. The entire upper right leg sits beyond it at x3187–3241. The left foot stands over the opening. At +92 the right foot still clears the head by 19 units.

Require the existing 48-unit slab to read as a continuous beam from both feet into the lower arch, especially at +116. Check the junction and outer ends in play. If needed, strengthen the dark fascia inside the solid slab. Preserve the clear opening and single bright walkable edge.

## Opportunities

Replace “existing clock face” with “222-unit deep viaduct head”. The `clock` branch changes the opening. [millwater.ts](../../../../src/games/edition/millwater.ts) paints those boxes as masonry. No dial is needed. Verify that opening, the roof and the flag as the view climbs.

## Threats

On the old alignment an arrival notch sits directly below the next pair of chalk strokes. Racers and lines can hide that junction, as seen in the prior public `P2-received.png` capture (architecture reference only). At +116 the incoming right notch at x3110 now lies between the next grips at x2962 and x3226. A still after the pack clears could conceal a misleading approach.

Require native desktop and narrow phone sequences from stock untimed Demo with six unchanged CPUs and no building. Cover each alignment on approach, at crowded arrival and through the first transfer. Check that notches still mark arrivals at x2846/3110, strokes mark only the actual [outgoing grips](../../../../src/games/edition/airspace.ts), and the floor between stays legible. Use adjacent frames for transient overlap or natural cropping. Retain normal framing, HUD and bots.
