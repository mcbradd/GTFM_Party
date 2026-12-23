# Studying a six-player race on one generated course

Issue #3 needs evidence that the maker and five rivals can finish and that more than one approach can compete. This diagnostic uses a private build of the production Demo host. It reuses [the original accelerated sampler](../race-sample.mjs), the [terrain generator](../../src/games/edition/terrain.ts), [maker layouts](../../src/games/edition/cpuCourses.ts), [host loop](../../src/games/edition/party.ts) and [scoring](../../src/core/raceScores.ts). Its scripted racers cannot measure player enjoyment, network latency, readability or the choices humans would invent. Use the [published six-browser match](../../docs/production2/verification.md) for release evidence.

## Running a study

Run from the repository root with the locked dependencies and Playwright Chromium installed. Use an empty destination name under an existing parent directory. The runner creates the directory and refuses to overwrite an existing one. A short pilot and a full hour are separate runs.

```powershell
npm ci
npx playwright install chromium
New-Item -ItemType Directory -Force test-results
node scripts/level-study/run.mjs --out test-results/pilot --seed 31982 --count 8 --workers 12
node scripts/level-study/run.mjs --out test-results/hour --active-seconds 3600 --workers 12
```

A random 32-bit seed drives a shuffle without replacement of room seeds 0–49151 and one random maker index per room. Hold out rooms 49152–65535 for later comparisons. To replay an hour, pass its manifest seed to `--seed` and the terminal event's level count to `--count`. Another option is a JSON array of integer profile IDs supplied with `--profiles`. Use `--port` to replace 4527 and keep simultaneous checkouts separate. The script uses a real lobby timer set to 45 seconds. Players ordinarily get an untimed race. The optional `--seconds 120` measures later recoveries under an extended deadline. With `--baseline` the runner records only untreated observations for a comparison panel.

## Interpreting the evidence

- `manifest.json` records the source revision, script digests, random seed, timer and experiment settings. The first study's working copy of `instrument.mjs` ended in a blank CRLF line. Git normalizes this to LF. This changes the byte digest, with identical JavaScript.
- `events.jsonl` is the chronological knowledge base. Each level starts with two six-round matches on a frozen generated course, including its CPU maker objective. On every arm the maker rotates through all six seats. The experiment deliberately holds the level constant across those turns. Ordinary matches change the course as the maker changes.
- `levels/<profile>.jsonl.gz` contains concatenated gzip members. Each member holds one JSON line for a six-round match. Sort by arm and block before pairing. The room, profile, maker, replay hash, interventions, opening assignments, WPM, word requests and acceptances, per-racer traces, scores and cumulative totals are retained. A replay hash describes maker placement and profile. Apply the specified width and timing interventions separately to reproduce those trials.
- A profile contributes time only after all required arms and decisions are written. The runner unions overlapping browser race intervals once, omitting startup, loading, between-round delays and samples of 1.5 seconds or longer between timer reads. It finishes the last profile in full. `complete` records total active milliseconds. A live PID, partial event stream or interrupted profile does not establish a complete hour.

For the deadline sensitivity panel, pass a JSON array of the first 48 completed discovery profile IDs in order to a second run with `--profiles`, `--baseline` and `--seconds 120`. Compare with `node scripts/level-study/deadline.mjs test-results/hour test-results/extended`. This reads both sets of compressed observations, verifies digests and scoring, and checks that first finishes, word requests and launches up to the earlier deadline agree. The result separates late finishes from racers still missing at the longer deadline. It does not add to discovery time.

## What the trials isolate

All six racers use legal, mutually distinct opening priorities. The production code handles draft timing, word and family conflicts, placement, fallbacks, steering, simultaneous physics and scoring at 120 Hz. The accelerated view advances two ticks per frame. Six rotations and a mirrored second block make each policy appear twice in each seat and twice as maker. The first valid finish tick wins against every later finisher and miss. Ties give no credit. Strategy comparisons remove maker points while the stored score and total include them.

Opening and first-ascent dominance have separate criteria in the manifest. If a leader emerges, its hypothesis and threshold are flushed to disk before interventions run. Each arm reuses the same room, maker sequence and opening assignments. Plausible mechanisms are tested on the original leader. A failed prediction can refute the specified contrast on this field. It cannot rule out every possible cause.

| Test | Change                                                                             | Interpretation                                                                                                                                                                     |
| ---- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H1   | Regenerate the second channel at widths 610 and 790, rebuilding dependent geometry | A width-sensitive opening should change both its lead and relative arrival at the far edge of this channel. A repeated endpoint is marked.                                         |
| H2   | Use the same draft length for all opening attempts, first 6 then 11 characters     | Checks opening phrase cost with original seat speeds, corrected keystrokes and normal word semantics.                                                                              |
| H3   | Charge 3 then 18 characters for the shared chalk draft                             | Freeze the two earliest mill arrivals from baseline. Measure their wait for chalk and separation at first ascent. Missing pairs are counted through the complete-pair denominator. |
| H4   | Compare those timing arms and a maker bag at the mill                              | Requires H3. Follow the original first-launch group and rivals through each treatment, including changes of tactic.                                                                |
| H5   | Assign six rival kit priorities twice, in different orders                         | Balance each priority against seat, maker and opening. Distinguish requested from actual first launches, including shared lines.                                                   |
| H6   | Place a maker chalk bag near the first landing or on the mill approach             | Compare pickup, finishes and maker outcomes. A gain over early placement alone provides no evidence of a gain over normal play.                                                    |

A launch trace gives tick, x, y, item name, creator seat (or null), and mechanic. Times are shared simulation ticks. Item-use credit belongs to the owner under production rules. Shared equipment access can change which racer benefits and whether a planned launch occurs. The CPU planner normally converges on the mill and uses chalk repeatedly. Frequent chalk use alone does not demonstrate a strategic advantage.
