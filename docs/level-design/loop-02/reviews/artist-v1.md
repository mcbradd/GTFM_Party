# Game artist review · Loop 02 · v1

**Changes required.** Independent review of [spec v1](../spec-v1.md) at `75166d0`, blob `7969879639f5ed76e1321c9088f5cfe9c8b73860`, against game `6515e70` for [#3](https://github.com/mcbradd/GTFM_Party/issues/3). The maker needs to find and shape the last approach. All six then need time to make their own choice, including when another racer claims the word.

## Strengths

The bank bracket, support projection and separate pickup silhouette answer different questions. Keeping the live bag distinct from the permanent pier strokes protects the climb landmarks. Preserving each player's local action and showing actual doses is particularly valuable on [280874](../launch.md), where P6 received chalk two ticks after taking the line.

## Weaknesses

**A1 · The maker must discover the approach before previewing it** (lines 15–19, 52). The [editor](../../../../src/games/edition/party.ts) resets around x 500. The reference near x 3080 appears only after the maker finds it. Reopened courses use [fit](../../../../src/games/edition/courseView.ts), where a 36 × 30 bag on a 390-wide arena projects to about 2 × 1.8 CSS pixels. The [touch lens](../../../../src/games/edition/placementLens.ts) magnifies a sampled bitmap. A thin bracket can disappear before that pass.

Use the existing status or overview to locate the optional final bank when chalk is selected away from it. Provide a readable fallback at overview scale. Keep free placement and the current camera. Demonstrate an unattended maker starting from the ordinary opening view, finding the bank and editing from a reopened link without hidden coordinates. Capture the full portrait frame with lens and a wide view before release, including valid and denied placements. On 271325 check the umbrella at 3080 and 3090. No stale positive observation should survive denial, moving an obstacle, cancellation or undo. While moving the original bag, make the preview the sole source of the projected relationship.

**A2 · A refused word and an available pickup can coexist** (lines 23–36). The first table row groups refusal with absence. If P3 wins a claim and P2 loses it, P2 can still use P3's real shared bag. A persistent refusal could hide the only direction to a cropped bag. Conversely, a claim alone proves nothing. The [renderer](../../../../src/games/edition/draw.ts) skips used race builds by creator, while an authored prop may still be drawn. [Receipt](../../../../src/games/edition/river.ts) is personal in both cases.

Keep refusal feedback separate from guidance derived from the live prop. Once input is free, show eligible P2 the real route even if the refusal remains visible. Check simultaneous local views before deployment, after refusal, on contact and after depletion. For authored and race-built chalk, retire the active mark and search prompt for the supplied seat only. A remaining body must read as inactive to that seat. A late eligible rival must still see the mark. Verify the direction, count, task and local badge in a crowded composite.

## Opportunities

Reuse the [previous controls check](../../loop-01/qa/controls.md) for overlapping racers with different inventories. Retain the primary goal bar for a single executable action. For a raised detour such as recipe 3, put horizontal distance and height in distinct words or symbols in the same view. “Above” alone can describe both a remote high bag and a pickup on the immediate line. Preserve a grip or rope action when it is the useful one.

## Threats

**A3 · A right answer can arrive after the last useful input** (lines 27–35, 53–54). [QA](../qa/README.md) rescued 103175 with one or two steering ticks. That measures the correction, not the time available to notice it. The [online schedule](../../../../src/games/edition/party.ts) includes ten ticks of delay, about 23 units of normal running at 280 units/s. A solver reading every physics step can react to a prompt that never reaches a displayed frame.

For an exposed pickup and a launch pickup, record first visible advice, first input, applied input, receipt and launch ticks from ordinary displayed frames with the normal delay. Include a guest rendering less often than simulation updates. On a late deployment, verify the new location replaces stale directions on the next render and can still be acted on when feasible. Reject a required detour that only succeeds with advance knowledge, a false jump on 280874 or a displayed distance that silently changes from the bag to the flag. Preserve player freedom to ignore the advice.

These findings concern the specification and existing source. New artwork, actual recognition times and human preference remain unmeasured.
