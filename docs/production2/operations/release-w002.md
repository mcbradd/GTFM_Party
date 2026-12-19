# W002 · A2 contract release checklist

Issue 3 · W002/F01.r3/Release/5.checklist/1 · Release AH (/root/release), slot 1 · Executive appointment 19 December 2026, 16:22:31 UTC. Checkout wp-release, branch wp/3-release-001. Sole record here. This .1 appointment permits checklist and isolated paper controls only. No build, install, publication or release observation. Actual evidence needs a separate signed .2 appointment.

## .1 · Scope and success criteria

Preserve [W001](release-37.md), [release identity and drift](drift.md) and [main 36](bindings/main-036.md) controls. The release target is **Classic**. Approval of C1–6 records and isolated Edition codec interoperability implies no playable Edition, sample, physical device result, Q12, Q18 or final qualification.

| Source boundary | Frozen reference |
| --- | --- |
| Main after PR 37 | `8d85646c356adc01198dcdf6735bb58a8a054a93` |
| Approved A2.4 | `fa715d9808d650f9cb59ae82cf184f9c96645dc9`, parents `450ee858cd05b30b38cc0e74d4ed72fc4d33ef8f` then `4462f95912fe82e1a379a05b32ca154cd353481b` |
| Executive integration | `6b50a0bf826f19c14b65c019945be41881595df5`, parents `4462f95912fe82e1a379a05b32ca154cd353481b` then approved A2.4 |
| Both trees | `71cc1143a448e24977638cd7ccfb785d8fb879ce` |

1. **HEAD.** Require a signed final head on feat/edition-contracts. Verify ordered parents and trees above, 47 reviewed proposals, test-first ancestry, repairs and independent A2 decisions. From Executive integration allow only the two anticipated binding documents after exact paths, blobs, commits and parentage are reviewed. Pin final SHA and tree anew. Reconcile main, workflows, locks, README, welcome assets, Classic and community data against the approved scope.
2. **PR.** Require green required checks, CodeQL and successful **Run npm test** in `test` of `Release PR <number> base <full SHA>` at the actual head and current base. Compare event, workflow path, tested merge parents in base/head order and tree to the eventual approved main merge. Require clean Node 24 install, type and worker checks, design, all discovered unit cases including A2, production build and both Chromium profiles on PR and main. Inspect failures, skips, retries and logs. Record counts by suite.
3. **CUT.** Require green `Release <full main SHA>` jobs test, deploy, verify and publish-report on one traceable release. Record workflow run ID, number and attempt, deployment URL, version including number.attempt, full SHA and UTC timestamp. Download that run's single tested github-pages archive, check ID and SHA-256, extract clean dist and preview under /GTFM_Party/ on the assigned lease. Compare every artifact entry and digest to fresh served bytes. Check build metadata, session resources and fresh acquisition before and after verification, including report publication. Never substitute a rebuild.
4. **PLAY.** Require hosted `npm run live` plus independent Classic checks on the artifact and public browser. Inspect heading, canvas, audio, footer version and short SHA, exact UTC datetime and visible local time for en-US Los Angeles and en-GB Kolkata at 667 × 375. Retain screenshots. Distinguish ordinary Classic from the A2 test's in-memory `EditionContractProbe` injected after startup. Require its absence on clean load and no probe bundle, fixture or alternate entry in the published files. Record C1–6 round trips and refusals separately even when the harness runs against the public origin. No Edition UI is expected.
5. **LINKS.** Inspect GitHub landing at the accepted revision and current default branch. Compare README and welcome SVGs, alt text, four actions and anchors, plans, issue 3, issue 5, contribution instructions, legacy anchors and collection/report links. Require all three boards and two tactics plus any newly accepted entries reconciled through review. Compare exact kind, slug, source blob, public URL, Play board or Watch bot action, first status and unavailable Host/Join. Check unknown fallback. Preserve leases, intake, accepted delivery and credit.
6. **REPORT.** Compare verified-report archive digest, exact file set and published tree, previous report parent and non-force update. Require correct version, revision, run, time, every accepted outcome, links and credits. Compare published manifest against the tested artifact and rerun the repository audit on the same live revision. Recheck current main, public identity and report head.
7. **DONE.** Sign dated .2 evidence separately with paths, digests, job URLs, controls, outcomes, failures and limitations. Return to Executive, Auditor and Cross for independent acceptance. If identity, scope, status, report or coverage disagrees, retain the evidence and timestamps, mark open and notify Executive immediately. Require signed impact, owner, amendment where needed and rerun on the exact reviewed revision. Record successors separately. Never transfer a green result, edit another owner's evidence or suppress Classic deliveries. Executive owns merge and public decisions.

## Synthetic refusal procedure

After this commit use a complete invented receipt with distinct fixed values for the fields below. Compare exact field sets and values to the frozen reference. Change one field per trial and require only the named failure. Remove the second locale entirely. Require an intact copy to pass. These checks challenge the receipt rule only. During .2 require real source, workflow and browser evidence for every field.

| Group | Single changes that must fail |
| --- | --- |
| HEAD | Reversed parents, foreign third binding, wrong head, stale PR base, wrong merged tree |
| PR | Skipped nested suite, missing required check |
| CUT | Last SHA digit only, one millisecond only, changed attempt, replaced archive with same version, one resource mismatch |
| PLAY | UTC shown as local, missing Kolkata, codec exposed before injection, codec counted as gameplay |
| LINKS | Missing action, wrong tactic kind, absent accepted board |
| REPORT | Stale manifest, wrong predecessor, forced push, unapproved drift |
