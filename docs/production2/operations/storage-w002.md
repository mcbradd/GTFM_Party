# W002 proposal-phase C storage

## Preregistered S4 check

Recorder owns this read-only check under the [S4 storage rule](storage.md#provisional-c-build-slot-booking), [dispatch resources](../lock/dispatch.json) and [production capacity rule](../production.md#calendar-and-critical-path). Measure aggregate C free bytes before, during and after one authorized single `npm ci` plus `npm test` lease. Record sample interval and timestamps, minimum free space, final free space, and author-confirmed start, finish and result. Use an idle lead-in and tail where possible. Keep other builds serialized and record unrelated load as possible noise in the aggregate.

| Check | Completion criterion | Failure control |
| --- | --- | --- |
| W002.S4.1 | Observe the entire lease, including install, build, browser and test outputs. Report maximum sampled drawdown from pre-lease free space and retained drawdown at completion. | Sampling after install or stopping before browser exit leaves the peak provisional. Flat or coarse sampling cannot prove an instantaneous upper bound. |
| W002.S4.2 | Round sampled drawdown upward for a single lease. Budget background drift and an independent retry while failed output remains. Price all 12 new authors' retained dependency caches at 400 MB each, with unit conversion and no cleanup credit. Keep the greater of 12 GiB or one additional measured peak free after those terms. | A too-low free-space example can clear a lease alone yet fail with future caches or retry included. Require a hold for that example. |
| W002.S4.3 | Recommend one lease only while the freshly sampled free space clears all booked terms and the proposal workload matches the observed suite. Preserve failed tests and reprice on changed workload or anomalous drawdown. | A second concurrent build, a larger suite or newly unavailable background allowance invalidates this booking. |

## Recorder findings · 2026-12-19 UTC

Read NTFS C free space at roughly 250 ms intervals and retained extrema in two-second groups from 12:44:09 to 12:46:45 UTC. These are aggregate volume readings with background activity included. They do not resolve individual files or sub-sample peaks. No installs, builds or cache removal ran in the Recorder checkout.

| Observed author lease | Result | C drawdown |
| --- | --- | ---: |
| B18 fresh `npm ci`, 12:44:22.180–12:44:26.552 | Dispatch-B reported exit 0. Compared the lead-in to the immediate tail. | 401,952,768 B |
| B17 paired `npm ci` and `npm test`, 12:45:44.146–12:46:27.698 | Animator reported both exit 0 at `f023231`. Tests began at 12:45:48.634 and passed 22 browser cases after the preceding checks and build. The dependency tree already existed before this reinstall. | 431,484,928 B gross, 25,071,616 B net |

B17 had 33,820,274,688 B free before reinstall. Free space rose to 34,226,688,000 B during reinstall and reached a minimum of 33,795,203,072 B during tests. Use crest-to-minimum for this budget so the released dependency bytes are counted when reallocated. Final C free space was 33,797,349,376 B (31.476 GiB). The sampled tail fell another 12.23 MB after the suite. No failed full-suite retry or browser installation was measured.

## Admission for the same proposal workload

Book **1 GiB for one active lease**, more than twice the gross sampled drawdown, plus 1 GiB for a complete retry while the first attempt is retained and 0.5 GiB for background drift. Keep **12 GiB** free after all bookings. Reserve another 7.2 GiB for the 12 remaining authors. That consists of 4.8 GiB for dependency trees at 0.40 GiB each, rounding up the 400 MB planning estimate and the observed fresh install, plus 1.2 GiB each for checkout and retained output growth at 0.10 GiB per author. Checkout and output terms are planning allowances. Count no cleanup credit because owner cache removal is blocked under current execution policy.

One serialized lease requires **21.7 GiB free** with all 12 authors still budgeted. The final reading cleared that floor by **9.776 GiB**. The planted 17 GiB control leaves 14.5 GiB without future authors and only 7.3 GiB with their growth, so the full calculation holds it. Resample at each lease and update the remaining author forecast as their actual footprint becomes included in the free-space reading. Hold and reprice on greater drawdown, additional retained failures, unfamiliar package or browser installs, larger outputs or a changed workload. This recommendation applies to the current proposal suite on an otherwise serialized runner.

Signed by Recorder SH `/root/wp_recorder` for W002-S4.storage, 2026-12-19 UTC.
