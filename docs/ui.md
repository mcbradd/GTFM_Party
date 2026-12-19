# UI review

## Product specification

### Strengths

- The phase sequence tells six people when to build, scout, race and review scores. A local seat marker and maker label give players two stable points of reference.
- Mint and gold gates have distinct jobs. Numbered faces, danger teeth and direction arrows allow redundant cues. Prioritizing the course over supporting scenery protects scan time during a 20-second race.
- Undo, meaning previews and a visible vocabulary can make experimentation recoverable. The visible equivalents for audio events and reduced motion are strong baseline commitments.

### Weaknesses

- The signature action requires placing two gates, discovering the vocabulary, entering text and targeting a cell inside 35 seconds. On a compact landscape phone the keyboard can consume the map or the clock. “Offer touch shortcuts” leaves the primary authoring path undecided. Entry placement and exit distance also lack explicit legal-target feedback and a recovery rule for a misplaced first gate.
- The title, lobby, build, ready, race and results journey omits phase transition ownership for touch input. A finger held through a transition could carry unintended movement. The rotation overlay could also hide the end-of-room state or trigger stale maker input when dismissed.
- The score examples contain the exception implicitly. All six stuck gives zero because no other runner arrived. First-time players need to see who was maker, who arrived and how those outcomes contributed before the next race replaces the result. An automatic advance can erase this explanation.

### Opportunities

- Make a searchable or tap-first catalogue the compact authoring surface, with a persistent countdown, a stamp preview and legal-target marks. Keep text entry discoverable and provide a keyboard dismissal path back to the selected stamp.
- Use a first-build fixture showing entry, exit, adjective, stamp and undo in order. Test whether spectators recognize the live edit and can distinguish scouting from control ownership.
- In results, map each counted opponent to a signed contribution and show the maker total change. Let a player explain two concrete cases aloud after seeing the panel.

### Threats

- Six runners emerging from the same cell can obscure the gate and local runner at the instant a player needs to orient. Number labels may become unreadable under movement.
- Phones can rotate or resize after room entry. A time penalty caused by UI recovery can feel like a rules penalty. Guests who lose the host need an explicit terminal state even if the rotation prompt is active.
- Error copy for unsupported words can encourage repeated guesses during a timed turn. If autocomplete buries the available catalogue, players may only reuse the first examples.

**Blocker.** Resolve the compact maker interaction contract and demonstrate one uncoached build on an actual phone with an operating-system keyboard. Keep the timer, legal targets and stamp selection recoverable through keyboard dismissal and rotation.

**Vote.** Hold product sign-off pending the compact maker prototype and observed first-run completion.

## Production plan

### Strengths

- Isolated worktrees and typed fixtures give the UI predictable states before rules and rooms converge.
- The editor, art, cast, sound and results have explicit ownership. Screenshots, mobile previews and reduced-motion checks are included in the acceptance vocabulary.
- The hosted artifact and real room are checked after integration. Independent work on deterministic fixtures and live signaling covers two different failure classes.

### Weaknesses

- The editor gate says “close keyboard” without stating what remains visible or whether selection survives. A touch-emulated browser rarely exercises the native keyboard, viewport resizing and focus behavior together.
- Shared UI state is spread among editor, cast, panels and shell. The contract lacks phase-transition focus rules, input state cleanup, resize ownership and typed fixtures for terminal room outcomes shown during another overlay.
- Presentation checks occur by subsystem. Each owner can meet their row while the full 640×360 layout clips when art, clock, editor and ribbon appear simultaneously. “Capture screens” leaves the states and pass criteria open.

### Opportunities

- Have integration own a compact-screen harness for all layers on one canvas, with fixed fixtures for place-entry, place-exit, vocabulary open, stamp armed, held touch, crowded start, results and host loss.
- Add a real-phone integration case covering keyboard open and dismiss, portrait and back, countdown progression, stamp recovery and race control. Record browser, device, screenshots and observed outcomes.
- Approve responsive and input ownership before work branches. Use the same fixtures across all reviews so layout and lifecycle disagreements surface early.

### Threats

- Real-time clock and keyboard failures discovered during the six-client milestone can force changes across art, shell and editor boundaries.
- A local mock room can miss repaint delays and disconnection timing that surface in the public room. Holding a movement control while entering a terminal state can leave stale input on return.
- A screenshot can mask clipped content once the viewport shrinks or text is zoomed, and it cannot establish whether touch controls remain reachable.

**Blocker.** Add an integration-owned compact layout and real-phone interaction gate before accepting presentation, with explicit fixtures, input behavior and evidence requirements.

**Vote.** Hold production sign-off until the gate has an owner and verifiable acceptance criteria.
