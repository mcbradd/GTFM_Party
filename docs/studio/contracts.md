# C01 • Shared examples v1

[Examples](fixtures/v1.json) · [First contract tests](../../tests/unit/studio/contracts.test.ts) · [Story dependencies](schedule.md)

Use these as small, independent examples before integrating. The example oracle only checks the listed cases. It cannot authorize a remote player, prove an interaction or replace a producer's validator. Run `node --test tests/unit/studio/contracts.test.ts` from the repository root. Add a new version and migration tests for incompatible changes. A new producer must reject unknown versions, check exact shape, bounds and permission, and replay the examples against its real consumer.

| Boundary | Producer → consumer | Required invariant |
| --- | --- | --- |
| Route | H01/H06 → G01 | Resolve Classic flags first, preserve existing course links and product-page precedence. Normalize a pasted match code to six uppercase letters. A Sandbox code stays a four-character string. Code shape selects a lookup, never authority or maker rules. |
| Local preferences | H12 → H13–15 and K41 | Local version 1 contains master, music and effects gains in [0,1], mute, captions, reduced motion, contrast, text size, input bindings, touch layout and presentation. Preview never publishes. Cancel restores snapshot. Ignore bad storage and retain session settings. System choices apply until overridden. |
| Shared settings | H18 → G01/G02 | Only the bound host pre-start may change allowed rules. A seed is an integer in [0,393216). Confirm its profile against the current generator at admission. A private style has no effect on match state. |
| Session | G01/G04 → H05/H10 | Match identity includes protocol, build compatibility, six zero-based seats with separate membership generations, mode, round, seed and epoch. Display seats 1–6. A guest cannot self-assign. Bind private transport identity before accepting input. Reject stale room, duplicate seat and incompatible mode before Ready. |
| Event | G02/G09 → K01/H31 | The example is a validated claim within a frozen Quick session. The host supplies last sequence, current epoch, membership, phase, tick window and legality independently. Reuse original receipt for duplicates. Recover gaps before applying. Resolve equal-tick claims as a set. A lost claim consumes nothing. |
| Result | G14/G23 → H05/H10 | Six positions in seat order, null for a miss. The first valid tick includes the last legal instant. Race has places and closing tick only. Quick has maker and six points. A board repeats the Quick settlement with distinct contest identity. Replay cannot apply totals twice. |
| Content | K15/K20 → K34/K42 | A sense and traits map to committed physical consequences. Removing noisy preserves support but removes the wake. Test realized effects and their absence in the world, captions, visuals and audio independently. |
| Recovery | G04 → K45/H23 | Checkpoint binds schema, rules, seed, epochs and last applied command. Import scene data only after validation and explicit collision handling. Never serialize private drafts, authentication or connection state into a public report. |

### Verification records

A component receipt contains its story and instance IDs, author, independent reviewer, platform, source and dependency digests, command, expected assertions, execution result and hashed artifacts per [C03](stories/release.md). A room receipt is a gameplay decision. Store them separately. Invalidate consumers of these examples on version change. Release proof always observes fresh public behavior.

From Node 24, run `node scripts/studio/checks.ts fast src/ui/roomExit.ts` with all changed paths, including old names and untracked inputs. For a milestone use `node scripts/studio/checks.ts milestone`. The output lists required checks. Run them separately and collect the job IDs, revision and artifacts. The planner refuses unreviewed workflow or npm script changes. Update the manifest only after classifying the new triggers, jobs and commands.

Keep C03 receipts alongside their evidence. C04 invalidates a receipt when a dependency changes. C05 reconciles the selected set with the reports and rejects missing, duplicate or stale reports. An artifact name alone cannot establish what ran. Check hosted logs and artifact contents before recording a pass. Never reuse a previous release's deployment, online match or jury.
