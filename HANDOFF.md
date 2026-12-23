# GTFM_Party • Release handoff

[Play](https://mcbradd.github.io/GTFM_Party/) · [Issue 3](https://github.com/mcbradd/GTFM_Party/issues/3) · [Schedule and test criteria](docs/studio/schedule.md) · [Shared examples](docs/studio/contracts.md)

## Wave 1 • Integration

Start with the advertised main revision and [public identity](https://mcbradd.github.io/GTFM_Party/build.json). Check for later commits, worktree changes and active assignments before using these notes. Reject a claim if main moved beyond its declared base without reconciliation, its owner has exited, or a second writer owns a listed path. Check the worktree status, current thread handle and remote tip before reassignment. Never infer inactivity from timestamps. Preserve pending changes and record a fresh owner before resuming. Keep one writer per path and serialize on the integrated revision. Use a separate checkout and checkout-local outputs. Handoff by ticket, owned paths, predecessor, command, observed result, unresolved risk and next test.

| Issue 3 ticket | Owner and checkout | State at the opening cut |
| --- | --- | --- |
| C01, H01 | Integrator, release/studio-unification, 5181/4181 | Fixtures, entry resolver and six focused tests. Observed locally. QA compared 24,576 score inputs with raceScores. Independent browser QA on a93967db loaded seven routes and checked six lobby actions. Live proof required. |
| C02, Release/P01–02 | Integrator, same checkout | Maintain this file, AGENTS, release index and landing copy. Recheck links and public claims at every cut. |
| R01–02 | Archivist, studio-archivist | Inventory and private Git preservation. Recovery QA must prove an independent restoration before retirement. |
| H12 | Preferences, feat/studio-preferences, 5184/4184 | Store and tests integrated at a93967db. Six focused checks passed. Used by the menu display controls. |
| H14 | Display, feat/studio-display, 5185/4185 | Menu display settings at 98fa65f0. Preview, persist, defaults and cancel. Game audio and full in-game access work remain open. |
| H02 | Integrator, after H01 | Play, Join, Explore, Settings and Dev panel integrated. Check scripts/check-studio-home.mjs against the published cut. The first public revision 4f32ef67 exposed an upright Solo startup error. The regression now types through the portrait keyboard after Go. H03 and H04 follow. |
| H16 | Diagnostics, feat/studio-diagnostics, 5187/4187 | From 4f32ef67 through 6798ed36. Both in-game and lobby diagnostics integrated. Independent consumer checks remain required. |
| H17 | Integrator, 5181/4181 | Port terrain report from 861da3bf to current generation with manual fallback, stale-result tests and Sandbox privacy. Uses H16 at 6798ed36. |
| C03 | Tools, feat/studio-receipts, 5188/4188 | At 0c20d0ce with C01. Own scripts/studio/receipt and unit tests. QA by integrator. No reuse of deployment or match checks. |
| H05 | Integrator, 5181/4181 | From 0c20d0ce with H02. Preserve action links, explain Race rules, mark Demo cameras and guard repeated launches in raceRoom, courseView and party. QA by diagnostics. |
| H17 hosted regression | Integrator, 4518 | Run 51236822616 failed at check-map-seed.mjs line 138. Exercise portrait and landscape in fresh windows with the same saved settings. Keep every geometry, replay and rematch assertion. QA via hosted photo job. |
| H03 | Cover, feat/studio-cover, 5189/4189 | From 4ab205eb and H02. Own src/ui/cover, ui/home.ts, home.css and focused test. Integrator verifies with H05. |
| C04 | Tools, feat/studio-receipts, 5188/4188 | Follow C03 fbd44f4a in the same checkout. Own scripts/studio/impact and tests. Integrator verifies invalidation before reuse. |
| R06 | Integrator, local Git | Retire only six named detached survey and story checkouts after archived manifests, R04 independent verification, R05 ancestry or exact deliverable, owner release and live replacement. Repair orphan tracking alias with exact target guard. Restore from private R02 and R03 on any mismatch. |
| C06 | Tooling QA, detached studio-tooling, 5190/4190 | From 4ab205eb. Compare GTFM_Party PR 39 to Chibinauts PR 1, pinned install and scan before and after, mismatch control. Integrator owns final dependency edits. |
| H06a–b | Integrator, 5181/4181 | From 2571fd1a with H05. Editor, room code and admission protocol in ui/join and raceRoom. Own check-studio-join script. Independent review by diagnostics. H06 remains open through both child stories. |
| H19 | Style, feat/studio-style, 5191/4191 | At 2571fd1a, H12 and H14. Own ui/settings/display, src/chibinauts/product/adapter, art/index and scoped style, focused tests. Integrator wires main.ts and home cover. Verify same six positions, controls and seed, independent QA. |
| H06b Sandbox verification | Integrator, 4181 | Sandbox test timed out on obsolete Race time after the new admission handshake. Check isolation with the active lock and sharing settings, and require an untimed room. Keep peer, grab, replacement and exit assertions. |
| H04a | Navigation, feat/studio-navigation, 5193/4193 | From 49b3a420. Own ui/surfaces, ui/home and check-studio-navigation. Bind to display through DOM. Leave room exits to integrator in H04b. |
| H13 | Audio, feat/studio-sound, 5192/4192 | From 49b3a420. Own ui/settings/sound and display, audio/instruments and check-studio-sound. Integrator wires party if required. |
| C05 | Build QA, feat/studio-gates, 5194/4194 | From 49b3a420, C04. Own scripts/studio/checks and tests. Capture gate commands, selection and fresh approval limits. Integrator verifies dependency graph behavior. |
| H18 | Integrator, 5181/4181 | From 49b3a420 with H05, H16 and H06b. Own mapSeed, raceRoom, party and admission rules, diagnostics and check-studio-admission. Network rules remain fixed for six seats. Preserve local seed controls. Independent review by diagnostics. |
| H04b | Integrator, 5181/4181 | From ea2e062d and H04a 0c67e4e4. Own ui/roomExit, party, raceRoom, check-studio-exit and Sandbox exit assertion. QA through navigation. Keep saved URLs and network clock, confirm before abandoning a seat. |

| H08 | Explore, feat/studio-explore, 5195/4195 | From 80793533 after H04. Own ui/explore, ui/home, home.css, main.ts wiring and check-studio-explore. Verify library access, failure recovery and return to the menu. |
| H22 | Routes, feat/studio-atlas, 5196/4196 | From 80793533 after H19 and H05. Own src/chibinauts/product/routes, product/adapter wiring, scoped routes.css, Studio href in raceRoom, route tests and check-studio-atlas. Three distinct existing presets, both presentations. |
| R05 | Ledger, detached studio-contract-qa | Recheck original inactive clean historical worktrees, independent recovery IDs, dispositions and changed-file guards against ea2e062d. Private evidence only. No removals. |

| H07 | Integrator, 5181/4181 | From 3d88f715 and H04/H06. Own invitation recovery in raceRoom, ui/recovery and check-studio-recovery. Keep retained code, offline tools, explicit Home, bounded failure and host closure separate from seat reclaim. Atlas owns the route selector and Studio link only. |

| H13/H04b regression | Audio QA, feat/studio-sound, 5192/4192 | At 3d88f715 public photo check 51245667207 failed. Fix landscape Demo map clearance and Race map under touch action at 568 and 804 without reducing visibility criteria. Own scoped layout styles outside home.css. Preserve every HUD assertion. |
| R06 | Integrator, local Git | From ea2e062d and completed R04/R05 comparison through 3d88f715. Verify each of 36 superseded and fully merged prototype and terrain review checkouts in the private 041626 register. Keep original refs during removal. Stop on activity, archive or checkout drift. |

| H21 Fieldbook data | Library, feat/studio-explore 5195/4195 | From 44edf319 with H19 and H08. Isolate catalog.ts and frozen generation 7 commissions. Own catalog tests. Preserve trialPhrase, challenge, settlements, importedCourse, verifiesCommission and commissions for pages. |
| G01 | Net, feat/studio-atlas 5196/4196 | From 44edf319 with C01. Own online/admit, guest begin in raceRoom and focused tests. Validate bound roster, route, settings, seed and role before Ready. Reuse H06 and H22. |
| H20 wheel, paint, sound | Extension, feat/studio-sound 5192/4192 | Merge 44edf319 from the previous HUD fix. Own chibinauts/wheel, paint, art/sound and tests. Integrator wires library pages. Separate checks for each historical asset against original authored events. |
| H21 library pages | Integrator, 5181/4181 | From 44edf319 after H19 and H08. Own pages, storage for proofs and notes, adapter, ui/explore, library styles and browser proofs. Keep shared six-player root and per-device preferences. Verify each route before advertising it. |

| G02a | Net, feat/studio-atlas 5196/4196 | From 48eecc02 and G01. Own online/events.ts and tests. Document consumer contract before extending the wire in G02b. |
| H23 | Saves, feat/studio-sound 5192/4192 | From 48eecc02 after H19. Own src/chibinauts/product/transfer, schema and tests. Integrator wires preview in pages.ts. No writes on preview. |
| H02 navigation refinement | Integrator, 5181/4181 | From 48eecc02 after H08, H21. Keep Settings and Dev panel discoverable from first view as Explore grows. Own home.css, ui/home.ts, check-studio-home. Require visible controls before scrolling on a standard desktop and portrait phone, keyboard and touch activation, no clipped form or cover, Back restores focus. |

| H23 preview UI | Integrator, 5181/4181 | From be166e2f and H23 read-only transfer types. Own src/chibinauts/product/pages, preview UI, scripts/check-studio-transfer. Download and preview by deliberate selection. Invalid or cancelled transfer leaves all keys unchanged. Verify on main Pages and retain the original site. |
| G02b | Net, feat/studio-atlas 5196/4196 | After G02a, own raceRoom, party and guest integration proof. Bind the verified envelope to real inputs and a per-wire membership, keep host checks, observations, rejoin, clock and CPU controls. Preserve existing public checks. Independent integrator and live QA before approval. |

| H24a, H24b | Saves, feat/studio-sound 5192/4192 | After H23 2dea35de. Own product/importPlan, importCommit and checks. Separate red commits. Integrator owns startup order, consumer and H24c. |
| H21 proof | Navigation, feat/studio-explore 5195/4195 | Preserve focused real first commission gameplay proof with public identity, controls and reload checks. Own scripts/check-studio-finish, use H21 at 48eecc02, no changes to mechanics. |

| R05 / R06 primary | Integrator, E integration and C primary | From 48eecc02 with recovered R01 tree 1. Integrate its two QA research documents at original paths. Require exact inventoried blob IDs in the replacement before switching primary to published main. Refuse if index, other untracked work, ignored collisions, owner, checkout, branch ancestry or live identity changes. Preserve local caches. |
| H24c | Integrator, 5181/4181 | After H23 preview 4881170e. Own preview, pages, main startup and transfer UI test. Saves additionally owns settings/schema and store re-export for validation before preferences load. |

| R05 / R06 follow-up | Ledger, detached studio-contract-qa | From 48eecc02 with the 36-tree receipts. Review the now-unbound 36 local branches and the next original batches where each proposal, review or fix was merged but has since changed. Identify future replacement and refusal proofs. No destructive actions. |

| G03 | Controls, feat/studio-atlas 5196/4196 | After G02b 3f02d990. Own focused six-client private draft, neutral release and camera checks. Fix only reproduced G03 blockers in party or input. |
| G04 | Recovery, feat/studio-explore 5195/4195 | After G02b 3f02d990. Own online/checkpoint and consumer in raceRoom, bounded history, recovery and observation tests. Coordinate any party changes. |
| R06 / R07 | Integrator and Ledger | At 3f02d990 verify the 36 unbound proposals/reviews, 23 initial-only and five superseded clean checkouts. R07 remains with Ledger. GitHub ruleset 29971893 prohibits every remote branch deletion. Preserve protections and continue local verification and consolidation. |

| G04a–c | Recovery, feat/studio-explore 5195/4195 | After G02. Start with G04a in online/checkpoint. Coordinate G04b and G04c after G03 releases party and associated tests. |
| H24c damaged recovery | Integrator | A damaged pending record must preserve original bytes and keep the six-player menu available in session-only mode. Own startup, local save adapters, preview, menu notice and transfer UI test. Require valid restart rollback and no writes to protected data under recovery failure. |

| H27 keyboard and pointer | Access, feat/studio-atlas 5196/4196 | From ffa7d6e9 after H04. Check keyboard only then switching from pointer in the front door through room entry, Settings, Dev panel, Explore and return. Own ui/input, scripts/check-studio-access.mjs. Integrator wires home. |
| P05a,b | Build QA, feat/studio-sound 5192/4192 | From 8c57d053 after C05,C06. Own tests/unit/edition/A1/release.ts first assertion group, scripts/race-sample and isolated instrumentation tests. Preserve required gates. |
| H25a–c | Integrator, 5181/4181 and 5218/4218 | Starting at 24645edb with G04b in integration. Main owns all runtime and compatibility tests. Separate Chibinauts release checkout from 0dc15b99 for the ownership transition with no source divergence. Verify deployed manifests, jobs and links separately. |
| P05d, P05c | Build QA, feat/studio-sound 5192/4192 | Following 000b36a3. Diagnose existing workflow drift and verify exact Studio jobs in tests/unit/edition/A1. Own formatting of scripts/level-study only after confirming no semantic edits or overlapping owners. |
| H25a rewind | Integrator, 5218/4218 | At a462498a. Untimed Studio cannot reach Rewind without all racers finishing. Own party.ts Studio clock and chibinauts-check. |
| G05a–c | Recovery, feat/studio-explore 5195/4195 | After G04c cbab4658. Start with pure guest policy under online and focused unit tests. Coordinate raceRoom and party before integration with H25b. |
| H25a Watch | Controls, feat/studio-atlas 5196/4196 | From 79ab1713. Own scripts/chibinauts-check.mjs. Adapt held touch, early and late Watch, reconnect, voted route and settled results to automatic starts and first-finisher clock. Preserve every player outcome. Verify in extension build. |
| P05c observer | Build QA, feat/studio-sound 5192/4192 | From 79ab1713 after 77f424d9. Verify historical observer preservation, retain immutable original and tracked runnable observer. Resolve import ordering in level-study independently with consumer and side effect proof. |
| H25b invitation gate | Integrator, 5181/4181 | [Extension run 51259052406](https://github.com/mcbradd/Chibinauts/actions/runs/51259052406) verified eight clients then failed scripts/online-match.mjs line 267. Check shared source in the room, deployed revision in each loaded bundle and report and both manifest IDs. Reopen the course on the other site. |
| H25c route audit | Compatibility QA, feat/studio-explore 5195/4195 | From c4134bbc, public 63447e9e and 9057b8a5. Verify H01,H05,H21–24 against both roots. Own scripts/check-studio-library, atlas, transfer-ui, explore, race, finish, join and navigation where existing assertions hard-code the main presentation. Fix test assumptions only after proving root behavior. |
| H25 Fieldbook | Controls, feat/studio-atlas 5196/4196 | From 2b683934. Reproduce the 0/6 extension build assertion at scripts/chibinauts-check.mjs on delayed library load. Check six valid commission links after page readiness and preserve the other checks. No workflow changes. |
| H27 queued close | Integrator 5181/4181 | At b6d395c7. Prevent a late exit prompt from moving focus after a host tabs to Start. Own ui/roomExit.ts and scripts/check-studio-focus.mjs. Delay the browser close notification, tab immediately, stay twice and keep the same room. Verify keyboard and mixed entry for all six on Pages. |
| G06d3a | Authority, feat/studio-sound 5192/4192 | At 169e0ce0. Own online/standby.ts and online/succession.ts plus unit tests. Consume bound standby wires and directBallot for expiring takeover. Keep post-election channels gated and bounded. |
| G06d3b | Gameplay, feat/studio-explore 5195/4195 | At 169e0ce0. Own online/continuation.ts and online/lease.ts plus unit tests. Post-election authority and guest stream only. No raceRoom edits. |
| G06d2 journal | Gameplay, feat/studio-explore 5195/4195 | At d8c9cd36 after G06a and G04c. Own online/checkpoint.ts, journal tests. Update term, controller list and vote state only at authorized transfer. |
| G06d2 adapter | Integrator, release/studio-unification 5181/4181 | At d8c9cd36 after G06a and G04c. Own party.ts authority, simulation and command roles, avoiding controls and viewport hunks, adapter tests. Coordinate authority property in raceRoom. |
| G06d1 | Integrator, release/studio-unification 5181/4181 | At f06096ad after G06a and G06c1. Own online/ballot.ts and tests/unit/studio/ballot.test.ts. Consume direct bindings and frozen journal only. Verify majority, one installation and deadline with shuffled deliveries. |
| G06c2 | Authority, feat/studio-sound 5192/4192 | After 10bada7b. Own online/lease, raceRoom authority expiry, scripts/check-studio-partition and focused tests. Require fresh majority on frozen seats, bound to epoch and local clock. On loss fence and signal election once. G06d installs a successor separately. |
| R05–06 | Recovery QA, separate recovery checkout | Refresh verified remaining local tree and branch disposition against public 7951dd10. Check restored bytes and exact ancestry, protected cases and active writers. No removals by QA. |
| G06c1 | Authority, feat/studio-sound 5192/4192 | From 20d7ae3b after G05c,G06a. Own online/standby and protocol tests first. Coordinate raceRoom integration after G06b. |
| H27 touch, H28 | Controls, feat/studio-atlas 5196/4196 | From 665e0e96 after H27 gamepad. Own ui/input touch and viewport checks, menus at small sizes, blur, IME and rotation through the existing portrait game. Coordinate changes affecting shared party and HUD. |
| P05c lint | Build QA, feat/studio-explore 5195/4195 | From 665e0e96 after the archive and AST batches. Resolve remaining 14 level-study diagnostics with independent consumer comparisons and no changes to recorded historical bytes. |
| G06b | Integrator, 5181/4181 | From bf2c5fb5 following G04c. Own ui/recap, scripts/check-studio-stop, unit cases and wire only after G05c releases party and raceRoom. Stop at last settled round and preserve a safe replay. |
| G06a | Authority, feat/studio-sound 5192/4192 | From 63447e9e after G04 and G05a. Own pure online/election and focused tests. No wire or workflow changes. |
| H27 gamepad | Controls, feat/studio-atlas 5196/4196 | From 63447e9e after H04, H27 keyboard and pointer. Own menu gamepad adapter in ui/input, bind from menu, dedicated browser checks. No active game input, seats or local setup changes. |
| H25 | Integrator, 5181/4181 | Following H24 and H01, H20–22. Check legacy links, manifests, upstream build and compatibility on both roots. Own launch, product adapter, build and site compatibility checks. Preserve both histories and old links. |
| G12 | Race, feat/studio-atlas 5196/4196 | After G03 1f948815. Validate the four generated objectives, common start, personal credit and contested alternatives with pure runner tests using original CPU course definitions. Own focused tests, coordinate any runtime fixes first. |
| Release/P05 development check | Build QA, feat/studio-sound 5192/4192 | At 1f948815 after C05. Reproduce reported Biome errors and identify the smallest independent repairs, affected gate consumers and test selection. Prove unchanged behavior and pass relevant checks before integration. No suppressed rules or assertion changes. |

**Baseline and rollback** — C01 starts from a4e7183e, H01 and H12 from ea6943c2, C02 from a13cf6ba, H02 and H14 from a93967db. Use the story IDs in the commit history for receipts. Revert only the faulty change and its dependent integration, then release and verify again. Recovery starts from the audit manifest. Preserve every original in place on failure.

**Fixed** — One project and entry, independent controls, separate generated Race and rotating Make & Race rules, original licensed presentation, unattended proof and ten fresh live votes. Plan approval is recorded at [hearing 2](docs/studio/reviews/round-2.md).

**Proposed** — The jury compares a $30 host purchase with five guest passes. The public browser game remains free. No commercial listing or purchase is implied.

**Open** — Remaining navigation and entry paths, library and transfer integration, strategic maker proof, content production, cost per accepted family, performance, archive restore, cleanup, full workflow coverage and the actual purchase verdict. Do not prune from the [survey](docs/studio/audit.md) alone.

## Public checkpoints

* [4f32ef67](https://github.com/mcbradd/GTFM_Party/actions/runs/51234066950) passed the generated race. Upright Solo still needed a separate navigation fix.
* [6798ed36](https://github.com/mcbradd/GTFM_Party/actions/runs/51235595466) passed the hosted match, portrait play and initial diagnostics checks.
* [0c20d0ce](https://github.com/mcbradd/GTFM_Party/actions/runs/51236822616) passed the six-client race. Photo verification hit a fullscreen resize error. Independent review reproduced a stale success message on clipboard refusal.
* [4ab205eb](https://github.com/mcbradd/GTFM_Party/actions/runs/51237746993) passed both hosted jobs including six rounds, rematch and landscape. Four public viewport checks and successful then denied clipboard retries passed. Keep the separate portrait and retry cases in the fast path. The [recovery log](docs/studio/audit.md#recovery-and-retirement-log) records the first six temporary checkouts retired.

* [3a229588](https://github.com/mcbradd/GTFM_Party/actions/runs/51240349784) passed both jobs. The live opening demonstrates bridge creation in the real physics system. Guests can correct a room code without truncation. [PR 39](https://github.com/mcbradd/GTFM_Party/pull/39) is integrated. Chibinauts still needs the generation 7 commission contract for historical links.

* [49b3a420](https://github.com/mcbradd/GTFM_Party/actions/runs/51242191992) passed six rounds and rematch with three clients per presentation. Independent public checks covered admission, Watch, reconnect and Sandbox replacement.
* [ea2e062d](https://github.com/mcbradd/GTFM_Party/actions/runs/51243370790) passed both jobs. Public admission, read-only rules, terrain reports and diagnostics passed. The host's seed lock applies across rounds and reconnects.

* [3d88f715](https://github.com/mcbradd/GTFM_Party/actions/runs/51245667207) passed the match, guest exit, user settings, history, mixed-style admission and six-client Sandbox. The photo job failed four HUD assertions on 568 and 804 wide screens and did not run its final group. The sound caption had added a row. The integrated fix passed the unchanged HUD suite locally. Verify both jobs again on Pages.

* [a108b8ad](https://github.com/mcbradd/GTFM_Party/actions/runs/51247505848) passed both jobs including six generated rounds, rematch and all four landscape regressions. Public Atlas votes agreed across all six seats on three presets, a host tie, guest majority and locked zero. Studio opened the generation 7 replay. Recovery, Explore and admission passed.

* [48eecc02](https://github.com/mcbradd/GTFM_Party/actions/runs/51249060513) passed both jobs with six rounds and rematch. The main site served all five library routes, 48 commission links, saved trials, typed replies, Watch, rejoin and Sandbox. A fresh browser finished Flag run through ordinary inputs in 3,684 simulation ticks. Its 30.700 s and 1/48 persisted on reload. The new controlled-clock run measured 3,590 ticks and also persisted. This verifies one delivery. It does not establish all 48 are playable.

* [3f02d990](https://github.com/mcbradd/GTFM_Party/actions/runs/51251545605) passed [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51251358383) and both online jobs. Live checks covered return focus at four viewports, admission, six moving seats, Sandbox replacement with a 128-character phrase, five library pages and progress export and preview. Flag run recorded 3,599 ticks (29.992 s) and retained the result. Windows WebKit exercised command validation separately. Fullscreen intercepted Host and the signaling connection failed there. Physical Safari remains unmeasured.

* [24645edb](https://github.com/mcbradd/GTFM_Party/actions/runs/51254463163) passed [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51254269442), six rounds and rematch, photos, CodeQL and steward. Public checks exercised interrupted imports, stale refusal, transfer choices, cancel, repeat and scene replay. They covered six independent cameras, private drafts, Sandbox replacement and shutdown, admission, Watch, reload and all five library screens. Flag run recorded 3,590 ticks and persisted. The primary checkout followed the verified main.

* [3942eed1](https://github.com/mcbradd/GTFM_Party/actions/runs/51257428114) passed [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51257243314), hosted match, photos, CodeQL and steward. A second public match with CHECK_SETTLEMENT=1 held back P6 in each of six rounds, refused forged or stale acknowledgements, confirmed all six final agreements and reached rematch. Public checks covered guest replay, late Watch, broken cursor rejection, keyboard-only and pointer switching with six users, cancellation and leave. A local two-root comparison reproduced rejection of the same source with different deployment IDs. Binding admission to the shared release let either site host six players and Watch. Verify both published roots after the compatibility deployment.

* [63447e9e](https://github.com/mcbradd/GTFM_Party/actions/runs/51258722192) and the [9057b8a5 extension](https://github.com/mcbradd/Chibinauts/actions/runs/51259052406) accepted one another's rooms. Both served the five library screens, transfer, replay and all 20 checked routes. Eight six-player rooms agreed on Atlas. Flag run recorded 3,590 ticks on each site. The extension's eight-client test passed but the subsequent match expected the deployment ID in a shared invitation and failed.

* [7951dd10](https://github.com/mcbradd/GTFM_Party/actions/runs/51261154547) passed the [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51261003813), photos, match, CodeQL and steward. [6cc0f847](https://github.com/mcbradd/Chibinauts/actions/runs/51261176728) passed sync, build, promotion, deployment and live verification, including both Watch arrivals and reconnect. Both ran six rounds and reached rematch. Source, tests, runtime assets, scripts, shared Vite config and package files compared equal. The primary and extension checkouts both advanced to their verified tips.

* [f06096ad](https://github.com/mcbradd/GTFM_Party/actions/runs/51263062059) passed the [release](https://github.com/mcbradd/GTFM_Party/actions/runs/51262885997), photos, match, CodeQL and steward. [398cf904](https://github.com/mcbradd/Chibinauts/actions/runs/51263106764) passed both Watch arrivals, reconnect, six rounds and rematch. Public checks passed touch navigation, four menu sizes, six simulated gamepads, departure, silence, explicit Resume, settlement, ten standby connections and a five-guest recap. Keyboard return to Start failed after Stay. Delayed close reproduced the failure. A separate test reproduced settlement without a majority. Local f89d47a0 passed both regressions, checkpoint, viewport and 108 focused tests. Require fresh public proof.

These are generated Race results. Rotating Make & Race, the content catalogue and the ten release judgments are open.

## Next check

Use `node --test tests/unit/studio/*.test.ts` with Node 24. Follow the [release guide](docs/production2/verification.md) and [wave gates](docs/studio/schedule.md). Verify revision, loaded routes and six clients on Pages. Reopen any failed claim and keep the last good evidence separately.
