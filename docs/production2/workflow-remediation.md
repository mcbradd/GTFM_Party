# GTFM_Party workflow remediation

The Actions failure list on December 20, 2026 UTC contained ten runs. Run numbers below refer to [repository Actions](https://github.com/mcbradd/GTFM_Party/actions).

| Failed runs | Evidence | Remediation |
| --- | --- | --- |
| 50461563763, 50461702491, 50461992968 | Drift audit failed before job startup. The inline manifest command contained an unquoted YAML colon followed by a space. | Keep the block scalar from `e3b928c`. Run the audit on current main. Run 50598973491 passed. |
| 50477523657 | The steward received HTTP 405 merging PR 29. GitHub records the PR as merged shortly afterward. | Keep the 405/409 reconciliation in `95a9571`. Check the PR outcome and the steward on the new release. |
| 50562726968 | The match workflow checked out release `9cc0c19`, which predates the npm script. | Retain the release SHA guard from `4e68d89`. Verify the match runs against the published revision. |
| 50568533072, 50572014704 | The raised apple remained uncollected after a jump. The logs do not isolate the input or simulation cause. | Keep the bounded jump retry from `ba8f155` and verify each seat's credit before moving. |
| 50571795689 | A stopped runner at distance 31 kept braking outside the jump cue. | Retain braking only while moving from `634bbbf`. Verify all required shelf transitions. |
| 50585003516 | P4 stalled at 1/3 waiting for a temporary build message. The log cannot distinguish rejected placement from a missed message. | Keep bank clearance from `254b755` and placement confirmation from `9abdeee`. Check lift separately. |
| 50597214438 | P2 saw E Lift at the fallen tree with 1/3 items. The runner waited for contact even though the balloon was in activation range. | Respond to the local action prompt. Confirm a timed lift after either contact or activation. Preserve the build limit, distinct-item requirement and finish assertions. |

## Verification plan

1. Exercise contact, explicit activation and missing lift. A prompt alone must never satisfy the check.
2. Publish through Release. Check the public build SHA, the steward and the live drift audit.
3. Run the six-seat match on Pages. Require all six maker turns, independent credit, 35 finishes, one intentional miss, matching scores and rematch. Inspect logs for the actual revision and outcomes.

GitHub [reruns use the original commit and ref](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/re-running-workflows-and-jobs). Use corrected successor runs for verification. Replaying a superseded deployment against current Pages would fail its revision check.
