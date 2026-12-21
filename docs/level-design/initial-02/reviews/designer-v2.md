# Initial 02 · Independent game design review of v2

**Signed off for one implementation trial.** I reviewed [v2](../spec-v2.md) at `27183a2`, blob `4584c4e717c76cecfe7b51f0aa1d437ae2444331`. [D1](designer-v1.md) is resolved. Release remains conditional on the actual generation 8 rescue, the independent comparison and every safeguard. I used existing first-match archives only. No new gameplay or sealed rooms were run.

## Strengths

The repair preserves the contest at the water. In 48116 turn 5, P6 must still displace the plank. P4 must earn the use, P1 and P5 may borrow the crossing, and all six must finish and advance. The [contact checks](../qa/README.md) can distinguish a genuine landing and shallow deflection from a coincidental change in submission timing. The score and whole sixth turn matter as much as the three escapes.

## Weaknesses

Very slow entrants have little prospect of a close finish here. I rechecked the [discovery and stress archives](../findings.md) by room, turn and seat. None of 295 matched starts below 30 WPM finished within 120 ticks of the winner on either layout. On the 147 such starts on changed turns, a mean improvement of 3.2 ticks hid 11 newly rejected long zip lines and five disappeared rejections. Using [strict opponents beaten](../../../../src/core/raceScores.ts) and the change in last finish, I reproduced eight severe losses and five reversals. Five losses and one reversal involved P2. These observations warrant a separate test of the cost to slower racers.

## Opportunities

V2 now distinguishes a physical loss of access, which disqualifies the course immediately, from a contested draft with an available fallback. In 28397 turn 6, P2 lost a place and P4 gained one while the round grew by only 12 ticks. V2 retains both cases. The fresh panel alone decides recurrence. For example, with 100 eligible starts and severe losses in multiple rooms, four losses and two reversals meet the two-point limit exactly. Five losses and two reversals block release even if 48116 completes. This resolves the ambiguity in v1 without altering the CPUs or adding a deadline.

## Threats

Long unsupported crossings fell from 108 to 81 in the 1,110 matched starts on changed turns. Turn 5 went the other way, from 60 to 76 of 366, a 4.37-point increase. The separate five-point limit on each changed turn keeps this risk visible. The selection of profiles and tolerances followed discovery. Those observations cannot confirm their own predictions. Preserve the untouched fresh comparison, inspect any concentration of losses by seat, and retain the inherited summit stalls in the record. A successful narrow repair supports the specific recovered rotation. General prevention and more competitive variety each need further evidence.
