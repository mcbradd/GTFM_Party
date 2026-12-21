# GTFM_Party · Initial 01 · Independent game design SWOT, second review

**Signed off for implementation.** I approve [spec v2](../spec-v2.md) at `7f3956adfc0c3a2a7790b4251ae467a0fb482e8d`, blob `1932949a018ee0485326691ab67eb7c9eb574f1e`. Both [prior objections](designer-v1.md) are resolved in the design. I found no new design blocker. The fresh comparison and live release remain unverified.

## Strengths

- **D1 closed, lines 7 and 61–65.** The three launch families have explicit limits on their shares of first place. Tracking the same original entrants also catches losses concealed by a switch to a borrowed line. Reporting seat and maker effects by alignment addresses the shared modulo-three pattern. The revised claim properly limits variety to approaches and winners across turns.
- **D2 closed, lines 53 and 57–61.** A gain of five percentage points must survive the original winner's cutoff on matched completed rounds. The scheduled-round primary still accounts for unavailable turns. The extra pace check prevents a later leader alone from making the course look more competitive. Both first and last times, waiting, widespread delay and slow entrants remain visible.

## Weaknesses

I reclassified the existing 21 unedited, untimed six-CPU Demo rooms using the [grip and landing verifier](../../../../scripts/level-study/piers.mjs). All 126 rounds completed on both layouts. Close splits rose from 60 to 87, or 73 under the original cutoff. All six finished later in 43 rounds. The [width-only probe](../findings.md) reached 70 under the old cutoff. The extra displacement therefore needs the broader evidence of different winners across a match to explain its cost.

## Opportunities

Use the same records to show how an alignment can favor one launch without making the others uncompetitive. Grouped by original first ascent, straight starters kept 177 close finishes out of 246, line starters went from 73 to 70 of 218, and steering starters from 225 to 226 of 292. The actual rotation winners split 32.5, 19.5 and 74 shares respectively. The steering majority deserves disclosure even if the fresh panel meets every limit.

## Threats

A single stranded rival can hold up an untimed match. Keep the [observed unresolved round](../qa/README.md) separate from the known failures after moving the log. Preserve every new incomplete prefix and investigate the cause before adoption. Neither the selected discovery matches nor the separate online release check establishes strategic equilibrium or enjoyment.
