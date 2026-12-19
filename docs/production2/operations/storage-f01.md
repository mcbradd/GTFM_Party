# F01 and qualification storage admission

## Preregistered S4 reprice

Recorder owns this recheck against the [production reserve](../production.md#calendar-and-critical-path) and [W002 measurement](storage-w002.md). Before admitting a changed workload, confirm the candidate and lease roster with the Executive. Count new checkouts and new dependency trees separately by role, counting reused checkouts and no-build readers distinctly. Confirm the number of planned cold and retained copies without inspecting other contributors' files.

| Check | Done | Negative control |
| --- | --- | --- |
| R1 · Observe | Sample aggregate C free space around a single authorized author or integration lease. Record phase boundaries, commands, revision, sampled minimum and final free space. Preserve timing or scope gaps. | A sample started after install omits that phase. A passing smaller suite cannot validate a heavier workload. |
| R2 · Book | Price the active lease, a full separate retry, remaining checkout and install growth, output growth, and background allowance. Leave the greater of 12 GiB or one additional measured peak free. | A no-build reader must not be charged an install. A plan that omits failed-output or pending copies must turn to hold if the corrected forecast crosses the reserve. |
| R3 · Limit | State which leases can run from the current measurement, what still needs measurement, and the conditional next floor. Keep D limited to the existing non-sensitive synthetic scope and carry the P3 failure forward. | An unmeasured full qualification, parallel build, or sensitive evidence capture cannot borrow approval from this check. |

## Findings · 2026-12-19 UTC

After all 29 W002 proposal authors started, sampled C free bytes about every 250 ms from 13:45:08 to 13:51:36 UTC. Scribe `5f69a7b` ran 108 unit and 22 browser tests using existing dependencies, ending at 13:45:50.115. Sampling captured its tail. Because the start is unconfirmed, its partial drawdown was excluded from the peak decision.

The complete Integrator `.4` lease ran on `a316d4210ef4577e2ad1e82ac22315fd95da6ea3`, tree `0e20c65b10cda67cdecdcf95480616efc00889e6`. The dependency lock, test scripts and browser config matched the W002 measurement base. `npm ci` ran 13:50:33.557–13:50:38.160, then `npm test` ran 13:50:38.165–13:51:20.557. Both exited zero. The full suite passed 529 unit tests with zero skips and 22 browser tests. C began the install at 28,943,233,024 B free, reached 29,350,182,912 B as the existing dependency tree was cleared, and bottomed at 28,934,586,368 B. Gross sampled drawdown was **415,596,544 B**, with an 8,646,656 B net drawdown from the command-start reading. Test exit showed 28,948,025,344 B free. The tail at 13:51:36 showed **28,946,874,368 B free (26.959 GiB)**. Adjacent free-space drift between authors was about 15.6 MB. Aggregate readings include background activity and can miss sub-sample transients. No cold browser install or failed full-suite retry was measured.

### Copies and role limits

Joined the [W002 freeze](bindings/W002.json), [orders](../lock/orders.ndjson) and [roster](../lock/roster.ndjson) at EP `a894bf2` to registered worktree names. Existing installs are credited where prior signed runs established them. No other contributors' contents were inspected.

| Scope | New C checkouts | New dependency trees to book |
| --- | ---: | ---: |
| F01 contract freeze | 1, Logic. Integrator and Cross reuse their trees. | 0. Integrator reuses its install. Cross and Logic inspect without builds. |
| Q02–17.red and A7 inputs | 14, for Adversary, Archive, Census, Dynamics, Endurance, Inspector, Ledger, Parity, Restore, Screening, Steward, Strategist, Tactician and Transport. Release reuses its tree. | Up to 14 for runnable red suites. Release's [W001 receipt](release-37.md) documents a local install. Transport, Parity, Strategist and Steward also own the four A7 inputs. Steward owns Q16 and Q17. |
| Audit and Q.ready | 0. Auditor reuses one checkout for all seven Audit records and Q.ready. | 0 for Q.ready coverage and custody inspection. Book at most 1 for executable Audit controls if required. |
| Later A7 implementation | 1, Examiner, after Q.ready and the four inputs. | 1. This is a retained-capacity reservation. The A7 tool suite requires its own workload check before dispatch. |

Q01.red is the precedent for an independent small test, controlled failure and separate oracle using the existing runner. Its Packages checkout is already on disk. The full later qualification runs require separate capacity checks.

### Admission

Use **1 GiB** for one active lease, **1 GiB** for a full retry with the first attempt retained, **0.5 GiB** for background demand, and **12 GiB** untouched. The larger observed W002 peak was 431,484,928 B. The post-A2 ceiling adds 6.4 GiB for up to 16 dependency trees at 0.40 GiB each, 1.6 GiB for 16 new checkouts and 1.8 GiB for retained outputs from 18 potential software authors including Integrator. The last two use 0.10 GiB per copy. Owner cache removal is blocked under current execution policy. Credit no cleanup.

The **23.7 GiB** immediate floor covers F01 and the Q/Audit/A7 preregistered inputs. Including later Examiner growth brings the ceiling to **24.3 GiB**, leaving **2.659 GiB** at the last C sample above all bookings. A 22 GiB control appears to leave 19.5 GiB after one lease, retry and background, then falls to 9.7 GiB after all copy growth and is held. Keep one heavy lease. Resample before each grant, credit booked copies only after their bytes are reflected in the reading, and reprice new dependencies, browser installs, materially larger tests, output growth or additional retries.

The existing [D disposition](storage.md#executive-disposition--2026-12-19-1054-utc) still allows only bounded, non-sensitive synthetic evidence. P3 remains adverse, strict remote isolation is unverified, and the full R4 wave remains on hold. This reprice reserves no D capacity for new captures or build relocation.

Signed by Recorder SH `/root/wp_recorder` under `W002/S4-reprice/Recorder/0/1`, 2026-12-19 UTC.
