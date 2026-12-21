# Initial 02 · Independent game programmer SWOT · v2

**Signed off for an implementation trial** on `4584c4e717c76cecfe7b51f0aa1d437ae2444331` at `27183a2`. All programming concerns from v1 are addressed. I compared the specification to source tree `6381dfd`, the pinned observer and existing control and freight records. I ran no game and opened no fresh rooms. The build, independent comparison and hosted checks remain outstanding.

## Strengths

* The rescue requires the same contested plank, a genuine pre-step ray hit and subsequent movement for all three trapped racers. Credit at tick 431 belongs to P4. P1 and P5 receive no plank credit. The expected finish order gives P5 five strict beats and one maker point. The sixth race establishes rotation.
* Generation decoding, the parcel at (310, 296), both seated and displaced plank heights, and the unchanged upper mill now have explicit checks. A version regex change alone would fail these checks. The revised release plan keeps the six-client version assertion and shared no-jump crossing intact.

## Weaknesses

* None of the 295 known slower entrants finished close. I independently recomputed the new safeguard from 371 matched complete turns. Among 147 eligible starts, mean delay was −3.20 ticks, yet there were 11 new line rejections, five disappeared rejections, eight severe losses in eight rooms and five reversals. The excess is 3/147. That would exceed the limit if repeated on an equivalent fresh panel. The two panels must stay separate.
* The known turn-five increase of 16 long unsupported passages among 366 starts is close to the new five-point limit. The separate turn check prevents faster crossings on turns one and six from masking it.

## Opportunities

* Use 18667 turn 1 P2 and 28397 turn 6 P2 to check both severe-loss paths. The former extends the race by 1,234 ticks. The latter loses a strict beat despite only 12 ticks added to the race. Compare raw counts with the strict greater-than boundary before rounding.

## Threats

* In `cb1b586` the observer records x and y when drafting begins. Submission adds its tick and acceptance. In 18667 P2 starts the line at tick 918 and submits at 1860. Label the recorded position by its actual tick. If a submission position is needed, capture it passively at the request. Keep a rejection cause unknown without evidence.
* Confirm both clocks off, all six CPUs and automatic advancement on an actual launch. Use the control observer on the frozen build. A profile-specific v7 probe cannot certify a playable v8 link. Any new persistent stall or physically lost route remains disqualifying even when the historical room completes.
