# GTFM_Party · Loop 02 · Independent game design SWOT

**Changes required.** The proposal addresses a real six-player failure. The acceptance tests still permit a useful CPU detour to stand in for a decision the maker and five rivals can read and execute.

Reviewed [spec v1](../spec-v1.md) at `75166d061995adbe6f8887887d13d94f83264d00`, blob `7969879639f5ed76e1321c9088f5cfe9c8b73860`, against game `6515e70`, [discovery](../findings.md), [launch trials](../launch.md) and [QA](../qa/README.md) at `7210309`. This is a pre-implementation judgment. I did not run a candidate or inspect an unseen panel.

## Strengths

- The maker can set a detour, put chalk in a launch path or omit it. All six retain their own movement, claims, pickups and scores. Leaving contact to [the actual body](../../../../src/games/edition/river.ts#L4725-L4745) preserves simultaneous access and the possibility of flying through a supply after launch.
- The [103175 steering controls](../qa/README.md) distinguish recovering all six finishes from merely waiting. The challenge sample deliberately concentrates difficult placements. Its 2,309 wipeouts in 5,460 ordinary-approach races and the single wipeout in 5,460 original-layout races answer different questions. Keep the separate panels, maker checks and individual loss review.

## Weaknesses

**D1 · A maker edit needs to change which action pays off (lines 15–19, 52).** The two examples can use different approaches or rival behavior, and the second can pass solely by collecting sooner. On 280874 P6 collected 11 ticks earlier with immediate search and finished 92 ticks later. Two arrivals at the bag are a poor basis for a design claim about competition. The mixed field changed several policies at once.

**D2 · A refused draft can coincide with a real opportunity (lines 23, 31–36, 53–55).** A rival can win the chalk claim and deploy the very bag that the losing player needs. Grouping a refusal with “no real eligible bag” can hide that opportunity. Conversely a conflict alone cannot locate a bag. The [conflict notice](../../../../src/games/edition/party.ts#L1712-L1741) and the local action have different jobs. On 192467 the bag appeared at tick 1920 and P2 launched at 1921. [Online input](../../../../src/games/edition/party.ts#L1312-L1316) ordinarily takes ten ticks. An immediate simulation response cannot prove the player could have changed a queued launch.

**D3 · An inaccessible bag can consume an untimed race (lines 46, 53).** A runner can bounce against a stone, getting slightly closer each time and repeatedly resetting an imprecise progress test. The player visibility check and 45-second completion average could both pass. The default untimed round could still leave five finishers watching that CPU.

## Opportunities for the revision

1. **D1.** Use the editor to make two legal links on one seed differing only in the bag position. Keep the same obstacle, objective, focal seat and gear, maker, approach, typing draws and five rival policies. Run a deliberate search and an ordinary launch on each link. Include the maker as a racer who can complete their own challenge. Show a reversal in which action yields a valid earlier finish or converts a miss. Require an earned place or completion difference in at least one pair. Log all six ticks, misses, strict beats and maker adjustment. Record the preview, actual location and input that worked. Check undo restores the original advice and link. Include one legal nearby obstacle edit that changes the advice while the bag stays put.
2. **D2.** Separate draft feedback from live eligibility. Preserve typing priority and rejection feedback. As soon as movement is available, point to an actual eligible shared bag even after a failed claim. Test a six-seat duplicate request where the losing racer uses the winner's bag, earns no construction credit for it and finishes with three personal uses. Include a displaced bag discovered during play. Drive the choice from visible cues with normal scheduling and log the first displayed cue, press, applied tick, contact, launch and finish. Keep an already committed launch legal and report a late miss honestly. Do not demand a one-tick reaction or a mandatory wait.
3. **D3.** Specify a finite pursuit limit on the shared clock and what reopens a failed attempt. In the existing blocked case, show that an unchanged inaccessible bag cannot renew pursuit through oscillation. Show ordinary departure resuming when available, the other five continuing independently and state clearing on rematch. Check behavior before any deadline or host intervention. No change to the end rules is needed.

## Threats

The mixed challenge field recorded 47 lost finishes, nine of them makers, and 3,497 slower repeat finishers. Treat any candidate loss as an individual case, including races where the affected rival never changed policy. The mixed-field discovery totals cannot forecast the release gain. All recorded finishers used chalk, but the [finish rule](../../../../src/games/edition/river.ts#L4843-L4855) never requires that noun. Protect alternate launches and limit conclusions to demonstrated player actions.
