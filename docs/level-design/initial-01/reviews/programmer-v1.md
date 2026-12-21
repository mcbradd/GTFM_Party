# Initial 01 · Independent game programmer SWOT · v1

**Changes required before sign-off.** Reviewed specification `a98124cf6f1014c05ff663d8da708547c1ff7b8d` at `c7e1945`, discovery findings `dbdf4e3`, QA `d9ed7d1` and the production source shared with `b2eb26d`. The six competitors need the same playable starting world and truthful access to its climb. This is a design review by source inspection and comparison with recorded races.

## Strengths

* For profile `6r + m`, the index reduces to `(r + m) mod 3`. The two turns with the same displacement are three seats apart, hence opposite ground order. No new random draw or preference change is needed.
* At +116 the full second bearing spans 2914–3274 on 2674–3282. The right grip band ends at 3240. The original radius stays 147 in `foundations.ts`. The ordinary 375-unit rise fits the 600-unit climb budget. Discovery preserved 756 finishes with both sides close in 87/126 rounds, including 73 at the original cutoff. That supports a fresh trial.

## Weaknesses requiring clarification

1. **The existing wall hint can send a racer off a working grip.** On the +116 landing give a grounded racer a climbing harness, with no rope or pending task. At x3226 the next real right grip is underfoot. `millRoute.ts` excludes rigs from chalk cues. The fallback in `party.ts` (641, 835–845) can direct them 116 units left to x3110. There `river.ts` (3982) rejects the climb. A stock Demo hides that prompt, so replay parity cannot catch it. Specify that the existing displayed grip distance uses the actual upper bearing when shifted. Keep the same control, wording, bank target and CPU policy. Check the action at the true grip and rejection at x3110. Do not shift the shared CPU target in `ascentRoute`.
2. **Order release checks as they can run.** The public six-client workflow follows deployment. Gate publication on comparison and required pre-release checks, then verify the served SHA, online match, actual Demo and archived links before accepting the release. Keep failures open per `verification.md`.

## Opportunities

* Exercise `raceLink.ts` with profile 0 and a free parcel at (3230, 0). It clears the original deck ending at 3162 and overlaps the new one. Alternate legacy and v7 on the same profile, verify acceptance only on the legacy layout and reopen a valid v7 course. Assert actual generation on copied hashes. `online-match.mjs` (562–563) checks agreement and strips the prefix before decoding. Six peers can agree on the wrong version.

## Threats

* Compare both bank bands to baseline. In profile 11 the log spans 2826–2958, covering 2846 ±14. `airspace.ts` excludes that solid. Demand both sides on elevated floors and preserve existing ground access.
* Run the frozen candidate without another experimental rotation. Verify fresh default Demo, automatic templates, six CPUs, shared items, both clocks off, normal draft cadence, countdown and automatic advance. QA observed 43 control finishes beyond 45 seconds. An observation cutoff cannot settle a race. Retain missing rounds and check per-seat timing, claims and credits against the selected discovery arm.
