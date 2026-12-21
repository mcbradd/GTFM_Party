# Game artist review · First ascent · v1

**Changes required before sign-off.** I reviewed [v1](../spec-v1.md) at `deedb1a`, blob `d11263330c9874963da12042fa206349461d1d28`, against game `161b435` and [QA](../qa/README.md) at `82fe59c`. These are design findings. The proposed cues have yet to be rendered.

## Strengths

The separate pickup silhouette and local action make sense when six racers overlap. The [existing view](../../../../src/games/edition/draw.ts#L4586) reserves space around the sack for player numbers. A named text cue can still guide a racer when a rival hides the sack. The next-frame switch to personal doses preserves the distinction between contact and earned uses.

## Weaknesses

**A1 · Maker alignment, lines 13–15 and 45.** “Check your start” loses the side precisely where the departure matters. In the previous portrait [placement review](../../loop-02/reviews/artist-render.md), the fit view compresses the entire bank. The [lens](../../../../src/games/edition/placementLens.ts) samples only 82.5 vertical units, so a high bag and footing can fall in separate views. Keep the side and start dependence readable together, for example “Chalk right · start matters”. For a centered sweep describe the reference as “Above launch” without prescribing a movement. Test mirrored partial overlaps during drag and after reopening at fit scale. The maker must distinguish them without resolving two nearly coincident strokes.

## Opportunities

**A2 · Prove a sideways choice, lines 25–26, 36 and 44–45.** A straight success could satisfy the single display-driven check. Require a slower guest to succeed on an offset where straight misses, with five rivals racing. Show a neutral launch, confirmed activation, lateral press and release from visible cues. Include displayed frames and applied ticks for both steering edges through contact and landing. [240279](../rising.md) is a useful candidate. At [full speed](../../../../src/games/edition/river.ts#L268), [ten scheduled steps](../../../../src/games/edition/party.ts#L1322) allow 23.3 units of continued travel. On steps, test that delayed release preserves support or omit the unsafe direction.

## Threats

**A3 · Attachment, lines 27 and 45.** “Check alignment” alone leaves steering authority ambiguous. Identify a fixed line before attachment even when the bag appears centered. A [wall grip](../../../../src/games/edition/river.ts#L3899) can move sideways and lose contact. Give it a distinct instruction such as “Stay on pier”. Capture the transition when a rival supplies a rope before the press and compare a grip at the same bank. Reject a stale steering command, a line label on a grip or an implied receipt.
