# First rise controls and maker evidence

The [registered comparison](player-protocol.md) at 1699218 passed against the matched release. This is evidence for the smaller player benefit in [the signed decision](../spec-v2.md). It measures one automated policy under controlled timing. The paired room panels decide general improvement and safety separately.

## What changed for P2

Profile 240279, automated player windows P1 and P2, four simultaneous CPU rivals. Both builds loaded the same link, x3116 y78 chalk above the right bank, x3170 stone. Both windows played real keyboard bindings and submitted the recorded forms. The host ran each step and the guest rendered once per three steps. See [machine receipts](player-results.json) for links, six first finishes, scores, applied masks, use names, spending and peer sample counts. Player numbers are one-based. The creator at the end of each first launch row is zero-based.

| Source and control | Receipt | First funded ascent | Finish | Points |
| --- | ---: | ---: | ---: | ---: |
| 161b435, guided twice | — | — | miss | 0 |
| db80b12, guided twice | 1788 | 1887 | 3660 | 5 |
| Candidate, wait another 12 ticks before pressing D | 1788 | 1887 | 3660 | 5 |
| Candidate, wait another 12 ticks before releasing D | 1789 | 1914 | 3687 | 5 |
| Candidate, decline direction | — | — | miss | 0 |

Both builds stop at x3073.0, use boat and skis, then activate the ball for third use on tick 1739. The old view shows chalk location, then “Climbing · ball”. The candidate shows Stop by frame 1714, “↑ Launch · then right to chalk” on 1720 and the steering cue on 1741. The fixed approach had already requested the stop at 1708. W was fixed too. Only the in-flight commands respond to the new display.

| Candidate edge | First relevant display | Requested | Host received | Scheduled | First applied |
| --- | ---: | ---: | ---: | ---: | ---: |
| Neutral W down | 1720 | 1728 | 1728 | 1738 | 1739 |
| W up | fixed pulse | 1731 | 1731 | 1741 | 1742 |
| D down | 1741 | 1747 | 1749 | 1757 | 1758 |
| D up | 1759 | 1765 | 1767 | 1775 | 1776 |

Six guest frames carried the steering cue before the release cue. Ten further frame intervals separated that release cue from the displayed receipt at 1789. Host and guest physics agree through results. Both builds have the same P2 pose, inputs, mechanism and credits up to the first applied direction. The new press ends at x3115 with real contact, six doses, support on tick 1873, ready at y−25, and six charged climbs. A separate held-S check shows “Release ↓” on 1741. S release applied on 1775, neutral instructions returned on 1777, W applied on 1799, contact on 1848, finish on 3720. The same launch ignoring steering missed. Both checks preserve ordinary cancellation.

## Choice and limits

* With all policies fixed, x3080 y78 rewarded a straight bounce. All six finished. P2 earned 5 on tick 3708 and maker P1 earned 2 on 4099. Holding D from 1747 through 1770, applied 1758–1781, made P2 miss. On x3116 y78 the same pulse earned 5 on 3681 while straight missed. The fixed right control recognizes the new active “stay straight” label as well as “steer right”. This diagnostic intentionally ignores its direction. The primary reader remained frozen. All five opponents, including the maker, missed on this difficult offset. Neither placement is an estimate of typical rooms.
* On 91918 P2 saw the available P4 rope before pressing W. W at 2094 attached to that line from x3073.66 on 2105 and missed. Instead D at 2094 and W at 2106 moved the stance before attachment to the same line from x3110.04 on 2117. Contact on 2198, a personal wing from 2262, funded chalk from 2444, three personal uses and finish at 3969 earned 5. Both branches used the displayed second launch action. The original diagnostic without that second press stopped after the line with two uses. The improved rider input demonstrates a legal choice on one link, independent of the matched comparison.
* A separate 240279 guest queued W at 2249. P3's line became available on 2252, the view changed on 2254, and the queued W took that line on 2260. The guest saw shared rope, distinct from the private firing action and the claw user's “Stay on pier”. No sideways rescue appeared. The first gear fixtures prefixed both rig names with “equip” and failed to build them. Using their actual commands supplied both.
* The offset step showed “keep straight” through the missed 12-tick window, zero deviation from the moving step axis, and support on 1870. It missed the bag. Deliberately holding D starting 1759, applied from 1770, displaced P2 by 25.66 at 1780. Support broke on 1781. The cue cannot lock movement.
* At 390 × 844 with reduced motion, P1 entered b, blurred, added a, erased both and blurred, then used touch Jump and a right stick drag. Actual touch events from Chromium, with their timestamps aligned to the shared test clock, launched on 2231 and obtained six doses on 2280. Standard gamepad input was emulated. The right stick panned the camera while the left stick, D-pad and A produced zero online movement. No claim about physical hardware. An earlier build retained a typing prompt after blur. In db80b12 it clears when the field is empty. The center-screen stick can overlap the badge. Starting lower left at x72 y460 leaves the badge clear and produces the same inputs and contact. On the high link the HUD can cover the sack. The main action, side, height, number, uses and objective remained readable. The extra x3116 y175 case showed the lower supply and earned contact on 1772.
* Two maker views covered the opening, center, mirrored partial overlaps, offset, two fit-scale reopenings, denial, cancellation, obstruction and undo. The initial f250fe4 preview kept “above launch” with a stone moved into the departure. The corrected version showed “Check approach” while dragging and after acceptance in both views. A denied move onto the stone preserved the link and undo restored the original. The release, first corrected steering preview 9199a5f and final source agree on the paired outcomes recorded above for their respective cues.

## Label recheck

The revised item labels in db80b12 moved clear of P2 on the visible receipt and cleared the marked bag on placement. The new capture directory contains 156 native views, including the same 146 filenames from 3c4146f and a second ten-frame touch sequence under lower-left. The check repeated 20 mixed races and compared every retained first-rise sample in common, both players’ action and score records, six final inventories and the 54 maker links and labels against 3c4146f. All matched. The two matched release runs still use 161b435. The 12-tick delay and extra release demonstration did not change.

## Reproduce

Use a disposable QA checkout with these scripts and the release source tree at 161b435, retaining its scripts/level-study dependencies. For example, commit just the QA harness and its level-qa2 adapter over the release source locally. Run the baseline commands, then use the same checkout with the candidate source tree. The runner records HEAD:src, so exercise clean committed source trees. Preserve test-results/p3 between runs. Requires the existing Playwright and Vite installation and free port 4552.

~~~sh
node scripts/level-qa3/players.mjs baseline:guided:3116:ball:1726,1744,1774 repeat
# Switch to the tested candidate source tree.
node scripts/level-qa3/players.mjs guided:guided:3116:ball:1714,1720,1741,1759,1789,1831,1870 repeat late:late slow:slow-release straight:straight right:right center:straight:3080:ball:1720,1741 edge:right:3080 rider:straight:3116:ride:2089,2107 adjust:adjust:3116:ride:2116,2119,2200,2263 grip:straight:3116:grip:1744,1759 fire:straight:3116:fire:1720,1741 pending:straight:3116:pending:2248,2254,2263 step:late:3116:step:1720,1741,1759,1801,1846 break:break:3116:step:1771,1783 retry:straight:3116:retry:1744,1777,1801
node scripts/level-qa3/players.mjs touchdown step-touchdown:late:3116:step release:guided:3116:retry:1744,1777,1801,1819,1849 visible:guided:3116:visible:1720,1741,1759,1774
node scripts/level-qa3/bindings.mjs
node scripts/level-qa3/bindings.mjs --lower-left
node scripts/level-qa3/maker.mjs test-results/p3/fe5c0c5b/maker
node scripts/level-qa3/check.mjs
~~~

To repeat the earlier label comparison with both sets of recordings available, pass the results directory, new source tree and prior source tree to check.mjs. The exact arguments are `test-results/p3 fe5c0c5bf6017ae9e4efaf0c8a2922bff2fc5004 aeb1b58fe39685c9eb019a0a81d3e0169cb61f7a`.

Each branch records the synchronized six-seat simulation before the result override. Queue arrays store seat, host tick, mask, guest sample, previous display, shared timestamp and schedule tick. Applied masks include A=1, D=2, W=4, S=8. Guest inputs are DOM events. The two games exchange real ordered packets in memory. Rendering and the shared test clock are controlled, with no forced position, credit, contact or result. This supplements the published six-client proof.
