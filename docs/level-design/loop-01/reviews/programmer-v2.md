# GTFM_Party · Independent game programmer review · Loop 01 v2

**Signed off for implementation.** I approve [spec v2](../spec-v2.md) at `7763f148135a20a001fe4081da3c1ab6a9074ae3`, blob `3d2af9fee265a1dfe0cd27a6a5be2b202b24bdeb`. All four [v1 concerns](programmer-v1.md) are resolved in the specification. The #3 outcome is six racers choosing a supported ascent independently while all peers agree on credit and first finish ticks.

I checked the revised requirements against the unchanged game sources at `b868a2c`. This decision covers the design only. Implementation, paired comparisons and published gameplay remain unverified.

## Strengths

* **P1 · Replay.** Movement uses shared state once per tick. Host refusals and scheduling stay private. The mixed six-seat replay compares each device before `party.ts::applyPacket` replaces guest finishes. A contested draft, different render cadences and a reset make this a meaningful check of agreement.
* **P2 · Recovery.** The five roles match grounded `river.ts::travel`. The rule checks current equipment, creator and unused key, resets stride momentum and checks the earned effect. The seventh build closes the draft path while preserving use of worn gear. Stable support, fresh presses and the layer-zero stop prevent the recovery control from dropping through the roof.

## Weaknesses

* A read-only target helper alone cannot guarantee replay. The original bank wait at `party.ts:3116–3118` consults host drafts. Apply v2's shared-state rule to that existing wait as well. At a refusal, verify identical motion through the next accepted build.
* A roof with no remaining remedy can still leave a racer short. V2 correctly preserves the miss and normal end controls. The implementation must avoid falling through to the ordinary land list after exhausting options.

## Opportunities

* **P3 · Measurement.** The precise first funded start, intended cap and actual landing can be observed without changing collisions. Carry that observation past the normal end of `rising` at `river.ts:3999` until `land` confirms the cap. A later successful switch cannot repair an aborted first observation. The historical rounded traces remain separate.
* **P4 · Controls.** The stop, release and fresh upward press sequence matches the input and jump-buffer checks. The contested rope case verifies which tool moved the racer and what was spent.

## Threats

* A faster split on a selected course could still cost another seat a finish. The two controlled side choices, vulnerable P1 cases, maker recovery, fresh paired panel and individual loss review make that risk testable. The pilot cannot substitute for those results.
* Matching score exports alone would still hide a simulation disagreement. Preserve both the pre-results replay and the independent six-client published match.
