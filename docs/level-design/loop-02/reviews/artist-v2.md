# Game artist review · Loop 02 · v2

**Signed off for implementation.** I independently reviewed [spec v2](../spec-v2.md) at `999f1e9`, blob `b765bd81d0549a74f036eb03bdb7d3543f94ff77`, for [#3](https://github.com/mcbradd/GTFM_Party/issues/3). It resolves all three [v1 findings](artist-v1.md). No further art specification edits are required. This verdict covers the design and its tests. Rendered play remains to be verified.

## Strengths

- **A1 resolved, lines 15–19 and 58–61.** The maker can locate the optional bank before navigating there. Text or a screen-sized locator remains readable at fit scale. During an edit, the proposed position alone drives the projection. Starting from the normal view, reopening the saved link and checking denied edits with the [touch lens](../../../../src/games/edition/placementLens.ts) test different failure points.
- **A2 resolved, lines 28–42 and 61–62.** A losing claimant can still see the real supply while the refusal stays visible. The required comparison between an eligible rival and a supplied or depleted racer tests both authored and race-built bags. This matters because [drawing](../../../../src/games/edition/draw.ts#L4428) treats those bodies differently while [receipt](../../../../src/games/edition/river.ts#L4739) is always personal.
- **A3 resolved, lines 44 and 62–65.** The first displayed instruction, physical press, scheduled input and actual outcome are recorded separately. The slower guest and late-deployment case expose instructions that arrive too late. On [192467](../qa/README.md) the build preceded launch by one tick. V2 correctly separates this CPU diagnostic from a display-driven choice under the [ten-tick input delay](../../../../src/games/edition/party.ts#L1315).

## Weaknesses

The portrait goal bar must fit a raised detour, personal count and maker task beside a refusal. The wording can wrap as distances change. In the required compact captures, inspect the full frame at the transition out of typing. A hidden height, target name or local number would fail the specified readability check.

## Opportunities

Compare the same approach to the two saved placements side by side. A player should be able to tell which bag lies over the launch and which sits beyond the stone before the first different press. The required reversal in earned outcomes gives this visual distinction a competitive purpose.

## Threats

A static bag silhouette could resemble an active prompt after receipt. A directional jump could also compete with a newly usable rope. The simultaneous local views and changed-line test cover both. Reject any local search order that survives receipt or overrides the valid climb. The [launch evidence](../launch.md) shows P6 receiving chalk two ticks into the line on 280874. Human reaction time and enjoyment remain unmeasured.
