# Issue 3 evidence storage

Recorder owns this L0 prerequisite and this file on `wp/3-recorder-001`. Producer receives the bounded result for the lock and owns decisions to reserve capacity or hold a wave. The input is the [production capacity rule](../production.md#calendar-and-critical-path). The output is a local storage decision with a capacity model to update at each batch. The recorder harness and media capture require later authorization.

## Preregistered L0 checks

Record the check time, exact scope, observations, failures and their effect on the lock. Inspect only drive metadata, the dedicated path and its ancestors, and local share and configured sync-root coverage by path. Report share overlap and management-query status without exporting unrelated paths, share names, ACL identities or account data. The probe may create missing project directories and one new inert marker within `D:\GTFM_Party-Evidence\issue-3`. Check path boundaries before writing. Leave existing files, shares and settings intact.

| Check | Definition of done | Example that must hold the affected work |
| --- | --- | --- |
| S1 · Local and isolated | D is fixed NTFS. The canonical evidence path is a dedicated project directory outside the checkouts. Check the assigned root and its parent for reparse points before writing. Give each contributor or cut its own subdirectory before capture, with separate mutable working data and immutable accepted evidence. | A mapped drive or parent junction makes the apparent D path a redirect. Refuse to write there. |
| S2 · Writable | Create a new short marker using exclusive creation, close it, read its full known payload back and verify its exact length. Verify only its metadata. | A write succeeds to a temporary location or the payload reads back truncated. The actual evidence path remains unverified. |
| S3 · Unshared | Check local SMB mapping paths against the evidence path, including ancestors, direct shares, nested shares and administrative mappings. Check known local sync-root coverage. Confirm the designated local target is outside sharing and sync scope before releasing it for capture. Record any coverage gap with a producer-owned route to recheck it. | An ancestor share covers the evidence tree, or the SMB query fails with access denied. Treat an exact-name miss or an incomplete visibility check as insufficient. A known sync root that contains the target also blocks capture. |
| S4 · C slot headroom | Record current free space and budget per active build slot for checkout, install, expanded build, browser profile, test output, temp peak and a failed retry. Leave the greater of 12 GiB or one additional measured peak, increased as needed for background demand. If only estimates exist, show sensitivity and require a measured peak before opening a build batch. | A forecast fits current free space but consumes the headroom needed for a failed retry or extra peak. Serialize or rebook on a verified local work volume. |
| S5 · D wave headroom | Price views, audio channels, setup and trace bytes for the forecast, the largest retained failed pass and the next working set as three independent terms. Compare their sum against current free space and hold unknown or overlarge waves. Reprice using measured channel bytes at G3.D and at each batch. | Six Q08 camera streams fit in one pass. A retained failure and replacement with the R4 stereo stress case overflow the volume. Keep both attempts and hold the wave. |

The planned production transfer uses digest-matched immutable per-cut folders. Measure full and selective capture against the planted private-mix witness in [R4 Audio](../reviews/r4/audio.md#weakness--audio24-6--keeping-a-failed-mix-can-overflow-the-evidence-volume) before accepting a capacity reduction. Preserve required views, muted controls, unmatched evidence and failed attempts. Only identical blobs qualify for deduplication. A hold also applies when RAM or review capacity is insufficient. Retest any replaced target against S1–S5 before recording.

## Initial L0 observations · 2026-12-19 10:49 UTC

| Check | Result |
| --- | --- |
| S1 | D was fixed NTFS on SATA. Created `D:\GTFM_Party-Evidence` and its `issue-3` child. Both had ordinary directory metadata without reparse points and zero overlap with the registered worktrees. C was fixed NTFS on NVMe. |
| S2 | Created an exclusive 21-byte ASCII marker under `issue-3`, flushed and closed the write, read back the exact payload and checked its size. Only the marker and project path metadata were read. The inert marker remains for the local record. |
| S3 | `Get-SmbShare` and `Win32_Share` each returned one covering ancestor mapping at the D drive root, classified as administrative. Each returned zero direct, nested or ordinary share overlaps. Environment and current-user OneDrive account settings resolved to one configured root with zero overlap. That probe covers current-user OneDrive. The original evidence directory still inherits its access rules. Keep evidence out of it. |
| S4 | C had 43,759,345,664 free bytes (40.75 GiB), including the space already used by 108 C worktrees. This checkout had 3,486,017 tracked bytes at HEAD. The build high-water mark remains unmeasured. |
| S5 | D had 4,500,571,230,208 free bytes (4.501 TB or 4.093 TiB). The full R4 failed-plus-replacement case exceeds this capacity before any new working bytes. Hold that wave. |

At 10:50 UTC the host showed 44.62 GiB free of 63.75 GiB visible RAM and 0% sampled CPU load. Both logical disk counters reported a queue length of zero and 0 bytes/s at the sample. These point readings leave the real workload peak and contention checks open.

### Provisional C build-slot booking

Book 0.1 GiB for checkout, 4 GiB for dependency install and cache, 2 GiB for expanded build, 2 GiB for browser profiles, 2 GiB for test outputs, 2 GiB for temp and 2 GiB for a retained failed retry. The 14.1 GiB per-slot estimate counts a whole checkout conservatively. Use 14.1 GiB as the provisional reserve since it exceeds the 12 GiB floor. One slot plus reserve totals 28.2 GiB, leaving 12.55 GiB for background growth. Two total 42.3 GiB with reserve and exceed this sample by 1.55 GiB. Three total 56.4 GiB. These are planning figures. Measure install, build, browser plus test peaks and retries, then resample C and book the greater of 12 GiB or one additional measured slot peak plus any background allowance before admitting a build batch. Plan serialized builds until the measured budget supports more slots.

### Provisional D capture booking

Use decimal GB here. At 3 Mbit/s, picture costs 1.35 GB per stream-hour. The R4 uncompressed 48 kHz, 16-bit stereo stress rate is 0.6912 GB per audio output-hour. One 230.4-hour Q08 pass of six picture views costs 1,866.24 GB. Six stereo outputs add 955.51 GB, for 2,821.75 GB per pass. A single stereo output adds 159.25 GB per pass. No audio choice or reduced view set is authorized by this estimate.

| Reservation with six picture views | Picture only | Picture and six uncompressed stereo outputs |
| --- | ---: | ---: |
| Forecast Q08 pass, before setup and traces | 1,866.24 GB | 2,821.75 GB |
| Largest retained failed pass in the same stress case | 1,866.24 GB | 2,821.75 GB |
| Subtotal before the next working set | 3,732.48 GB | 5,643.51 GB |
| Available for the independent next working set and other omitted bytes | 768.09 GB | Short by 1,142.94 GB |
| Total if the next working set holds another full distinct pass | 5,598.72 GB | 8,465.26 GB |

Before each wave, add distinct working bytes that coexist with the forecast and retained failure. Include temporary encoder output, transfer copies, setup and calibration, traces, manifests, other simultaneous evidence and any reserved background demand. Measure those peaks independently. A 40-hour 3 Mbit/s view alone is 54 GB. A Q13 10% branch case at one 256 KiB indexed record per 279,936 executions adds about 73.38 GB before repeats, or 733.84 GB at 100%. Headless record volume and recorded stream volume use separate quantities. Producer holds capture until the target qualifies and the full measured booking fits. Measure channel cost and check the private-mix witness at G3.D and X2. Rebook qualified local capacity or accept a smaller verified wave that preserves the required evidence.

## Preregistered private-root recheck

Producer interprets local-only storage as no access for other ordinary users, no team or consumer sharing, no sync, and no remote access to the evidence directory. A built-in administrative volume mapping may exist. Retain that finding and verify the evidence directory denies Windows network logons while allowing the current local recorder and SYSTEM. A workstation administrator retains local authority to change ownership or access rules.

| Check | Definition of done | Failure example |
| --- | --- | --- |
| P1 · Isolated creation | Use only a fresh empty `D:\GTFM_Party-Evidence\issue-3\private-local` child under the verified real path. Confirm absence before creation. Set the owner to the current user's SID, disable inherited access rules, and provision exactly three inheritable full-control rules. Deny the well-known NETWORK SID, then allow the current user and SYSTEM. | A preexisting path, reparse point, inherited access rule or an ordinary third-party allow rule leaves the target unavailable. Leave the parent directories, volume and existing shares intact. |
| P2 · Verify applied rules | Re-read the actual canonical protected DACL from disk and compare owner, SIDs, allow or deny, full-control rights and container and object inheritance. Reject a comparison record with the network deny missing. Create an inert child marker, verify exact local readback, and re-read its actual inherited rules. | A root-only network deny disappears on the marker, or changed inheritance gives an ordinary account access. Stop and withhold capture. |
| P3 · Verify sharing and sync scope | Recheck covering SMB mappings against the private root. Compare the known current-user OneDrive paths and registered Windows cloud sync roots by scope. If accessible with the existing credentials, compare the original inert marker and the private marker over the same localhost administrative mapping, expecting the private marker to fail with access denied. Treat an inaccessible baseline as inconclusive for this supplemental loopback test. | A normal share or registered sync root covers the child, or a protected marker can be read through the loopback administrative mapping. Keep the root on hold. |

If the ACL or local-only scope cannot be verified, Producer must designate a fixed NTFS target with independently checked sharing, sync and peak capacity before capture. A successful target verification and a successful wave booking are separate decisions.

## Private-root findings · 2026-12-19 10:52 UTC

P1 and P2 passed for `D:\GTFM_Party-Evidence\issue-3\private-local`. Created the new directory with the protected DACL in place. The installed owner matched the current recorder. The canonical DACL had exactly three rules with container and object inheritance. It granted full control to the local recorder and SYSTEM and explicitly denied full control to NETWORK. `icacls /verify` passed. The new 29-byte inert marker had the three expected inherited rules and exact local readback. The comparison rejected the control with the deny removed.

An offline check evaluated `FILE_READ_DATA` in the order of the actual inherited DACL. The local recorder and SYSTEM had an allow. An ordinary identity with only generic group membership had no allow. The recorder with NETWORK in the evaluated SID set hit the deny. Removing that deny in the comparison admitted the same SID set. This verifies the configured rule for a network token carrying that SID.

P3 remains open. Both share queries still found one administrative ancestor mapping and zero ordinary overlaps. The current-user OneDrive roots and the one Windows-registered cloud sync root had zero overlap. Under the existing local credentials, the same localhost administrative mapping returned both the original 21-byte marker and the protected 29-byte marker. The protected read is the preregistered adverse result. External-device and separate-account behavior remain untested. Local administrator access remains a residual. No shares, volume settings, parent access rules or machine settings changed.

The private directory is verified for the local recorder's inert probes. Keep captures on hold under the preregistered P3 rule. Producer can rebook an already approved fixed NTFS recording volume outside any covering administrative or ordinary mapping and registered sync scope, then rerun local write, access and capacity checks before use. The capacity hold on the full six-view R4 wave applies independently.

## Executive disposition · 2026-12-19 10:54 UTC

Executive accepted the private directory for bounded, non-sensitive, synthetic Issue 3 evidence. The administrative localhost read remains a P3 failure. The directory is approved within this evidence scope, with strict remote isolation unverified and privileged administrative access a residual. Keep sensitive or identifying evidence outside this workflow. An expanded evidence scope requires an independently verified target before capture. No capture started during L0.

The first planning envelope covers one hour of written media in the [G3.D stop pilot](../production.md#a7--g3d--x2--q08--timing-inventory), including any recorded setup within that hour. Budget all six 3 Mbit/s picture streams and six uncompressed stereo outputs at the R4 stress rate. At 12.2472 GB for media plus 2 GB for traces and manifests, round the forecast up to 14.25 GB. Book another 14.25 GB for the largest failed pass and 18.25 GB for the next working set, comprising one distinct full staging copy plus 4 GB encoder scratch. The three independent bookings sum to **46.75 GB** against the resampled 4,500,571,230,208 free D bytes. The auxiliary budgets are first-wave caps for planning. Reprice before proceeding if the required media duration, views, outputs, scratch or trace volumes exceed them. Preserve every required control and failed pass. This envelope authorizes no change in the test denominator and leaves larger waves unbooked.

C resampled at 43,756,462,080 free bytes (40.75 GiB). The proposed one-slot checkout allowance and reserve still total 28.2 GiB, leaving about 12.55 GiB for background growth. A second concurrent slot still exceeds this conservative estimate. Check the measured build peak, free space, RAM and review capacity again before dispatch. Store capture bytes on the scoped D path and preserve C for the active build and its replaceable local outputs.
