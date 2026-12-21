# GTFM_Party · Independent game programmer review · Loop 01 v1

**Changes required before implementation.** Issue #3 depends on six racers being able to take either physical route while every device agrees on movement, equipment and first finish ticks.

Reviewed [spec v1](../spec-v1.md) at `0c52a0e771f9ff18e283fadfc67ece458993b909`, blob `d5dd6815d19e68287ba46ba69b0bc5ba16f30cb8`. I checked source tree `ef27223ba653bc93f2f1c4cb022e94db67e89fe9` at `b868a2c` and read the discovery and extended traces. This is a design review. No candidate or public match was tested.

## Strengths

* The geometry is feasible without changing a collider. In `collapse.ts::field`, the mill column's bearing is at 2978. The grip rule in `airspace.ts` gives 2978 ± (147 − 15), each with 14 units of tolerance. The six viaducts and roof share this calculation. A neutral anchor, matching cap and real footing are appropriate safeguards.
* The [pilot](../qa/README.md) kept both vulnerable shared-line finishes where unrestricted aiming failed. I confirmed 187409 and 41795 P1 first rode P4's line, then used their pole, then chalk. The distinction between a chosen kit and actual travel matters.

## Weaknesses

1. **Host and guest can disagree silently** (lines 36–47, 58). In `party.ts`, only the host runs `buildForCPUs`. Guests receive accepted builds and typing masks and run `tick` themselves. If a rival claims skis mid-draft, a rejection can change the host's failed set alone. Using that set to choose between dropping and walking could send the CPU in different directions on different devices. The guest's `finish` packet then overwrites its own finish ticks. Equal score exports cannot detect the fork. The public runner uses six human-controlled seats and the sampler runs a host alone.
2. **“Ground effect” and “budget” lack executable boundaries** (lines 43–47). `raceChoices.ts` includes sails and brakes in land choices. Neither earns credit by walking. In the extended 165103 P2 trace the sail was accepted at 4536, skis at 7362 and bicycle at 8658. Only fins and stairs counted. `river.ts::travel` checks the currently worn role, excludes cargo and gates stride by momentum. Acceptance, one attempted step and even prior ownership are insufficient. The product specifies seven builds. I found no count check in `buildCrossing` or `buildForCPUs`. Of 175,752 discovery starts, 48 reached seven and none exceeded it.

## Opportunities

* Keep draft retries host-only. Update side, drop and movement state once per shared physics step from state available on every device, including the current typing bit and accepted equipment. Clear it on round reset. Require one focused six-seat host/guest replay with CPU movement, differing render cadence, a refused recovery draft and a reset. Compare side, layer, position, doses, assist keys and first ticks **before** applying host results. Keep the six-client public match intact.
* Specify the grounded roles `roll`, `stride`, `race`, `pedal` and `skate`. Require the seat's equipped item and an unused `useKey`. Check actual credit after movement. At seven accepted builds, use owned gear or exhaust options without another suggestion, draft or fallback through generic land choices. Verify a denied word consumes no build. A fresh Down press at layer zero can drop through the roof (`river.ts:4279`). Check stable support after each drop and forbid that extra press.

## Threats

* **A misleading primary metric** (line 55). The [observer](../../../../scripts/level-study/instrument.mjs) rounds the body after physics. The [pilot](../qa/replay.mjs) accepts ±15. Preserve historical evidence and instrument both comparison arms with unrounded `rising.x`, `start`, `hook` and the launch support, captured at the actual funded chalk start (`river.ts:3943`). Require the intended elevated mill cap and ±14 inclusive. Test the boundary and just outside it, a shared line then pole, and a failed first chalk climb followed by a switch. Never substitute the later side to improve the result.
* **A false action cue** (lines 30–32). Despite valid contact, `ascend` needs neutral steering and the current rope can take priority. Check an in-band moving player, held Up on landing and a rope arriving before the press. Cue stop, release or rope as appropriate. Assert the actual resulting tool and dose change.

I would sign a revision that closes these state, credit, contact and measurement gaps. No generator, scoring or packet change is needed to address them.
