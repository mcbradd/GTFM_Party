# GTFM_Party · Independent game programmer review · Loop 03 v2

**Signed off for implementation.** I approve [spec v2](../spec-v2.md) at `d3fb3bd4316306b265acc7a3d0b0a23752c561dd`, blob `455760016f66f13be9abb527b4e56b904d4bf612`. The three [v1 concerns](programmer-v1.md) have testable resolutions. For #3, each of six racers retains control while every peer can independently reconstruct commitment, receipt and credit.

I checked the revision against the unchanged `161b435` game sources and prior diagnostic results. Implementation, comparisons and public verification remain pending.

## Strengths

* **P1 · Delayed controls.** Keeping steps straight removes the need for a correction within the 24-unit detachment limit. The slow guest must test both a missed window and deliberate detachment. For free rises v2 accounts for the delay on each input edge, current motion and display cadence, and withholds unsafe advice.
* **P2 · Reversal.** A single correction followed by sustained neutral has a clear stopping rule. On 147731 an initial offset of 13.69 units can enter the 12-unit band in one full step. Test the applied signs through receipt. Returning immediately to the ordinary lane controller in `party.ts:3223–3236` could undo the correction.

## Weaknesses

* The new policy differs from the diagnostic controller. The 396 extra finishes from [the pilot](../rising.md) cannot be attributed to it. The matched visible-control comparison and unchanged challenge panel answer separate questions.
* A changed line between display and scheduled input can invalidate even a correct preview. Preserve the applied action and distinguish an actionable warning from a later explanation.

## Opportunities

* **P3 · Commitment.** Recording the action when physics creates it closes the gap left by observing only surviving tethers. Verify an actual failed attachment. In `river.ts:4244–4273` a loose obstruction can end a cast without credit, while a valid close anchor can award credit and also end the tether immediately. Check the hit, credit and end reason independently. Neither committed attempt may reopen the first rise.
* The mixed peer replay can detect divergent steering before the guest adopts host results. Retain the per-seat directions, stop ticks, source and first finish ticks through reset.

## Threats

* Rivals can alter the next launch or its timing. Keep the full field in the guardrails, including racers whose own controls never changed. Keep every failed visible comparison. A narrow player benefit remains separate from the two-point completion threshold and the stopping decision.

I found no remaining design blocker. Adoption still depends on the specified gameplay evidence and release checks.
