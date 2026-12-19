# User Acquisition review

## Product specification

### Strengths

- “Type the trap. Beat your own course.” gives a short clip a setup and payoff. An ice stamp followed by a visible slide can convey what a typed word actually does.
- Instant solo and watch modes allow visitors to see the game without recruiting friends. Account-free browser entry and automatic CPU fill reduce the commitment required of early groups.
- The maker's shortcut and the other players' attempts give a returning group a reason to talk about a particular round. Shared ties avoid extra rules at the end.

### Weaknesses

- The longest path to first fun may start with an orientation prompt, a room-code handoff, a board reveal and up to 35 seconds watching someone else edit. Those are abandonment points before a guest moves.
- “Type the trap” may promise open vocabulary. Rejection before the first effective placement makes the premise feel narrower than advertised. A visible supported example and a touch shortcut should be present before input and usable during onboarding.
- The four-letter code works aloud when everyone already has the page. The normal asynchronous invitation needs the host to communicate both a URL and the code. Guests who arrive late may get no route to the next match, and “return home to play again” implies rebuilding a room.
- Only the maker scores. New racers may reasonably think finishing earns their own points. One results panel can explain the arithmetic after the first race, but the first ready beat needs to explain whose score this race affects.

### Opportunities

- Test an uncoached invitation from a group chat. Compare URL plus code with a single room link that enters the code, then give guests one explicit next action. Keep verbal codes for players in the same room.
- Test two short storefront clips, one showing a typed word immediately changing the board and one showing the maker's shortcut beating the field. Observe whether viewers can predict what they will do after clicking.
- Give spectators one small visual cue to inspect the course during the first build. Test whether guests can identify their runner and start moving without the host explaining the controls.

### Threats

- Phone rotation and keyboard switching can make an interested mobile visitor miss the only join opportunity. The host may start in response to silence and lock out the guest.
- Unreliable peer connections or loss of the host can turn an invitation into an unrepeatable failure. Players experience this as the game losing their group.
- A full circuit is a substantial first ask. If invitees leave before their own maker turn, a replay question posed only to finishers will miss the acquisition failure.

**Blocker and vote.** Proceed with the prototype. Hold acquisition approval until first-time groups can follow an actual invitation from their phones and complete a race without coaching. Require a clear outcome and next action for guests who cannot join, including after a match starts.

## Production plan

### Strengths

- The gates cover real signaling and a public artifact as well as deterministic rules. Sole ownership for shared entry and release offers a clear integration point for onboarding.
- Solo, watch, six clients, orientation and disconnects are in scope, giving release QA the building blocks to exercise the visitor journey across devices.
- The plan explicitly places playtesting before marketing spend and avoids account or tracking dependencies.

### Weaknesses

- Every named acceptance test can pass while guests still fail before their first race. There is no accountable owner for onboarding, invitation handoff or defining success from a visitor's perspective.
- Gate 2 uses touch emulation. That leaves real keyboard and rotate behavior, background-and-return during invite handoff, and usable error screens unverified on actual phones.
- Gate 3 calls out one real room and a client-count matrix. Neither specifies a participant coming from an out-of-game invitation, a second network, a rejected late join, or a restart with the same group.
- “Follow-up playtest” has no replay denominator, disconnect breakdown, time-to-first-race target, sampling method or release decision tied to the observations.

### Opportunities

- Give the integrator ownership of a single end-to-end invite smoke test on the public build. Run it with uncoached hosts and guests on actual phones, starting in a group chat and crossing distinct ordinary networks.
- Write down entry, join, first movement, first race completion and a second-game decision as observation points. Count all invite attempts, record timestamps and failure reasons manually with consent, and set a pass threshold before the sessions.
- Add a test of join errors and return paths under expired code, started room and host loss. Verify that wording tells guests how to recover and that the host can bring the group back together.

### Threats

- A broker outage or network incompatibility can invalidate the acquisition path while the static-site release and mock suite remain green.
- Connected play arrives in the final milestone. A mobile or real-network finding can surface after costly presentation work with no named owner or time for repair.
- Direct launch pressure could turn the unnamed playtest into a post-launch task. Without denominators and failure reasons, later drop-off remains hard to distinguish from weak interest.

**Blocker and vote.** Approve the implementation plan conditional on a named owner and an acquisition gate before promotion. The gate must use real invitations on the hosted revision, actual phones across distinct ordinary networks, uncoached first-time players, and a recorded result from each invite attempt through the first race.
