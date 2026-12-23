# Testing what a word looks like and what it does

**GTFM_Party · Research and proposals · December 20, 2026**

A maker places a fan. Six people need to see what it is, anticipate the wind and understand who earned credit. A collectible picture of the same fan should look like a fan and move nobody. That distinction, explicit in [coursePiece](../../src/games/edition/words.ts), is the first test I would give any proposed tool.

**Recommendation** — Start with a local inventory, real game frames and independently specified behavior checks. Add a small image–text model for ranking confusing art and a separate search for omitted interactions. Spend most simulation time on changed rules and the items they affect. Keep the results separate. A recognizable item can do the wrong thing, and a perfectly implemented rule can make little sense.

All six proposals are unattended diagnostics. They leave the six racers on their own cameras and controls, with no testing UI, pause or vote. The [published online match](../production2/verification.md) remains the check for six independent clients. These recommendations introduce no release gate or change to the game. Costs below are relative engineering estimates. No model, timing or accuracy result has been measured on this library.

| Proposal | What the report would tell you | Recurring work | Priority |
| --- | --- | --- | --- |
| 1. Catalog sweep | Which words actually resolve, draw, respond and clean up? | One pass per affected entry | Foundation |
| 2. Visual checks | What vanished, looks identical or changed at race scale? | Pixel comparisons | Start here |
| 3. Word recognition | Which alternative word best explains a confusing image? | Local inference per unique crop | Pilot before trusting |
| 4. Interaction contracts | Did the correct effect reach the correct player, and does it fit the design? | Short deterministic simulations | Start here |
| 5. Missing interactions | What should apply even when the item declares no rule? | Indexed comparisons and targeted probes | Highest value for omissions |
| 6. Combined actions | What breaks when effects overlap, repeat or arrive together? | Bounded generated sequences | Focus on risky combinations |

## What the original team actually did

[5th Cell described a tool](https://gameinformer.com/b/news/archive/2009/10/05/news/scribblenautstidbits) that cycled through spawning and deleting every object to expose crashes. [Jeremiah Slaczka described checking individual objects](https://www.gamedeveloper.com/design/fountain-of-scribbles-5th-cell-s-jeremiah-slaczka-speaks) while acknowledging that the possible action sequences defeated exhaustive testing. [Joseph Tringali’s postmortem](https://media.gdcvault.com/GD_Mag_Archives/GDM_November_2009.pdf#page=27) explains the combination of inherited rules, exceptions, shared animation and specialized art.

The useful lesson is to give every item a cheap check, then spend additional effort on exceptions and combinations. I found no public evidence that the DS team assigned recognition scores to sprites. The [historical evidence appendix](scribblenauts-qa.md) separates documented practices, later recollections and gaps, including what slipped through QA.

## 1. Cycle through the implemented catalog

**Decision** — Adapt the original spawn/delete tool to answer a stronger question. Can a word survive the path from typing through placement, play and round reset?

**Reuse the broad test already on main.** I counted 5,925 noun entries and 2,240 adjective entries in the [frequency table](https://github.com/mcbradd/GTFM_Party/blob/b6ce90dbac9fda2f7c4181184d9953238be829de/scripts/english-frequency.json). Those 8,165 entries have 7,864 distinct spellings. They are corpus targets, not a count of unique sprites or all possible phrases. The [existing English check](https://github.com/mcbradd/GTFM_Party/blob/b6ce90dbac9fda2f7c4181184d9953238be829de/scripts/check-english.mjs) resolves entries, reloads courses, checks selected pickup behavior and simulates twelve ticks with six racers. Its public editor step is conditional on `RELEASE_SHA`. Reuse its word and host cases offline. Add observations at those same steps before creating another sweep. A finite velocity after twelve ticks says little about whether a delayed effect is right.

Use the Vite-loaded [word parser](../../src/games/edition/words.ts). Its community imports depend on the build environment. Reading only the JSON folders misses built-ins, and reading only [briefs](../../src/games/edition/vocabulary.ts) includes planned work. Start with `courseNames`, then expose a read-only test inventory of the registered nouns, spellings, senses, traits, colors, community definitions and adjective recipes. Reconcile it against the accepted maker and personal paths. Record unavailable forms separately from unexpected rejections.

1. Save the raw phrase, selected meaning, canonical noun, effective modifiers, `useKey`, owner, legal context and resulting object type. Test every registered spelling for resolution. Keep different senses distinct. Only share expensive work after confirming the same render and behavior inputs.
2. Place each admissible base item on valid seeded terrain. Exercise each adjective on compatible hosts, including at least one where the baseline lacks the effect. Check edits, course serialization and reload where supported. Count legal base items, modifier cases and sampled combinations separately.
3. Capture an idle frame, a response to a known stimulus, recovery and removal or round reset. Check for exceptions, invalid coordinates, unintended fallback art, missing bodies where required, orphan effects and growing live counts across repetitions. Retry a placement failure on known clear ground before blaming the item.
4. Keep one record for every stage, even when an earlier failure prevents the next. Preserve a minimal replay, two crops and the first divergent tick on failure. Distinguish unsupported, unreachable, failed and unmeasured.

Reuse [object checks](../../scripts/check-objects.mjs), [vocabulary assertions](../../scripts/verify-vocabulary.mjs) and the [placement script](../../scripts/play-object.mjs) as sources of fixtures. The object checks already iterate ordered community-object pairs, reverse evaluation order, compare racer velocities and check that activation changes the rendered frame. Preserve those checks. They do not tell us whether a player can recognize a shirt or whether a missing rule should exist. The placement script checks prompts and race startup. It does not establish visual meaning. An injected physics fixture can diagnose a rule but cannot establish that normal controls reach it.

**Acceptance example** — A test copy that resolves a valid word to the wrong sense must fail before art scoring. A removed object that leaves wind running must fail cleanup even if its pixels disappear. Report the frozen catalog denominator so an accidental deletion cannot quietly improve the pass rate.

## 2. Measure visible differences at play size

**Decision** — Use cheap deterministic checks first. They can prove a missing image, detect lookalikes and localize rendering regressions without interpreting language.

Capture the production [canvas painter](../../src/games/edition/draw.ts) at fixed simulation ticks, animation times, camera scale and device pixel ratio. Save an isolated transparent render, a label-free crop at its real on-screen size and an untouched gameplay frame. Compare the same scene with and without the item at the same tick. Keep shadows and surrounding actors out of the isolated mask. In each racer’s view distinguish off-camera, occluded, intentionally faint and unexpectedly invisible. Compare only seats with equivalent visibility.

- Check occupied area, clipping, contrast against local backgrounds, anchor drift and correspondence between visible support and collision surface. Allow declared decorative overhang. Compare relative size and hue against the same unmodified host. Use pattern checks for stripes or checks. A hidden or translucent modifier needs its own expected opacity.
- Hash identical frames. For near matches, align masks while preserving aspect ratio, compare overlap and color distribution, then group nearest unrelated nouns for inspection by the scoring stage. Exclude true aliases. Flag reused silhouettes as potential confusion, never automatic failure.
- Compare idle, peak and recovered states. Check timing against the effect trace. Use [Playwright’s environment guidance](https://playwright.dev/docs/test-snapshots) for stable reference images and [structural similarity](https://scikit-image.org/docs/stable/api/skimage.metrics#skimage.metrics.structural_similarity) only for aligned, adequately sized crops with explicit data range. A changed baseline signals a difference. A consistently wrong baseline still passes.

**Worked source check** — I compared the two slash-separated 8 × 8 frames in each definition cell by cell, ignoring row separators. Occupancy changes count only transitions to or from a dot.

| Definition | Changed symbols out of 64 | Changed occupancy out of 64 |
| --- | ---: | ---: |
| [Shirt](../../objects/shirt.json) | 26 | 16 |
| [Building](../../objects/building.json) | 20 | 2 |

A silhouette-only check would discard most of the building’s changes. The painter also alternates frames during a reaction, so a single screenshot could catch the idle image. These are data measurements, not rendered recognition results. Seed blank, clipped, frozen and color-only variants to verify that each detector responds to its intended defect.

## 3. Rank the intended word against plausible mistakes

**Decision** — Pilot a locally stored CLIP image–text encoder, initially ViT-B/32, on the same captures. [CLIP](https://proceedings.mlr.press/v139/radford21a.html) supports classification by matching images and text. Its [model card](https://github.com/openai/clip/blob/main/model-card.md) warns about fine distinctions and label choice. [GameTileNet](https://arxiv.org/abs/2507.02941) illustrates the separate problem of labeling low-resolution game art. None establishes accuracy for this game.

**Build the comparison once.** Use the resolved sense, accepted synonyms and short equivalent prompts such as “a pixel art shirt” and “a game sprite of a shirt.” Normalize each text vector, average within a sense and normalize again. Precompute all sense vectors. Compare each normalized image vector with the complete sense bank by dot product. Keep label text, menus and file names out of the image. Pad without distortion and compare nearest-neighbor enlargement with the model’s standard preprocessing on held-out cases.

**Score three questions independently.**

| Question | Measurement | Interpretation |
| --- | --- | --- |
| Does it look like the noun? | Target rank, nearest wrong sense and cosine margin over that rival | A negative margin names the model’s preferred alternative |
| Does the modifier show? | Same noun with opposite or absent modifier, plus a direct pixel measurement when available | Compare yellow apple with red apple. The default apple is already reddish, so allow visually equivalent descriptions |
| Does the combination read correctly? | Contrast the full phrase with one-word substitutions and swapped attributes in a matched scene | Detect a correct color on the wrong object |

Use controlled alternatives as in [SugarCrepe](https://proceedings.neurips.cc/paper_files/paper/2023/file/63461de0b4cb760fc498e85b18a7fe81-Paper-Datasets_and_Benchmarks.pdf). A property like grip belongs in a motion test. Abstract words need special treatment. When a card intentionally uses text or a symbolic emblem, separately check its displayed wording, symbol and readability in context. Report “label-dependent” if the isolated picture cannot identify the sense. Never credit text recognition as a successful drawing. For a collectible, score the miniature’s identity separately from the card frame. For an action word, compare before, during and after frames with the measured movement.

**A readable score** — For each applicable question, report 100 × wins / valid views, where a win requires the intended sense to beat every non-equivalent alternative by a calibrated margin. Count valid ambiguous views as non-wins. Show excluded views, the worst margin and results by state and background. Give equal weight to predefined views, so duplicate frames cannot inflate success. For example, three wins in four views give 75/100, with “jacket” the nearest rival in the fourth. This is an illustrative model score, never a percentage of people who would recognize a shirt. Without calibration, display raw ranks and margins only. With no valid views, report unknown.

**Pilot decision** — Start with unmodified reference captures and known wrong pairings. Use separate within-family swaps, unrelated swaps and modifier deletions. Include ordinary and deliberately cluttered backgrounds. On the development split, choose the margin that catches the most known mistakes within a provisional budget of one false warning per 100 known clean comparisons. If too few verified controls exist to assess that budget, keep the score exploratory. Compare pixels alone, embeddings alone and both together on the same held-out families. Retain the encoder only if it catches more wrong-word substitutions at the same false-alert budget. If a family is consistently ambiguous, preserve that uncertainty. An optional later comparison is retrieval against independently labeled, rights-cleared game-art examples. Exclude the tested sprite and its derivatives. Skip that comparison where independent references are missing.

## 4. Verify behavior and judge whether it makes sense

**Decision** — Maintain a small, independently sourced table of expected outcomes. Each row describes an actor, target, trigger, preconditions, exclusions, effect, time window, recovery, visible cue, ownership and credit. Attach a source and scope to each claim. Derive intent first from the [game spec](../production2/product.md), [scoring rules](../production2/scoring.md) and word briefs. Keep implementation-derived observations separate. Copying both rules and expected answers from an item would let the same mistake pass twice.

For every implemented interaction, run the smallest valid example and a matched control with only the trigger removed. Record the trigger, fired rule, signal, target, state or velocity change, visual response and credit. Separate the effect immediately before the physics step from the eventual trajectory after collisions. Use tolerances established by repeated identical runs. Require the control to rule out a jump, gravity, coincident device or unrelated contact as the explanation.

| Case | Expected observation | Control or ambiguity |
| --- | --- | --- |
| Shirt in wind | The brief calls for nearby racers to lift. Compare vertical velocity with the same setup without wind. | A nearby racer alone can trigger glide. Absence of lift need not mean absence of reaction. |
| Building with charge or sound | In isolation charge should lift and sound should drop. The community rule acts on nearby dynamic bodies and excludes its own body. A rising racer alone cannot establish that the elevator in the brief visibly moved. | With both inputs, the last matching declaration in the current [reaction code](../../src/games/edition/objects.ts) favors drop. Treat that precedence as observed in source until backed by a design rule. |
| [Rubberized](../../adjectives/rubberized.json) host | Check grip and rebound independently using horizontal slip and upward velocity after matched impacts. Check the pattern separately. | A checked texture alone proves neither property. Avoid a host that already saturates both effects. |
| Collectible fan | Preserve the subject image and collectible behavior. | Wind from the picture would contradict the explicit exception. Compare with a working fan in the same orientation. |

**Judge logic separately from execution.** Apply explicit, versioned mappings from word senses and effects to documented intent and exceptions. Keep unmapped cases unknown and log conflicting sources. Classify each effect as supported by the word’s ordinary meaning, supported by a documented game convention, contradicted, or unexplained. Record evidence for direction, target, magnitude, persistence and feedback. For example, wind catching cloth fits the shirt brief. Heat causing the building to lift appears in its data but is unexplained by the short elevator brief. Flag that as a design question the tool can retain unattended. Do not silently call it a bug or change it. An intentional fantasy rule may still lack a readable cue.

Report required outcomes passed / exercised, forbidden outcomes observed, unknowns and untested rows separately. A wrong recipient or unauthorized score is a failure even if all other rows pass. Show the smallest counterexample with evidence explaining the judgment.

## 5. Find interactions that were never declared

**Decision** — Compare two independently constructed lists in both directions. This is the part most likely to find omissions that ordinary regression tests preserve.

**List A records what the game can do.** Inventory every reachable effect and its consumers across the [simulation](../../src/games/edition/river.ts), [actions](../../src/games/edition/actions.ts), [surface rules](../../src/games/edition/surfaces.ts), [devices](../../src/games/edition/power.ts), [tools](../../src/games/edition/tools.ts), other reachable handlers and community rules. Start from the race update and placement paths. Trace registrations, event dispatch, trait reads, state changes and score writes. Include passive reactions, self-interactions and both directions of a pair. Record unclassified branches, unreachable paths and effects seen only at runtime. The six community signal types alone cannot describe the whole game.

**List B records where each effect belongs.** For each sense and context, collect positive and negative expectations from independent contracts. Add ranked hypotheses from three sources.

1. **Family and material.** Compare siblings with the same affordance, mobility, state and ownership. Check inherited defaults and overrides. Derive likely material independently of the runtime flag being tested. Otherwise deleting that flag also deletes the test.
2. **Peer behavior.** Count distinct families that respond under matched conditions, excluding the candidate and duplicate aliases. Show support as a fraction and list counterexamples. Adapt [Engler and colleagues’ work on anomalous code patterns](https://www.cs.purdue.edu/homes/xyzhang/spring07/Papers/engler.pdf). A popular mistake can be shared by every sibling. Never turn frequency alone into a requirement.
3. **Optional offline knowledge.** Use [WordNet senses and noun hierarchies](https://wordnet.princeton.edu/) and a filtered [ConceptNet download](https://github.com/commonsense/conceptnet5/wiki/Downloads) for [purpose and capability relations](https://github.com/commonsense/conceptnet5/wiki/relations). Map only unambiguous senses to an existing game effect. Treat a bridge’s purpose as a reason to probe support over water, with no presumption that every bridge floats. Preserve source attribution, version and terms. Skip unavailable resources without stalling the run.

**Prioritize the evidence.** Put documented contradictions affecting ownership, scoring or finish access first. Next come missing documented responses, then candidates supported by multiple independent sources, then single-source guesses. Deduplicate variants by root cause while retaining every affected word. A learned association that conflicts with an explicit game exception loses to that exception.

**Join by effect, roles and context.** Index by capabilities for speed, then account for every item against every effect family as applicable, excluded with reason, or unknown. Include a check for items with no indexed matches. Exercise required pairs and ranked candidates using actual stimuli. An absent explicit rule may already be covered by generic physics. A declared rule that never fires may be shadowed or unreachable. Track each separately.

| Evidence | Finding |
| --- | --- |
| Required, trigger reached, effect absent and control valid | Confirmed omission or broken implementation. Trace where the effect disappears. |
| Required, but no legal trigger reached | Coverage gap. Save the failed setup. |
| Plausible from peers or language only | Candidate omission with supporting and conflicting examples |
| Explicit exception, trigger reached, control valid, effect absent | Correct exclusion |
| Forbidden effect observed | Incorrect extra interaction |
| Effect observed without supporting intent | Unexplained behavior, even when its own test passes |

**Worked probe** — [Magnetic targeting](../../src/games/edition/river.ts) skips fixed, nonmetal and carried targets, among other filters. With a source in a race, test a free metal target on the same layer at 299 units and again at 300. The code excludes distances at or above 300 and below 1. Compare a fixed twin and a different layer. If a known metal item lacks the metal flag, the independent materials list should still schedule it. Distinguish an incorrectly resolved material from a failed force calculation. The numeric boundary characterizes this revision. It does not establish that every metal in ordinary life is magnetic.

**Acceptance example** — Remove both a required reaction and its paired test in a temporary fixture. The separate expectation must still detect the loss. Add a contradictory effect to a collectible and verify that the negative rule catches it. Report confirmed gaps, candidate gaps, exclusions and unclassified families with separate counts. No finite inventory proves all commonsense relationships.

## 6. Exercise overlapping effects and six-player competition

**Decision** — Use constrained combinations for breadth and short, repeatable action sequences for depth. [NIST’s combinatorial testing guide](https://csrc.nist.gov/pubs/sp/800/142/final) supports covering interactions among selected parameters. Pair coverage across factors is different from testing every noun against every other noun.

- Always include explicit requirements, exceptions, repeated self-pairs and known failures. Generate legal pairwise coverage across material, modifier, stimulus, state, terrain, owner, layer and timing. Increase to three-way coverage around specific risks such as wet state × power × contact. Record the covered and feasible tuple counts. Preserve illegal inputs as rejection tests outside that denominator.
- Use [model-based commands and shrinking](https://fast-check.dev/docs/guides/model-based-testing/) to generate short sequences such as place, activate, transfer, drop and reactivate. Track a simpler independent model of ownership and credit. Retain the seed, command path and smallest failing sequence found. Bound ticks, object growth and repeated emissions. Distinguish an intentional continuous effect from runaway creation after the source disappears.
- Apply [metamorphic tests](https://arxiv.org/abs/2406.05397) by changing one thing that should preserve a result. Recoloring the same noun should not grant another distinct use. Relabel seats and the maker together in an otherwise symmetric setup, then map results back. Preserve legitimate priorities and geometry. Swap input delivery order at the same simulation tick to expose accidental first-seat advantages.

**A concrete collision of actions** — The [spray change](https://github.com/mcbradd/GTFM_Party/commit/b6ce90dbac9fda2f7c4181184d9953238be829de) gives a useful test. Put two reachable burning crates near one shared extinguisher. With all six eligible racers activating that tool on the same tick, expect one jet and one extinguished target. Record which target wins and compare reordered inputs. Repeat with a blocked path, then a personal extinguisher beside a shared fire and its owner’s burning build. The [play instructions](https://github.com/mcbradd/GTFM_Party/blob/b6ce90dbac9fda2f7c4181184d9953238be829de/docs/play.md) distinguish personal use credit from shared tools, which do not count as switches. A group notification alone cannot prove individual credit.

**Six-player evidence** — Keep all six active on one shared clock. Check that a single transferable object has at most one holder, a personal item credits only eligible use, and one racer’s success leaves the exit available. Compare each seat’s visible target, holder indication, independent progress and final totals. Record simultaneous claims without inventing a winner where no tie rule exists. Verify the maker can take the same route. Test first qualifying finishes through the last legal tick.

For example, with P1 making and ticks `[10,10,12,15,null,null]`, assuming 15 is legal, the expected deltas are `[5,4,3,2,0,0]`. With P5 making instead they are `[4,4,3,2,-5,0]`. Compute expectations by counting later or unfinished opponents independently of [raceScores](../../src/core/raceScores.ts). Check totals once per round and one maker turn per seat.

Local simulations can reproduce faults offline. Only the [unattended match runner](../../scripts/online-match.mjs) against the published revision can supply the project’s required online evidence. Record the revision, exercised phrases, seeds, six results and rotation. Its scripted cases do not establish coverage of every item. Leave an individual interaction’s online status unverified unless observed there.

## Keeping routine runs inexpensive and honest

**Local operation** — Reuse TypeScript, Vite, the game physics and headless Chromium. Keep the optional image encoder in a local process outside the shipped game. Stage browser binaries, dependencies, weights, tokenizer and any permitted datasets once, or transfer a verified bundle to a disconnected machine. Pin hashes and licenses. Use [offline model loading](https://huggingface.co/docs/transformers/installation#offline-mode), local paths and blocked external network access while allowing loopback. Verify a cold start with external access denied. If weights are missing, run the deterministic checks and mark semantic scoring unavailable.

**Token cost** — Target zero paid API tokens and zero generated text tokens per routine run. Text prompts still pass through the encoder once per vocabulary or prompt change. Cache their vectors. Render identical states once, batch changed crops and reuse image vectors when only competing labels change. Generate explanations from templates and evidence fields. No chat model or human review is required. As a planning example, comparing 8,165 unique images with 8,165 text entries would produce 66,667,225 similarities. Process blocks and keep the top rivals instead of writing the entire matrix. This example assumes one image per entry for arithmetic only.

**Invalidate by dependency.** Extend the parent-aware approach in [word evidence](../../scripts/word-evidence.ts). Separate keys for parser and data, renderer and environment, simulation and seed, model and preprocessing, and expectation sources. A changed parent invalidates descendants. A new trigger invalidates potential recipients, including unchanged items. A new rival label requires rescoring old vectors. A shared engine change with unknown reach invalidates the whole affected stage. Compare incremental and clean reports on the same revision.

**Evaluate the tester itself.** Use isolated copies with known defects, following [mutation testing](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/). Include label swaps, missing overlays, wrong senses, deleted traits, reversed effects, lost exclusions, duplicate credit and runaway pairs. Include benign edits and intentional exceptions as controls. Keep mutants out of the game. Separate invalid fixtures, equivalent changes, timeouts and surviving faults.

Split by art and behavior family before tuning, keeping siblings and variants together. Choose thresholds using [precision and recall](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_curve.html) on development cases. Freeze them before evaluating untouched families. Publish raw counts, precision, recall, abstention rate, per-family misses and false alarms per 100 clean controls. An unknown on a known defect still counts as a missed detection for end-to-end recall. Synthetic swaps measure sensitivity to swaps. They cannot establish human recognition or the completeness of real-world logic.

**Choose the fastest reliable configuration.** Compare a clean run, unchanged rerun, one art edit, one behavior edit and a shared rule edit on the same machine. Report median and slowest time over five repetitions, peak memory, disk use, cache hits and model calls. Compare CPU batches before adding acceleration. Try [ONNX quantization](https://onnxruntime.ai/docs/performance/model-optimizations/quantization.html) only if inference dominates. Keep it only if faster on that machine with no lost critical detections and no material regression in held-out precision or recall. Prefer the simpler configuration on ties.

I would defer reinforcement-learning exploration such as [Inspector](https://arxiv.org/abs/2207.08379). It addresses exploration through pixels, while this game already exposes deterministic state and direct controls. It also cannot supply the missing design intent. I would likewise defer a generative judge per item, exhaustive arbitrary sequences and a single blended quality grade.

**First pilot** — Pilot the shirt, building, rubberized host, collectible fan, colored apples and magnet cases above. They cover a visual change with little silhouette change, material expectations, appearance versus mechanics, deliberate exclusions, scoring identity and a boundary condition. Expand the inventory across every implemented item. Keep a local sortable report with one row per sense, role and context. Each row should link the phrase, crops, nearest competing words, expected and observed outcomes, missing-rule evidence, replay and build revision. Keep new diagnostics outside the pre-Alpha release path under the [current production plan](../production2/production.md).

## Scope and evidence

Source inspection used working branch `2cf785a` and [remote main at c70c6ef](https://github.com/mcbradd/GTFM_Party/tree/c70c6ef00367ebe06c5ea441d7b09c5f85c88114). I checked the subsequent [main revision b6ce90d](https://github.com/mcbradd/GTFM_Party/tree/b6ce90dbac9fda2f7c4181184d9953238be829de) for changes and added its spray example. The other implementation examples refer to c70c6ef. Relative links open the corresponding working files, which can differ. This report proposes a tool. It makes no claim that the proposed probes ran, that an example is a live defect or that a particular model has met the accuracy target.
