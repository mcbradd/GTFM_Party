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

## .2 · Signed evidence, 19 December 2026 UTC

**PR passed.** [PR 37](https://github.com/mcbradd/GTFM_Party/pull/37) changed 51 paths. No changes to Classic source, community data, workflows or browser tests. A1 `ee7acc1` precedes runner `0f0e457`. Q01 `f9167ab` precedes oracle `c024189`. The PR probe `2135948c78b19b0a934875cf0360b072ba34f66f` and main `8d85646c356adc01198dcdf6735bb58a8a054a93` have these identical identities.

| Item | Git object |
| --- | --- |
| Base | `2693c9ad95deb1c7ca7244060ebaee4561900e61` |
| Head | `b4c46772b1d6f9b9708b40a4b41dfae45df4a03a` |
| Tree, also checked locally at 2d4b3e6 | `a57f46979b2c5cb644f093a8fa29f5b352dc9c84` |

CodeQL and [PR test](https://github.com/mcbradd/GTFM_Party/actions/runs/50482579801/job/155767646414) passed. PR run 56.1 and [main test](https://github.com/mcbradd/GTFM_Party/actions/runs/50482736187/job/155768132296) each passed clean install and `npm test`, including worker type checks, nested Q01 discovery, 99 unit and 22 Chromium tests.

**ID passed.** Isolated `scripts/live.mjs` using synthetic fetch, intercepted browser dispatch and immediate retries. Changing the last SHA digit or adding one millisecond each exhausted 24 checks with zero launches. Exact metadata dispatched once. With Node 24.16.0 and npm 11.13.0 after local `npm ci`, the actual A1 runner rejected shard attempt 57.2 and separately a substituted archive digest before any tests. The intact plan passed 99/99 with zero skips. The footer comparator rejected a dropped locale and substituted UTC label with unchanged machine time. These refusal probes used no public mutations.

**CUT passed.** [Run 50482736187](https://github.com/mcbradd/GTFM_Party/actions/runs/50482736187), number 57 attempt 1, [deployed](https://github.com/mcbradd/GTFM_Party/actions/runs/50482736187/job/155768566174) the single tested Pages artifact 17308095744. ZIP SHA-256 `3cbc4297237749db7a6c9a90e6dbda5d05067ce9268b634e3d162e791bf1021d`. Verified this digest before extracting the tar into clean dist. The previous preview was retained separately. Ten title and community checks passed on port 4181 under /GTFM_Party/. The preview shell warned of a missing temporary cmd_intercept.py, but served the exact expected build and completed the suite.

**PLAY passed.** [Hosted verification](https://github.com/mcbradd/GTFM_Party/actions/runs/50482736187/job/155768642153) downloaded that artifact and passed 22 live tests. Release independently repeated ten title and community cases on [public Classic](https://mcbradd.github.io/GTFM_Party/) in desktop and phone Chromium profiles. At 667 × 375 the footer showed `v0.1.2+57.1 / 8d85646`, `3:39:14 AM PST` and `17:09:14 GMT+5:30` respectively in the two prescribed locales. Both dated 19 December, datetime `2026-12-19T11:39:14.087Z`. Each board (ember-arch, opal-forks, pearl-plaza) and tactic (amber-jump, ember-jump) disabled Host and Join, started via its named action and displayed the requested ID. No physical handset claim.

**FILES passed.** [Publication](https://github.com/mcbradd/GTFM_Party/actions/runs/50482736187/job/155769016179) advanced live-report without force from `6ad79ac386a71ea133724768ca6d62970f45fabb` to [169088ea868df4e473a2cb5ca69a68c738a6f98a](https://github.com/mcbradd/GTFM_Party/blob/169088ea868df4e473a2cb5ca69a68c738a6f98a/README.md). All six blobs matched verified-report 17307752331, ZIP SHA-256 `ef3bb5054ba5fe8266a9af5fd93224c5c26db67432bf0afead571dadbb489f20`. All five links matched. The manifest matched all 20 archive files. Hosted audit and independent public audits before and after report publication matched all 20. Fresh build metadata remained identical from 11:40:56 through the last observation at 11:42:09 UTC.

**CLOSE · Release AH /root/release.** Signed against preregistration `add03432689fdde72da3f37199f2c0869d1fa330`. Local ignored `release37.local/` contains logs, ZIPs, probes, screenshots and receipt. SHA256SUMS digest `7c920f7552bad54f474d7505dc121f0cab02d4611c161f1a56a0266c9edd687c`. Both ports clear. This is a dated Classic release record, outside the deployed tree. Independent acceptance remains with the assigned reviewers.
