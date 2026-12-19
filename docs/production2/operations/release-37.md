# W001-PR37 · Toolchain release

Issue 3 · Release AH (/root/release) · Executive dispatch 2026-12-19 11:37:08 UTC · slot 1 in wp-release, ports 5181 and 4181. Scope is the A1 runner and Q01 discovery cut on Classic 0.1.2. No Edition sample, Q12, Q18 or final qualification credit.

## .1 · Acceptance before observation

Apply the [release checklist](drift.md#documentation-publication-remains-open) and [main 36 controls](bindings/main-036.md) to PR 37. Only this record and ignored evidence are writable. Executive owns merging. Stop and report unexpected drift. Preserve original failures.

| Case | Procedure and definition of done |
| --- | --- |
| PR | Verify actual head, base, changed scope, test ancestry, tested merge tree and green required checks including clean install, worker and nested unit discovery, build and existing browser suite. Require exact merged tree and parents. |
| ID | In isolation present a wrong full SHA with correct time, then a correct SHA with wrong time. Require refusal before browser launch. Separately reject changed attempt, different Pages digest despite recovered version, visibly wrong localized time despite matching UTC and missing locale. Accept an intact positive. Never mutate live data. |
| CUT | Bind green main test, deploy, verify and report to the exact run ID, run number, attempt, SHA, timestamp, hosted version, deployed URL and single tested Pages artifact. Check archive digest, extract into clean dist and preview under /GTFM_Party/. Never substitute a local rebuild. |
| PLAY | Compare public identity before and after. Exercise Classic via the public URL, including board and tactic links, visible version and short SHA, machine UTC and localized footer in en-US Los Angeles and en-GB Kolkata at 667 × 375. Retain screenshots and outcomes. |
| FILES | Require matching deployed paths and bytes for every artifact file, matching verified report archive, published tree, predecessor and non-force push. Reconcile navigation for every accepted entry, report and audit against this same main. A different release cannot certify this one. |
| CLOSE | Record exact evidence, results and limitations, check diff and sign a separate local commit. Leave missing or failed checks open. No public changes from this checkout. |
