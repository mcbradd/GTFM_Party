# Terrain 04 confirmation replay

The single signed 168-room panel used native v12 at `9139a4fd` and the
five preceding builds. The source tree is
`33fba0b6cf613b0423bba3afc7c17f98051ef8bd`. Native discovery matched v10
on all 126 turns after normalizing only generation and hash headers.
The authorization records the signed specification, reviews and QA revision.

The [receipts](confirmation.receipts.json.gz) retain source and observer
identities and SHA-256 hashes for every raw room. The
[room archive](confirmation.rooms.json.gz) records six finish times, sides,
supports and water for each observed turn. The [delay paths](confirmation-delay-paths.json.gz)
retain the severe live-relative cases. [Extensions](extensions.json) verify
all 14,400-tick prefixes against the 57,600-tick runs. The raw files remain in
`C:\Projects\GTFM-level-evidence\terrain-04`.

The first extension preflights for original and v9 used worktrees still on
other revisions and failed. They were corrected by restoring the matching
source revisions. The v9 extension resumed in two batches after browser
click timeouts. The final manifest records the batch identities. The last
batch only changed Playwright click waiting. No scheduled outcomes changed.

```powershell
$root = 'C:\Projects\GTFM-level-evidence\terrain-04'
$doc = 'docs/level-design/terrain-04'
node scripts/level-study/terrain04-draw.mjs fresh
node scripts/level-study/terrain03-manifests.mjs "$root/manifests" "$doc/confirmation.receipts.json.gz"
node scripts/level-study/terrain03-restore.mjs "$doc/native-observer.json.gz" "$root/manifests/fresh-actual12.json" scripts/level-study
node scripts/level-study/terrain04-native-parity.mjs $root discovery-trial10 discovery-actual12
node scripts/level-study/terrain04-report.mjs $root fresh-live fresh-live fresh-actual12
node scripts/level-study/terrain04-extensions.mjs $root live original prior9 trial10 actual11 actual12
node scripts/level-study/terrain03-delays.mjs $root "$root/delays.json.gz" fresh-live:fresh-actual12
node scripts/level-study/terrain04-archive.mjs $root "$root/confirmation-copy" fresh-live fresh-original fresh-prior9 fresh-trial10 fresh-actual11 fresh-actual12 extended-live extended-original extended-prior9 extended-trial10 extended-actual11 extended-actual12
```

The native runner is `terrain04-native.mjs` for v12, `terrain03-accept.mjs`
for v11 and `terrain04-accept.mjs` for the other arms. Use the source
revisions in the manifests, clean source trees, separate ports and new output
directories. Restore the observer versions from `native-observer.json.gz`,
`observer.json.gz`, `extension-observer.json.gz` and the earlier study's
observer archive as indicated by each manifest. Both timers remain off.

The candidate fails the practical gain threshold and introduces a persistent
stall at 54190 turn 4 seat 2. The interval overlaps +5 points. The persistent
stall disqualifies the candidate under the signed live-relative safeguard.
No publication or expansion is authorized.
