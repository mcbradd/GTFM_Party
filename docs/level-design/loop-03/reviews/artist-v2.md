# Game artist review · First ascent · v2

**Signed off for implementation.** I reviewed [v2](../spec-v2.md) at `d3fb3bd`, blob `455760016f66f13be9abb527b4e56b904d4bf612`. All three [v1 findings](artist-v1.md) are resolved in the specification. The rendered game and the value of the cues still require evidence.

## Strengths

- **A1 resolved, lines 13–24 and 54.** Mirrored partial overlaps name the side and warn that the start matters. “Above launch” describes the reference without promising a pickup. Drag and reopened fit views test whether the maker can read the difference even when the [lens](../../../../src/games/edition/placementLens.ts) crops the footing.
- **A2 resolved, lines 33–34, 45–47 and 55.** A slower guest must miss upright, then steer successfully after a confirmed launch. The test records both steering edges through landing and finish with five rivals moving. The delay applies to release as well as press. Steps stay neutral even when an offset bag tempts a correction.
- **A3 resolved, lines 35–36 and 56.** A fixed line warns before attachment even at center. Grip and steps have distinct support instructions. The same-bank comparison and a rival's line arriving on either side of the press expose stale advice.

## Weaknesses

The [goal bar](../../../../src/games/edition/party.ts#L846) already combines location, task and use count with the current action. The launch examples omit some required information. Judge the full portrait composite against the explicit side, height and action order requirements, including when the text wraps.

## Opportunities

The matched player comparison in line 65 can isolate the first actionable display change. In the [bounce example](../rising.md), only 49 ticks separated launch and receipt. The slower guest's rendered frames and scheduled inputs will show how much of that interval was usable.

## Threats

A rival can hide the sack or change which tool activates while input is pending. Reject a steering prompt on an attached line or a correction that arrives too late for support. The first readable frame and actual commitment must be compared on that racer's own view. Human reaction and preference remain unmeasured.
