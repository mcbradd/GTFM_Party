# QA review · Round 3

## Product

- **Strength.** Both doors precede stamps, so timeout no longer has to resolve a collision with an earlier stamp. Rejected placements explain the ordinary-floor rule.
- **Weakness.** “Any bare floor” makes a promise about every legal entrance. The contract’s default exit function must always find an exit at least six Manhattan steps away within the safe-route cap.
- **Opportunity.** Enumerate entrances on all six maps and assert that early finish and timeout resolve identical missing doors.
- **Threat.** A route that meets the simulation budget can still prove hard to read at race speed. Timed newcomer evidence should determine whether to change the cap.

## Production

- **Strength.** The preview gate requires six public clients, and the promotional gate retains the same five newcomers through comprehension.
- **Weakness.** The loss check gives no assertion for a guest departing during their own build or at race expiry.
- **Opportunity.** Inject losses at those boundaries and assert one takeover, unchanged seat ownership and exactly one score update.
- **Threat.** I challenge the moderator’s network split if preview invitations imply remote play has already been qualified. Require the recorded two-network result before making that claim.

**Vote.** Proceed to implementation with these fixture additions. Another paper round adds little before running them.
