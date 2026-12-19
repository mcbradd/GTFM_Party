# UX review

## Product specification

### Strengths

- The six-stop circuit gives every seat one authoring turn. The same map becomes a shared race, so building and spectating have a clear relationship.
- Automatic CPU seats let a host start with whoever has arrived. Local identity, numbered racers, distinct gates and visible sound equivalents give the interface several ways to communicate the same event.
- The signed score reveal can turn abstract rules into a concrete result. Shared ties and no luck bonuses make it possible to explain the winner from the visible record.

### Weaknesses

- A first-time maker has 35 seconds to interpret the board, choose two doors, discover the vocabulary, manage a keyboard, place traps and verify a course. A failed text attempt can consume the only human authoring turn in a solo match. “Distant” and “useful errors” promise guidance without defining what the interface must say or when.
- At 640×360 a 13×7 board must coexist with status, text input and touch controls. Closing the keyboard is only one step. The spec leaves selection, scroll, focus restoration and the ability to see the target cell during composition unspecified.
- Five players spend each build observing someone else. An observer can plan, but placements and door choices can invalidate that work. Across six stops the nominal build phases alone can take three and a half minutes. A guest needs a readable board and a clear next action while waiting.
- The scoring sentence about everyone through or everyone stuck relies on “everyone” including the maker. The panel must distinguish the maker from the five counted runners and show which outcomes counted. A total alone conceals the difference between achieving an objective and getting zero.

### Opportunities

- Put a curated adjective and noun picker on the first screen of the maker flow with exact previews and one tap to equip. Keep typed discovery available and show how to recover an invalid selection without losing the current target.
- Show legal gate targets after the first choice and visibly confirm auto-filled doors. During the ready beat, label the entry, exit and local runner in the same view.
- Keep the score equation next to the grouped runner results. Reuse the same visual vocabulary for instructions and the actual reveal so a player can point to each counted runner.

### Threats

- Portrait recovery keeps the clock running. A rotate prompt or family interruption can spend an author's only turn, even though the fallback technically produces a playable board.
- Four letters entered verbally are vulnerable to mishearing or joining the wrong room. A rejection or disconnect needs an immediate recovery action and enough context to tell a normal failure from losing the host.
- A legal route can still be effectively unusable under the movement clock. A maker may mistake the legal indicator for assurance of race feasibility, then read the result as arbitrary.

**Blocker and vote.** Hold product approval until a first-time maker can place entry and exit and one modified stamp without coaching before the 35-second deadline at the minimum viewport. Include touch input and a live keyboard in a separate typed pass. Check that players can identify the entry and exit and explain the signed result from the first reveal.

## Production plan

### Strengths

- Rules-first fixtures make it possible to test real interface states before networking lands. Compact view, reduced motion, silent defaults and overlap each have a named owner.
- The plan separates deterministic transport coverage from a real room test and preserves a public verification gate. This gives the integrator a place to catch environment-specific failures.
- Screenshots for visible work create a comparison point for changes to the board, overlays and mascot rendering.

### Weaknesses

- Editor, illustration, results and shell each have local checks but nobody owns the combined space budget or the timed touch journey. Every row can pass while the experience fails during keyboard opening, rotation or transition to racing.
- Gate 2 touch emulation gives no evidence of native keyboard layout, browser viewport resize or focus recovery. Even a screenshot taken on a phone between interactions cannot show when input becomes unusable.
- The browser matrix counts clients. It does not specify first-run comprehension, mistaken room codes, tab suspension, keyboard recovery or whether the same player can go from build through results to replay. “Follow-up playtest before marketing spend” puts practical usability after the release decision.
- No gate requires showing the intended error text or recovery affordances after host loss in the actual guest view. Room state correctness alone leaves UX ownership unclear.

### Opportunities

- Assign the integrator a single scenario spanning editor, board, shell and results, using a human maker on touch and another participant on desktop. Capture the run and record elapsed time, input recovery, objective completion and the answer to the score question.
- Feed presentation fixtures with crowded occupancy, longest supported labels, partially completed forms, expired authoring and disappearing hosts. Include controls and board in every scene capture.
- Test room entry recovery before the full matrix. Use a mistaken code, a full room and a host ending mid-turn, with expected messages and destinations specified.

### Threats

- Integration can first expose combined layout, input and timing defects in sprint 5. With one file per epic, fixing them late can require several coordinated owners across presentation and shell.
- A real room can pass on one network while common restrictions still strand guests. Undefined UX for loading and timeout increases the chance users remain in a dead-end lobby.
- Host suspension can end a session that was healthy during scripted coverage. The race should make session loss obvious and route users back to an actionable menu.

**Blocker and vote.** Hold production approval until the integrator owns an observed minimum-viewport timed touch journey in the release gates, with a native keyboard pass on a phone and a first-time maker and result comprehension check before public release.
