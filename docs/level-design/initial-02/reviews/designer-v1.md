# Initial 02 · Game design review of v1

**Changes required before sign-off.** I reviewed [v1](../spec-v1.md) at `80b4eeb`, blob `8a268163705dc6dc691f9d6a9617156a038e13b9`. I support testing the proposed terrain. One admission decision needs to be settled before exposing the fresh rooms. This review uses archived first matches with six ordinary CPUs, both timers off, no editing phase and the usual in-race words. I did not run fresh rooms.

## Strengths

The [contact evidence](../qa/README.md) makes a credible case for repairing 48116. P6 still displaces P4’s plank. The three late arrivals regain support and clear it without pressing jump. P5 earns six and everyone gets a sixth race. This preserves the consequence of another racer writing first. An automatic crossing or a credit for borrowing would remove that consequence. Keep the specification's distinction between an available takeoff and the actual recovery.

The crate is a coherent reason to change these three run-ins. The shorter landing missed a trapped center at x 288. The universal change stranded a previously successful racer at the summit. The [profile rule](../freight.md) leaves that turn alone, keeps the bank out of the channel and can survive reopening a course.

## Weaknesses

“Reject a repeated access loss” is ambiguous when a slower racer finishes after losing a draft. The [CPU priorities](../../../../src/games/edition/raceChoices.ts) depend on position, owned gear and earlier builds. In 18667 turn 1, P2 originally wrote shoes, boat and wing. With the crest P2 tried a long zip line after shoes, lost that request, then used two different drafts. Time in the second creek went from 199 to 838 ticks. P2 finished last and the round took 1,234 extra ticks. In 28397 turn 6, P2 lost a point while P4 gained one and the last finish changed by just 12 ticks. An unchanged round length can conceal a change in who has a competitive option.

## Opportunities

I paired the [archived trials](../findings.md) by room, turn and seat across control and freight in discovery and stress only. Among 147 starts below 30 WPM on matched completed turns 1, 5 and 6, the mean finish changed by about −3 ticks. A rejected `long zip line` occurred in 6 starts before and 12 after. Count each seat once per turn with an explicitly rejected submission. A new rejection can reflect a changed choice even if the racer never attempted the word before.

| Paired outcome for those slower racers | Newly rejected | Rejection disappeared |
| --- | ---: | ---: |
| Starts | 11 | 5 |
| At least 360 ticks slower or faster respectively | 8 | 5 |
| Of those, lost or regained a strict beat or moved the last finish by ≥360 ticks in the same direction | 8 | 5 |
| P2 in the previous row | 5 | 1 |

These are selected observations with reversals even within the same room. They establish a recurring cost worth testing. They cannot establish that the line caused it or that seat two is disadvantaged in general. The historical rescue is outside this comparison.

## Threats and required decision

**D1. Define what recurring harm defeats the narrow repair.** Pooled draft rates dilute this signal with unchanged turns and other words. A close-finish measure has little sensitivity for the slowest entrants. Specify the response before release testing.

1. On the existing and fresh comparisons separately, report both directions of the table above on the changed turns. Show the original choice, actual rejection reason or unknown, rival claim, fallback, third use, second creek, strict beats and effect on the last racer for severe cases. Distinguish a physically removed option from ordinary competition for a claim. Keep any new persistent stall disqualifying.
2. Set a concrete admission rule for the latter trade. I recommend withholding the repair if the fresh panel again shows an excess of severe losses over reversals exceeding two percentage points of matched slower starts on changed turns, across multiple rooms. The observed excess is 3/147, about 2.04 points. The proposed two-point tolerance is a design judgment. The population effect remains unknown. An explicit equivalent limit and decision for repeated harm would resolve D1. Keep the existing all-player safeguards and show the turn and seat split.

Do not extend this into bot tuning or a race deadline. If the cost fails the agreed test, keep the trial offline. Even a pass supports a specific recovered rotation. No comparable inlet wedge occurred in the 63 original screening rooms, and the close inlet counts fell from 5 to 3 in discovery and held at 8 in stress. Broad prevention, richer races and human enjoyment remain unproven.
