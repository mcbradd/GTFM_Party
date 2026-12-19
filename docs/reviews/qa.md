# GTFM_Party QA review

## Product specification

### Strengths

- One circuit gives every seat a maker turn, and the scored race makes the maker run the same course as everyone else. A six-runner results panel can show exactly how arrivals became points.
- Curated words, visible modifiers, undo and live placement previews create observable authoring behavior. The stated rejection of arbitrary text, account-free entry and numbered seats reduce the surface QA has to cover.
- Landscape, compact viewport, touch, keyboard, reduced motion and silent cues are named requirements. Solo and watch make it possible to exercise a full match without arranging a group.

### Weaknesses

- “Traversable route” has no acceptance definition. A floor-connected route may force an involuntary slide into a reset, enter a stall loop or take longer than 20 seconds. “Distant” lacks a metric and threshold. Doors and stamps can also change which interactions are legal.
- Hazard resets sound like the retry mechanism, but the rules leave unclear how retry begins, whether any momentum or terrain delay survives, and what happens if the last move lands on the exit on the same tick as expiry. The actual time left on each screen and which screen decides the outcome need a shared contract.
- The authoring target includes two door selections, text, placement and possible undo in 35 seconds. Portrait suppresses input while the host clock runs. A phone keyboard can cover the board or cause layout resize during the same interval. A beginner could lose most of their sole maker turn before placing anything.
- “Same constraints” and “imperfect navigation” leave latitude for CPU cadence or foreknowledge to dominate scores. In solo, bots decide five of the six maker courses and five of the six opponents on the player’s course.
- Numbered seats, mascot faces and a foremost local runner are promising, but full overlap, gate visibility behind movers and modifier distinctions are not validated under compact landscape and reduced motion.

### Opportunities

- Specify a maker-facing legal-placement rule with an exact distance metric, door fallback order and a movement-valid route budget. Exercise it after every geometry-affecting edit and on timeout.
- Validate scoring comprehension with concrete panels for maker success, maker failure, both zero extremes and a tied match. Include a phone-first timed trial that asks a new maker to place an adjective–noun stamp and recover from an error.
- Publish short, deterministic examples for forced movement, fire and water, and CPU decisions. A rule example can drive tooltips, a fixture and a regression assertion together.

### Threats

- Short invite codes, intermittent connectivity and browser suspension can create perceived matchmaking failures before anyone sees the game. Losing the host erases the circuit, so delayed or ambiguous failure feedback has a high cost.
- A course can be mathematically solvable but unfair on touch, under clock delay or after a forced-movement chain. A maker can also benefit from prior knowledge of an obscure interaction rather than a visible shortcut.
- Participants who cannot type and stamp quickly may fall back to watching, and long build waits compound over six stops. A consented replay trial could expose that failure even if all automation passes.

**Blocker.** Define and test playable reachability in the same simulation and race budget handed to players, including forced movement, resets, exact expiry, manual and fallback doors, and the final legal stamp. Agree on the scoring of an exit reached at the deadline.

**Vote.** Approve a rules prototype. Hold product acceptance until the reachability contract and timed phone authoring pass.

## Production plan

### Strengths

- Pure fixed steps and an authoritative host give deterministic rules a clear test boundary. Typed fixtures and separate worktrees let presentation and simulation advance without editing shared entry points.
- The milestone gates include release verification, screenshots, attribution and a hosted real room. Keeping mock transport and actual signaling checks distinct is the right starting point.
- The plan assigns shared dependency, release and entry point ownership. A revert path exists if a release escapes the gates.

### Weaknesses

- Most checks are labels rather than reproducible acceptance tests. “Safe path,” “correct maker,” “complete 0–6 matrix” and “public exact artifact” need inputs, assertions and retained evidence. Define watch as zero humans, then test solo and each hosted headcount through start, six turns, results and restart.
- Match, physics and words own decisions that cross files. A sole-file assignment omits the exact payloads, simulation tick semantics and test ownership needed to integrate them. No plan row explicitly owns runner input buffering, room protocol fixtures or live release evidence.
- The room check opens two contexts while release requires six clients. Multiple contexts on one network do not cover failures across networks. A public broker and direct WebRTC are assumptions. The plan leaves relay availability, connection timeouts, invitation collisions, and the user’s failure state unspecified.
- “Reject stale commands across phases” omits same-phase duplicates, late snapshots after advancement, disconnect/rejoin identity, seat reassignment during an active maker turn, and score correctness after disruption. Host suspension differs from a tab closing and deserves a distinct check.
- Touch emulation cannot establish real landscape keyboard behavior, browser background throttling or physical mobile connectivity. Gate 3 calls for a real room but does not specify devices, networks or caps on retry.

### Opportunities

- Freeze the fixture contract before worktree fan-out. Record deterministic input ticks, phase transitions, full snapshots, terminal outcomes, and minimal state required to replay a failure.
- Add a fault matrix with duplicate, delayed and reordered game commands, partial joins, dropped guests, tab suspension, host close and signaling outage. Assert accepted commands, single scoring, seat ownership, and the user-facing recovery or terminal outcome.
- Verify the deployed revision from a release identifier in the public build. Preserve the URL, revision, timestamp, browser/device/network mix and a match transcript or screenshots alongside the PR checks.
- Put the critical hosted smoke test on a phone and desktop on separate networks, with real touch and the onscreen keyboard. Exercise host and guest failure states deliberately.

### Threats

- A green mock can conceal a broken deployed multiplayer path. Same-host or same-LAN contexts can all pass while realistic friend connections fail.
- Unbounded or contradictory motion rules can leak into authoring checks, bots, previews and guest rendering if separate modules interpret them independently.
- Main may deploy successfully while CDN or browser cache serves an earlier client. Mixed revisions and versioned snapshots need explicit handling in the public verification.
- Under delivery pressure, screenshots and generic “real room” evidence could be accepted without recording exact revision, matching outcomes or how a failed connection appeared to the player.

**Blocker.** Make public release conditional on a recorded check of the exact deployed revision across independent networks and real devices, with a full match and explicit pre-start rejection, guest-loss and host-loss assertions. Also require deterministic six-client fault coverage for state convergence and scoring.

**Vote.** Approve milestone implementation once fixtures are agreed. Hold deployment sign-off until the public gate is reproducible and passes.
