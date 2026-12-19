# W002 proposal-phase C storage

## Preregistered S4 check

Recorder owns this read-only check under the [S4 storage rule](storage.md#provisional-c-build-slot-booking), [dispatch resources](../lock/dispatch.json) and [production capacity rule](../production.md#calendar-and-critical-path). Measure aggregate C free bytes before, during and after one authorized single `npm ci` plus `npm test` lease. Record sample interval and timestamps, minimum free space, final free space, and author-confirmed start, finish and result. Use an idle lead-in and tail where possible. Keep other builds serialized and record unrelated load as possible noise in the aggregate.

| Check | Completion criterion | Failure control |
| --- | --- | --- |
| W002.S4.1 | Observe the entire lease, including install, build, browser and test outputs. Report maximum sampled drawdown from pre-lease free space and retained drawdown at completion. | Sampling after install or stopping before browser exit leaves the peak provisional. Flat or coarse sampling cannot prove an instantaneous upper bound. |
| W002.S4.2 | Round sampled drawdown upward for a single lease. Budget background drift and an independent retry while failed output remains. Price all 12 new authors' retained dependency caches at 400 MB each, with unit conversion and no cleanup credit. Keep the greater of 12 GiB or one additional measured peak free after those terms. | A too-low free-space example can clear a lease alone yet fail with future caches or retry included. Require a hold for that example. |
| W002.S4.3 | Recommend one lease only while the freshly sampled free space clears all booked terms and the proposal workload matches the observed suite. Preserve failed tests and reprice on changed workload or anomalous drawdown. | A second concurrent build, a larger suite or newly unavailable background allowance invalidates this booking. |
