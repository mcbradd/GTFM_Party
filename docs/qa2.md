# QA review · Round 2

## Product

- **Strength.** The 50-step cap, 200 ms cadence, and last-tick rule make race feasibility and expiry testable.
- **Weakness.** Cell zero may already hold a stamp if timeout arrives before the entry is set. The rules leave reservation and fallback order implicit.
- **Opportunity.** Reserve a valid fallback pair before accepting any stamp, then use that pair to validate edits until the maker sets both doors.
- **Threat.** QA agrees with design’s conservative route test. Its cost is that a legal 50-step detour can still exhaust a novice’s clock through ordinary hesitation. Timed phone trials can measure that cost.

## Production

- **Strength.** Gate 1 now names expiry, takeover and score cases. The promotional gate records behavior on the exact public revision.
- **Weakness.** Gate 3 leaves the browser room’s seat count and network scope unspecified.
- **Opportunity.** Require a six-client public match spanning two independent networks, with host and guest loss checks recorded against the deployed revision.
- **Threat.** A simulated headcount sweep and same-network browser run could pass while remote friends cannot finish a match. I support delaying promotion until the newcomer trial. Connected preview sign-off still needs independent-network smoke evidence.

**Vote.** Proceed with the two clarifications above. Another paper round adds little before executable fixtures and live evidence.
