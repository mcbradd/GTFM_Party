# GTFM_Party · Independent game programmer review · Loop 03 v1

**Changes required before implementation.** Issue #3 needs six racers to make independent launch choices that work with ordinary delayed controls, with each peer agreeing on the first action, pickup and finish.

Reviewed [spec v1](../spec-v1.md) at `deedb1abc8e7941415e5ad75710efc04b0b0da44`, blob `d11263330c9874963da12042fa206349461d1d28`, against game `161b435`, [QA](../qa/README.md) at `82fe59c` and the [paired diagnostic](../rising.md). I read the raw cue traces. These findings concern design and earlier experiments. No candidate or public match was tested.

## Strengths

* Holding the ground approach through activation isolates a useful decision. The 64 recovered historical starts and seven single-seat repeats support the launch hypothesis. Preserving the line action is important. On 140843 a small change before attachment separated a receipt from a miss.
* The [addendum](../comparison.md) keeps all 192 new rooms in one comparison. The 396 diagnostic gains cannot establish the two-point primary. Among 37,224 prior-recipe starts only 139 missed after a steerable launch. Recovering all 139 alone adds about 0.37 percentage points. Keep any narrow release decision separate from the benchmark verdict.

## Weaknesses

**P1 · A delayed step correction can lose the tool** (lines 25–26, 36, 45). In `river.ts:3899–3910,4003`, lateral input replaces automatic alignment. On a stationary axis, eleven full-direction steps at 280 units/s move 25.67 units, beyond the 24-unit detachment limit. From 16 units the remaining margin lasts less than four steps. The normal input delay alone is ten steps (`party.ts:1322,1390`). Of the 99 prior-recipe cue starts with active intervention, 83 lasted under ten steps. These are CPU intervals, not measured player responses.

Require neutral or location-only guidance on steps unless the advised hold and release can remain safe through input latency and the missed window. Check the projected next displacement against the moving axis every CPU tick. Exercise a slow guest with real release delay, a missed 12-step window and a deliberate held direction. Verify guidance cannot demand a late save and the game never rewrites input.

**P2 · The sampled policy can reverse repeatedly** (line 37). A 12-step full-speed command moves 28 units. A 14-unit offset can therefore alternate signs forever outside the ±12 neutral range. In 20 of 713 active raised `stock-cue` starts I found both directions. On 147731 block 0, maker P2, P1 lifted from x 3074.313 toward 3088. Across 82 steps the trace shows 46 right, 36 left and zero neutral. Receipt came at 2155 and finish at 3859.

Specify how the controller stops on sufficient alignment or crossing without immediately chasing back. Distinguish neutral input from returning control to ordinary lane steering. Replay that case and verify actual input signs, no repeated reversal, receipt, landing and finish. Report the changed policy separately from the pilot.

## Opportunities

Use existing `chalkSupply` identity and the per-seat simulation step. Keep preview and rendering read-only. Compare actual launch, end of powered motion and later supported landing separately. A post-landing nearest sample cannot prove a flight pickup.

## Threats

**P3 · First commitment can vanish before observation** (lines 34–38, 46). A shot can create a tether, mark the tool ridden and clear the tether on a loose obstruction within one step (`river.ts:4214–4249`). Sampling only surviving motion could reopen steering on the next kit. Retain the first actual commitment through cancellation and retry. A rejected press alone does not count.

Require a focused six-seat mixed CPU host/guest replay at different frame rates. Include a failed shot, late supply, simultaneous receipt and reset. Compare commitment, sampling ticks, requested and applied directions, end reason, contact, doses, credit and first finishes before the guest result packet replaces them. Keep the six-client published proof.
