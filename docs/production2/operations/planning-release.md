# Issue 3 · Planning publication

Release AH · 19 December 2026 UTC · [Publication checklist](drift.md#documentation-publication-remains-open) fixed in `870957b`, integrated as `b12d5cc`. The approved plans reached GitHub through [PR 33](https://github.com/mcbradd/GTFM_Party/pull/33). Pages served Classic. No Edition playtest, lock signature or Q12/Q18 credit follows.

## Source and tests

* [PR run 50477999330](https://github.com/mcbradd/GTFM_Party/actions/runs/50477999330/job/155753640509) attempt 1 tested head `719581ae37a4132bf108c1eddf2e55d287ca5190` on base `6a997bda2cd5a5245a8b69336398776dfc80919d`. Those are the second and first parents of main `a82dc606e8ef58ded8e86621b8d0f0384cc3a5bc`. The head, PR test merge `c2f1b32` and actual merge share tree `32a91ae80c8b5f40ba53456930f476ece76cace6`. Hosted PR and main each passed clean `npm ci` and `npm test` with 56 unit and 18 browser cases.
* Release checked the 72-path diff and whitespace. Only README and the planning directory changed. Executive matched all 72 GitHub blobs to local files and received HTTP 200 for the [2.5 cover](https://github.com/mcbradd/GTFM_Party/blob/a82dc606e8ef58ded8e86621b8d0f0384cc3a5bc/docs/production2/APPROVED.md).
* Integrator reported local passes at `719581a` (33.8 s) and `bd4643b` (33.814 s, 56 unit and 18 browser). The latter was a warm rehearsal on a later integration with local operations records. Neither duration measures cold setup or hosted delivery.

## Deployed evidence

Both main runs passed test, deploy, verify and publish-report on attempt 1. For each, Release downloaded both ZIPs, checked GitHub SHA-256 digests, matched all 20 Pages files to the manifest and all six verified-report files to the pinned report tree. Hosted `npm run live` passed 18 browser scenarios per build and the audit matched 20 public files each.

| Main and run | Build UTC | Pages artifact and ZIP SHA-256 | Verified report artifact and publication |
| --- | --- | --- | --- |
| [a82dc60 · 50478178384](https://github.com/mcbradd/GTFM_Party/actions/runs/50478178384) | 10:53:38.809 | 17305514665 · `1ac7d024cf8bc547624df07aba8266299c3cd478bcc072f78ba2ada945d797e0` | 17305934011 · [36da70c → fc3f196](https://github.com/mcbradd/GTFM_Party/blob/fc3f1968af651a0e69a218372a1af910d737abb2/README.md) |
| [233bb80 · 50478512781](https://github.com/mcbradd/GTFM_Party/actions/runs/50478512781) | 10:57:09.580 | 17305983329 · `091b506cb453effd5003fb4561bd799d4cc21d91a601b58bdaf4f4ba1c12fa60` | 17306491122 · [fc3f196 → ad0cda9](https://github.com/mcbradd/GTFM_Party/blob/ad0cda986e5b2fcd4432479598ba3184ec8d0cda/README.md) |

Integrator saw the public heading, canvas, footer and matching SHA and time on the first build via Playwright. Release extracted its tested tar into clean local `dist` and matched all files over HTTP under `/GTFM_Party/`. The [hosted verification](https://github.com/mcbradd/GTFM_Party/actions/runs/50478178384/job/155755859587) and first report preserve public evidence including three courses and two CPU tactics. By Release's independent fetch the public build had advanced.

[PR 34](https://github.com/mcbradd/GTFM_Party/pull/34) preserved the planning links and identical `docs/production2` tree `fa9e8b39798f7a15f905af97b382d80c23d1607e`. At 11:00:22 UTC Release finished matching all 20 public files to that successor's own artifact. Fresh [build metadata](https://mcbradd.github.io/GTFM_Party/build.json) before and after matched `233bb80a06b0a2d5edbe055829afff087b9a939e` and its build time. These are dated observations. This local record was outside both published revisions.
