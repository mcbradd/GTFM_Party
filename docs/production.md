# GTFM_Party · Production plan 1.3 · locked

One prototype #1. Integration owns shared entry, dependencies and release. Separate worktrees off the contract commit per contributor. Tests first per row, scoped commits and integration review. Each row is an epic and a bounded task. Merge only when its named check passes plus style/types, attribution and screenshot for visible work. Sprints are parallelizable within each milestone via typed fixtures.

|Milestone / sprint|Epic and sole file under src/games/gtfm_party|Acceptance test and definition of done|
|---|---|---|
|Playable rules / 1|Board maps.ts|Six unique connected layouts, safe defaults, 91 cells each|
|1 / 1|Words words.ts|Parse catalogue, reject bad text, test each override and water/fire undo|
|1 / 2|Physics physics.ts|Trace slide, bounce, slow, reset, wall, exit and safe path|
|1 / 2|Directors bots.ts|Each maker supplies legal challenge, pilots can reach goals|
|1 / 2|Clock match.ts|All six phases/turns, deadline fallback, input ownership and score truth table|
|Presentation / 3|Course illustration art.ts|Render gates, walls and every object on phone and desktop|
|2 / 3|Cast and motion cast.ts|Distinct six, local overlap, finish and reduced motion sample|
|2 / 3|Sound sound.ts|Silent default, cues after opt-in, mute and cleanup|
|2 / 4|Maker editor.ts|Place with touch or keyboard text, undo, invalid feedback, close keyboard|
|2 / 4|Overworld and results panels.ts|Correct maker, totals, ties and explanation on compact viewport|
|Connected play / 5|Rooms room.ts|Two contexts join, reject full, malformed commands and late joins, replace disconnects|
|3 / 5|Integrator main.ts and shell|Rotate, input cleanup, complete solo, watch and six clients, leave and restart|
|3 / 6|Release tests/browser and README|Automate complete 0–6 matrix, capture screens, npm test and public exact artifact|

Host owns pure fixed steps, phase deadlines, authorized seat per connection, complete snapshots to guests. PeerJS signaling with direct WebRTC data channels fits static Pages. No service guarantee on restrictive networks. Mock transport for deterministic tests and independently exercise real signaling. Prefer no persistence, no arbitrary user markup. Track map, turn, timer, doors, stamps, runner state and scores. Reject stale commands across phases. Use local fixtures while other epics build.

Gate 1 all rule tests. Gate 2 visual and sound review on landscape desktop and touch emulation. Gate 3 full npm test, inspect diff and licenses, push branch, green PR, merge main, verify hosted artifact and real room. Revert by PR if broken. Follow-up playtest before marketing spend. Risks include broker outage, host suspension, soft keyboard occlusion, runaway movement, indistinguishable players and idle spectators.

## Revision 1.1 · gates and ownership

Freeze contract.md before fan-out. Integrator supplies normalized fixtures and checks a headless build through scoring before presentation. Gate 1 covers final tick, no doors, undo, impossible stamps, guest takeover and all 12 score combinations. Gate 2 integrator captures crowded start, eight stamps including steam, lethal and modified states at 640×360, motion on/off. Inspect gate symbols, controlled seat and occupancy, time render frames, exercise typed return, rotation, touch and repeated snapshots. Gate 3 independently runs all human counts to final in simulation plus browser room and loss checks. Record revision, browser, seats, network scope and failures.

Separate the playable public engineering preview from promotion. Before promotional release, UX owns consented uncoached trials on exact public SHA with six newcomers across two networks on physical phones. Record each invite attempt including failures, successful join within 60 seconds, first race, typed and shortcut stamp within one window each, gate and local seat recognition, prediction of first result and voluntary replay. Require five of six for each through comprehension and three replays. Repeat after fixes. QA verifies host and guest loss and blocked network recovery. Marketing owns an accurate demo and invite script only after passage. Missing physical evidence holds promotion.

## Revision 1.2 · evidence

Gate 1 compares solo route, arrivals and score on a bare map and one with a risky shortcut. Contract fixtures bind Gate 2. Gate 3 preview records an actual six-client public run and loss paths with network scope labeled. Independent network qualification requires a six-client run across two networks before claiming connectivity across networks. Include late guest retry with fresh code. Require the same five newcomers through comprehension. Promotion remains on hold until all human and network gates pass.

## 1.3 final gates
Check all legal entrances, loss during build and race, last tick and two-tick movement. Inspect occupied gates at minimum raster in both motion modes. Test real-time score comprehension and selection retention during rotation before promotion. Count intent separately from entering a fresh room, including late guests.
