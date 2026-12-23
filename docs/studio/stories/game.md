# GTFM_Party · Six players, one result

Follow [1.1](../spec.md), its [audit](../audit.md) and [hearing](../reviews/round-2.md). Apply [2.4](https://github.com/mcbradd/GTFM_Party/tree/8cb84630/docs/production2) product, technology, content, board AT-01–09 and verification floors with 1.1 overrides. Adapt [generated Race](../../production2/scoring.md), raceRoom.ts and [maker history](https://github.com/mcbradd/GTFM_Party/tree/e0e6ee54) separately. Preserve spent ascents and exclude stalled terrain per audit.

Under src/games/edition, Net owns online/ and raceRoom.ts, Race owns racing/, Make owns maker/ and src/core/raceScores.ts, Atlas owns board/. Suffixes name owned modules and corresponding test stems. QA owns scripts/game/ except named scripts under scripts/. Adopt C01 event fixtures across boundaries. Integrate real consumers at each cut. Each row names tests by ID plus P, N and I respectively. Hours are active per instance. Expand “each” into separately claimed, estimated and receipted instances keyed by the stated dimensions. A dependent requires all relevant instances.

## Rooms and simultaneous actions

**Goal** — Six independent players agree on who acted and what counted, even across failures.

| ID | Wave | Owner/path | Depends | h | Player story | Done when | P | N | I |
|---|---|---|---|---|---|---|---|---|---|
| G01 | 1 | Net/admit | C01 | 4 | I join the advertised rules | Six letters or Sandbox four digits resolve version, seats, settings and seed before binding | Leading zero joins | Reject seventh, stale or incompatible | Both styles share roster |
| G02 | 1 | Net/events | G01 | 5 | I control only my seat | Bind rules, protocol, membership, epoch, seed, phase, round, tick and sequence to validated commands | Legal move applies | Malformed, forged, stale or unknown refused | Duplicate returns original receipt once |
| G02a | 1 | Net/events | G01 | 3 | I send an action only as myself | Versioned decoder and sender bind transport, game, epoch, round, phase, membership, seat, seed, sequence and tick. Bound replay window | C01 legal command reaches the right sink | Reject lookalikes, stale seats and invalid payloads without mutation | Same sequence and content receives saved decision once. Changed content fails |
| G02b | 1 | Net/raceRoom | G02a | 3 | My controls survive a round transition | Carry real guest controls and creations through the envelope. Separate observation, handshake and host simulation. Bind membership on rejoin | Six devices move independently and create | Drop delayed, malformed and unbound inputs | Rejoin, rematch and Sandbox preserve current play. No doubled action |
| G03 | 1 | Net/seats | G02 | 3 | I keep moving while rivals type | Separate cameras, private drafts, simultaneous controls and neutral release | Rivals leave view | Blur clears held keys | Six diverge without pause |
| G04 | 1 | Net/checkpoint | G02 | 5 | I can recover the agreed state | Versioned bounded checkpoint plus ordered diff distinguish provisional and final | Replay matches | Corrupt gap stalls safely | Late viewer sees settled world |
| G04a | 1 | Net/checkpoint | G02 | 3 | My replay retains exactly the accepted course | Bind immutable bounded v1 replay from accepted beginning to authority, build, rules, seats, seed and turn. Contiguous commands and ticks, checkpoint cursor and digest per diff. | Adjacent-step compression preserves inputs. | Reject gaps, corrupt digest, stale roster or overflow. | Six eligible human seat acknowledgements including host, excluding CPU and observers, settle a provisional finish once. |
| G04b | 1 | Net/raceRoom | G04a | 3 | I can catch up without losing my place | Recover a guest and Watch only after agreement on applied frames, with strict packet results. | Late stream matches live. | Reordered or refused data blocks further input and shows a recovery action. | Exercise active reclaim, Watch and malformed checkpoints across styles. |
| G04c | 1 | Net/settlement | G04b | 3 | I know when all players agree | Mark Race standings provisional until eligible participants acknowledge the same outcome. Only a settled result permits Advance. | All players see one settled order. | Refuse a mismatching finish or late old acknowledgement. | Real six-client match and rematch reconcile under delayed acknowledgement. |
| G05 | 1 | Net/guest | G04 | 4 | I reclaim my seat | Visible CPU after departure, close or 2 s silence in competition retains commitments until informed Resume | Private token restores | Invite cannot reclaim | One handback clears held input |
| G05a | 1 | Net/guest policy | G04 | 2 | My seat has exactly one controller. | Pure transitions from human to cover on departure, disconnect or 2 seconds of silence, then explicit resume after authenticated catch-up. | Immediate close, timeout boundary, one generation advance and neutral handoff. | Late or duplicate token cannot reclaim. | Six divergent states, CPU thresholds and result boundaries preserve identity and commitments. |
| G05b | 1 | Net/guest stream | G05a | 3 | I follow the substitute's actions. | Integrate visible CPU cover on the shared clock. Preserve accepted work and phase control. Exclude Sandbox. | All seats and Watch agree after explicit leave, transport loss and timeout. | No continued orphan commands. | Race completes and settles without stranded players. |
| G05c | 1 | Net/guest restore | G05b | 3 | I can take my seat back safely. | Show the current state and an explicit Resume to a returning token holder once caught up. | Rejoin once while five others race. | No invitation takeover or input on return before confirmation. | Reconnect across a phase change, results, repeat entry and expired owner. |
| G06 | 1 | Net/election | G04 | 6 | I keep one result after host loss | Majority of agreed membership selects one successor and higher epoch or recoverable recap stop within 13 s | Majority resumes | Split cannot settle | Returning old host fenced |
| G06a | 1 | Net/election policy | G04 G05a | 2 | I can trust a successor. | Freeze eligible human seat generations. One vote per human in the next epoch bound to the same match, committed checkpoint and agreed roster. Require strict majority including candidate, never shrink on partition. | All 64 masks and mirrored delivery orders. | No double voting, inherited tokens, CPU votes, minority settlement or stale epoch. | At a bounded deadline stop with the last confirmed record. |
| G06b | 1 | Net/recap | G04c | 2 | If we cannot agree I can recover the last safe course. | Freeze input, show interruption, retain latest settled totals and valid course replay with return action. | Loss before first finish, while provisional, after settled. | No leaked room info, drafts, new finish or false resumption. | Check the public recap on five survivors within 13 seconds. Sandbox and pre-admission stay distinct. |
| G06c | 1 | Net/links | G06a G05c | 3 | My vote reaches remaining players. | Exchange secondary links among bound humans before loss. Use current-generation direct peers, enforce monotonic authority expiry and freeze when isolated. | Six active peers, five survive. | Partition 3+3, observer, old host, unknown peer, silent traffic. | No commands from retired epoch. Deadline includes detection and election. |
| G06c1 | 1 | Net/links | G06a G05c | 2 | I recognize only other players in my match. | Establish standby channels between current human racers through a roster approved by the host. Channels have no game action authority. | Five guests see four other links each. | Refuse Watch, duplicate, wrong epoch, false identity or expired binding. | On handback close stale links. Leave or failure cleans up. |
| G06c2 | 1 | Net/fencing | G06c1 | 3 | An isolated host cannot finalize. | Enforce continued majority for human authority using expiring receipts. Freeze within the loss budget, drive one election and fail closed at deadline. | Loss on both host and guest. | Split, silent wire, stale authority and historical confirmations fail. | Exercise direct, slow, delayed and disconnected paths without changing Sandbox. |
| G06d | 1 | Net/recovery | G06a–c | 3 | I continue with my original score. | Install authority only after quorum on the same restored checkpoint. Preserve seats, elapsed time and credits. | Host exit in Race and results. | Dueling candidates and divergent recovery stop safely. | Five players continue under one new epoch with CPU cover, close rematch and verify fenced return. |

Use the [Raft paper, section 5.2](https://raft.github.io/raft.pdf) for one-vote terms and majority intersection. This game keeps a bounded recovery attempt. A CPU controller cannot cast a human vote. A transport disconnect cannot reduce the quorum. Stop at the earlier of a failed safe transfer or the 13-second deadline. G06 remains open until all four proofs pass.

| ID | Wave | Owner | Depends | Hours | Player story | Done | P | N | I |
|---|---|---|---|---|---|---|---|---|---|
| G06d1 | 1 | Net/ballot | G06a G06c1 | 2 | My backup peers agree on one continuation. | Bind ballots to direct eligible controllers, frozen journal and common survivors. Original humans count toward majority even under cover. | Reordered votes and readiness. | Reject relay votes, different cursors and late install. | All 64 survivor masks, partitions and membership changes stop or agree. |
| G06d2 | 1 | Net/roles | G06a G04c | 2 | My seat stays mine if someone else hosts. | Separate authority from racer identity. Cover former host as CPU once. Preserve journal, clock and scores. | Each possible successor. | Reject old epoch, repeated transfer and wrong checkpoint. | Cover before and after finish, one advance and rematch. |
| G06d3a | 1 | Net/standby adapter | G06d1 G06c2 | 2 | Only my current backup peers can vote. | Route direct ballot and ready frames on approved channels. Hold installed traffic until local agreement. Close on mismatch or expiry. | Five peers agree despite skew. | Drop foreign, premature, relayed, stale, delayed or repeated authority. | Simulate skew, leave, queue exhaustion and teardown. |
| G06d3b | 1 | Net/continuation | G06d2 G06c2 | 2 | I resume with one source of race commands. | Keep direct channels bound to the new authority and epoch. Recheck membership, lease, events and each result. | Nonzero host receives actions and delivers commands. | Drop old routes, unauthorized input and stale results. | Loss after migration still stops within budget. |
| G06d3 | 1 | Net/transport | G06c2 G06d1 G06d2 | 3 | I can continue after host loss if we agree. | Freeze input. Fence old routes. Install one successor over direct channels with renewed majority and command checks. Resume or recap within 13 seconds. | Five survivors keep clocks and independent cameras. | Split 3+3, divergent journal and second loss cannot add credit. | Actual loss before finish, during provisional and after settlement. |
| G06d4 | 1 | QA/continuity | G06d3 | 2 | I understand the interruption and can continue or leave. | Verify identity, frozen controls, handback and accessible recap. All see same times or safe interruption. | Five guests with Watch, mixed styles, dropped frames. | Withhold majority, stale host return. | Exact live build, six rounds and rematch under new host. |
| G07 | 1 | Net/sandbox | G02 | 3 | I experiment with friends | Untimed drop-in, duplicate items, replacement and shared pickups survive | Repeated noun persists | Host exit clearly closes | Late guest matches field |
| G08 | 2 | Net/admission | G02 | 4 | My last command counts equally | 60 Hz online maker windows admit before tick end plus 12 ticks for everyone | Last valid 899/2159/2399 | Equality late, no retiming | Host and guest cutoffs match |
| G09 | 2 | Net/claims | G08 | 5 | I can counter a lost grip | Batch eligible claims by shortest reach then cyclic lead 1+((zero-based contest+phase tick) mod 6), then sequence. Recheck dependencies | Independent claims stand | Loser retains stamp and phrase | 72 tie diagnostics plus closer guest |
| G10 | 2 | Net/safety | G09 | 5 | I get a viable escape | Require joint escape through pending hazards before spending. Apply Q05 notice and custody rules | Shared-safe dodge works | Reject incompatible landings | Late warning triggers bounded hold |
| G11 | 2 | Net/hold | G10 | 5 | I retain my original decisions | Seal inputs through cutoff, allow one genuinely missing emergency move per affected seat, restart within 2 s | Missing jump accepted | No replacement or extra purchase | Replay pending stamps once against moving targets |

## Generated Race and Sandbox

**Goal** — Preserve working sessions and personal qualification independently of maker points.

| ID | Wave | Owner/path | Depends | h | Player story | Done when | P | N | I |
|---|---|---|---|---|---|---|---|---|---|
| G12 | 1 | Race/tasks | G03 | 4 | I earn my own passage | cpuCourses.ts supplies equal starts, personal bell and/or parcel plus three distinct effective hill, lake and cliff creations | Each task combination qualifies | Carrying or reuse fails | Contested claims leave a solution |
| G13 | 1 | Race/gear | G12 | 3 | I climb using my gear | Validate owner and remaining ascents on contact | Fresh gear grips | Wall jump, foreign or spent gear fails | Replay charges once |
| G14 | 1 | Race/clock | G12 | 3 | I race the first finisher's time | Ready 2 s, zero until clock starts, open until T, close after 2T inclusive or all finish | Tie yields 1,1,3 | Retry never extends | Six elapsed times or misses without points |
| G15 | 1 | Race/next | G14 | 3 | I can replay or advance | Reserve fresh seed once per result including sixth unless locked. Keep completed map | Host rematches | Guest advance refused | Demo follows named racer and cycles |
| G16 | 1 | QA/online-match.mjs | G05,G06,G13,G15 | 4 | I can complete six races | Public six-client runner reconciles personal tasks, clocks, ranks, maps and rematch independently | Sixth seed reserved | Wrong place fails | Compare all six screens |
| G17 | 1 | QA/sandbox-online.mjs | G07 | 3 | I see my friends' experiments | Six live clients reconcile duplicate IDs, replacements and pickup effects | Late join agrees | Ghost copy fails | Exit closes all clients |

## Quick rotation

**Goal** — Every maker risks their own score and each guest can change the outcome.

| ID | Wave | Owner/path | Depends | h | Player story | Done when | P | N | I |
|---|---|---|---|---|---|---|---|---|---|
| G18 | 2 | Make/edit | G08 | 4 | I build a traversable challenge | 36 s, six accepted edits, visible gates and fallback, explicit refusal reasons | Sixth accepted | Blocked start, closure or overspend costs nothing | Five inspect and draft privately |
| G19 | 2 | Make/proof | G18 | 4 | I try and undo a trap | Public Proof rewinds before edits and Run. Undo restores links, traits and stamp | Undo to opening | Proof cannot score | Early Go or expiry preserves last accepted layout |
| G20 | 2 | Make/start | G19,G03 | 3 | I get an equal start | Reset progress and actions, count 1.5 s, then six share tick zero | Equal access | Held jump cleared | Maker gains no proof distance |
| G21 | 2 | Make/run | G20,G11 | 5 | I stamp while evading rivals | Three each, one outstanding, 45 ticks after acceptance. Distinguish pending, spent and refused | Six simultaneous stamps | Fourth, unsafe or claimed lift refused | Refunded guest evades and restamps |
| G22 | 2 | Make/finish | G21 | 3 | My crossing survives a tie | Capture each first valid tick 0–2399 before close, null misses, early close only after six | Six at 2399 count | 2400 fails | Shared exit survives reversed iteration |
| G23 | 2 | Make/raceScores.ts | C01 | 2 | I understand my points | One per later or missing rival, zero against equals, maker +1 finishing or −5 total missing | Maker 0, [10,10,20,2399,null,null] pays [5,4,3,2,0,0] | All miss still −5 | Independent pair tally matches |
| G24 | 2 | Make/ledger | G22,G23 | 4 | I see each maker take a turn | Add once, display arithmetic 5 s, retain recap, rotate six, share first | Joint winners shown | Duplicate verdict ignored | Rematch clears match state except explicit preferences |
| G25 | 2 | Make/observer | G22 | 3 | I learn after finishing | Follow rivals, pin public idea and inspect without interfering | Save rival phrase | No edits after finish | Recap reopens same cause |
| G26 | 2 | Make/cpu | G21,G05 | 4 | I face responsive opponents | Each maker or runner policy uses public observations and ordinary commands, including Solo and Watch | Revise failed proof or reroute | Hidden draft substitutions have no effect | Takeover respects remaining budget |
| G27 | 2 | QA/maker-online.mjs | G24,G25,G26,G06 | 5 | I can play Quick online | Six separate public browsers share seed, independently reconcile inputs, first and last ticks, six makers, totals and rematch | Full rotation agrees | Corrupted ledger fails | Both styles and mixed seats |
## Making must pay

**Goal** — Demonstrate that the best choice changes with opposing play, independently of board rewards.

| ID | Wave | Owner/path | Depends | h | Player story | Done when | P | N | I |
|---|---|---|---|---|---|---|---|---|---|
| G28 | 2 | QA/pairs | G27 | 4 | I can compare strategies fairly | Seal ≥6 starts per land spanning obstacle orders, lead/chase, makers, offsets, five denial/recovery alternatives and two responsive policies | Identical paired draws | Reject resource drift | Include Q07 pilot and full matrices |
| G29 | 3/4 | QA/choices | G28 | 2 | I can profit from adapting | Each setup and rival plays paired rotations crossing Go, matched wait, stock and terrain edit with direct/adaptive runs, frozen favorites and each removal | Log routes, stamps, ticks, points and standing | Reject missing counter | Replay identical starting state |
| G30 | 3/4 | QA/reversal | G29 | 4 | I sometimes prefer immediate Go | Each land proves profitable adaptation over all controls, successful counter, maker recovery and strict Go reversal against different rival | Removal erases changed best route benefit | Reject speed alone, dominant tactic/tool, seat bias or lost counter | One public six-browser reversal per land |

Run G29–30 first on the slice before scaling. G39 requires this pilot only. Wave 4 repeats on all eight lands after G42. Include G3's 192 policy windows and 48 removals, then Q07's 768 and 192 plus distinct wait controls. Tune terrain and affordances only.

## Board journeys and progression

**Goal** — Six independent orders change the current field and later opportunities. Use one Estuary district and fixture neighbors first.

| ID | Wave | Owner/path | Depends | h | Player story | Done when | P | N | I |
|---|---|---|---|---|---|---|---|---|---|
| G31 | 3 | Atlas/roads | G24,G30 pilot | 4 | I plot an affordable route | Maker three steps, scout one or Hold, one purchasable step, exclusions and posted tolls | Alternate path quotes | Revisit or banned destination refused | Six private previews show weather, supply and uncertainty |
| G32 | 3 | Atlas/orders | G31 | 4 | I lock my whole choice | Atomic route and optional service. Reveal together after six seals or 15 s with visible free defaults | Travel only requires relock | Invalid offer retains draft | Timeout never spends |
| G33 | 3 | Atlas/purse | G32 | 3 | I budget travel | Start one, cap four, debit before Depot and finish income | Shared Depot credits each | Hold cannot farm | No Fare affects scoring |
| G34 | 3 | Atlas/sites | G32 | 3 | I contest a service | Each flag, Switch, Workshop and Dispatch records winners and losses by ascending ring from maker offsets −1,+1,−2,+2 per round | Explicit defense wins | Timeout cannot bid | Reordered reveal identical |
| G35 | 3 | Atlas/vote | G34 | 4 | I understand my influence | Six endpoint marks plus two prior cargo votes, ties by contributing priority | Affordable substitute changes kit | No false decisive credit | 83,106 independent tallies |
| G36 | 3 | Atlas/journey | G33,G35 | 4 | I follow my trip | Reveal 5 s or Express 2 s, Arrival 1.2 s opens less recent qualified variant | Both doors ready | No animation head start | Same maker field across seats |
| G37 | 3 | Atlas/return | G36 | 4 | I revisit changed terrain | Consume old overrides once, sample played family gauge on final step, retain new shipments and six positions | Both successors reachable | No overwrite on simultaneous offer | Next weather and exclusions agree |
| G38 | 3 | Atlas/opening | G30 pilot | 3 | I encounter contrasting challenges | Each pilot plate/family/kit screens ≥19 seeds under Content 04, retains two contrasting starts | Activity at 1/4/10/60 s, unstamped 22–30 s and systemic routes | Upstream removal changes outcome, invalid fallback fails | Replay both plus another solution per plate |
| G39 | 3 | QA/district | G37,G38,G30 pilot | 4 | I can influence the first district | Six clients play through return and another order | Guest alters route before Make | No carryover field progress | Replayed journey matches live |
| G40 | 4 | Atlas/survey | G39 | 4 | I recognize every stop | Each board district supplies eight named sites, marks, roads and aliases per survey | 192 sites, 120 civic | Reject phantom junction | AT-01 connects 120/112/112 lanes |
| G41 | 4 | Atlas/machines | G40 | 5 | My path changes tomorrow's travel | Each country implements its tide and passage, lift imbalance or light and charge rules including finale | Equal-price paths diverge | Counter cancels advantage | AT-03 replays from actual starts |
| G42 | 4 | Atlas/catalog | G39 | 3 | I get varied openings | Repeat G38 per remaining cell across 48 plates × three families × three kits | ≥8,208 screened, 864 retained | Reject duplicate variants | Verify 3,456 site outcomes |
| G43 | 4 | Atlas/receiver | G42,G37 | 3 | My Workshop choice survives | Each of 24 receivers proves two distinct working inputs and gauge across boards | Threshold changes successor | Depleted input fails | AT-05 bench and field agree |
| G44 | 4 | Atlas/opponent | G41 | 4 | I face strategic scouts | Each AT-07 policy anticipates weather, switches and future maker turns | Saves then spends | Cannot read hidden orders | Outplays visible default |
| G45 | 4 | Atlas/finale | G43,G44 | 4 | I finish a complete board | Each length 12/18/24 archives every page, shared winners, replay and rematch | Watch cycles after 8 s | No phantom trip | Six rematches rotate opener forward and starts backward |
| G46 | 4 | QA/reach | G41 | 3 | I can leave empty-handed | AT-02 covers 15,552 cases plus weather and Switch states | ≥3 free maker sites across ≥2 districts | No stranded scout | One-step alternate mark survives |
| G47 | 4 | QA/depth | G45,G46 | 4 | I can beat predictable play | Each board/length runs Q13 and AT-04/06–09 histories, both paces and conflict rotations | Costly denial changes later choice | Reject dominant loop, default or cheapest-only strategy | Compare income through finale |
| G48 | 4 | QA/sixth | G45 | 3 | I matter between maker turns | Each Standard board logs actual waits and meaningful alternatives between seat six's three turns | Every guest influences supply or route before Make | Passive wait fails | Intervene every Run and save rival idea |
| G49 | 4 | Atlas/archive | G45 | 4 | I can revisit a dispute | 24 crowded pages restore from ≤64 KiB summary plus bounded causal archive | Creator and trigger identified | Missing detail labeled, no private data | Rejoining captions agree with uninterrupted play |

## Resilience and independent proof

**Goal** — Detect a single divergent command, result or view before promotion.

| ID | Wave | Owner/path | Depends | h | Player story | Done when | P | N | I |
|---|---|---|---|---|---|---|---|---|---|
| G50 | 5 | QA/checkpoints | G49,G06 | 3 | I resume fairly | Each phase boundary restores agreed commitments per Q09 | Sealed journey spends once | Reject stale branch or second loss divergence | Replay preserves verdict without repeated sound |
| G51 | 5 | QA/network | G50,G11 | 4 | My receipt arrives on time | Each Q08 steady and reversal profile at 150 ms RTT, 2% loss measures Lock and stamps separately | Wire/display p95 below 350/350 ms steady, 410/450 reversal | Reject hidden waits | Reconcile safety displacement and wall time |
| G52 | 5 | QA/ferry | G51 | 4 | I trust a disputed finish | Both shores under reordered loss, frame drops and host loss before acknowledging two tick-2399 crossings | One agreed tie and rotation or recoverable stop ≤13 s | Reject false acceptance frame | Six synchronized views, audio and duplicate rejoin |
| G53 | 5 | QA/masks | G24 | 3 | My seat never changes credit | Each maker covers 64 finish masks and permutations including simultaneous last tick | Independent scores agree | Reject double credit | Shuffle seat processing |
| G54 | 5 | QA/endurance | G47 | 4 | I can watch uninterrupted | Each audio mix runs ten consecutive Watch games covering nine board/length combinations plus Long | 186 contests | Leak or stall fails | Separate 20-minute legal peak |
| G55 | 5 | QA/guests | G48 | 4 | I can play from invite through rematch | Each input path completes Long, both paces across runs | Six concurrent creations | Reject lost handoff | Six views include two uncut guest solutions |
| G56 | 5 | QA/authors | G55 | 3 | I recognize who intervened | Each of three separate P02 free-choice Long runs records attempts and actual waits | Maker plus two authors change a chain | Reject staged incident credit | Compare public cause against guest observations |
| G57 | 5 | QA/controllers | G45 | 3 | I get the same opportunities with CPUs | Each 0–6 independently simulated player count exercises all makers and legal loads | Equal start | Hidden information substitution never changes CPU commands | Compare masks and outcomes across seat offsets |
| G58 | 6 | QA/public | G16,G17,G30,G49–57 | 4 | My group can finish online | Each freeze proof and live runner repeats separately on candidate, including public Long with rejoin, 24 contests and finale | Six matching ledgers | Seventh refused, stale evidence fails | Independent ordinary-control replay through rematch |
