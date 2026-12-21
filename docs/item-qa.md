# Offline item QA for GTFM_Party

This diagnostic checks whether six racers can identify and use the maker's creations and receive separate credit. It runs outside the game and release workflow. It uses no API keys or generated text. The report is local, including failures.

## Run

From a Git checkout with the repository's Node version and Python, provision once while connected. The tested Python environment uses Python 3.14, NumPy 2.4.6, Pillow 13.0.0, onnxruntime 1.27.0 and tokenizers 0.22.2.

```sh
npm ci
npx playwright install chromium
python -m pip install numpy==2.4.6 Pillow==13.0.0 onnxruntime==1.27.0 tokenizers==0.22.2
npm run qa:setup
```

Then, even with external networking off, run

```sh
npm run qa:items
```

Open [report/item-qa/index.html](../report/item-qa/index.html) locally. The page reads a neighboring data file and PNGs. Keep the folder together. No server or user interaction is needed to generate the report. Open Findings for expected and observed values, fixture inputs and source leads. Search by phrase, use the role selector to narrow cases, and open the seat views to inspect a six-racer example. A completed run exits successfully even if it found defects. An interrupted or incomplete run exits with an error. Check the displayed revision and timestamp before using prior output.

* Use `npm run qa:items -- --fresh` for a new simulation and render pass. Stored embeddings remain reusable. An unchanged run reuses the catalog and simulation, verifies the PNGs, then repeats ranking, logic checks, controls and combinations. Source or suite changes invalidate the sweep conservatively. The previous successful run supplies the visual comparison. Retain a copy of the report to preserve an older baseline.
* Model provisioning downloads only the [pinned CLIP conversion](https://huggingface.co/Xenova/clip-vit-base-patch32/tree/6b7c523703ae26e39be4b03774966f8571c7f523) and verifies SHA-256 values. No weights ship with the game. The model folder can be copied from a provisioned machine. A missing or corrupt file stops the full run rather than silently dropping recognition. Local Vite uses loopback. Browser requests outside that origin are blocked.
* Keep one writer per checkout. JSON artifacts, model files and caches live under the ignored `report/item-qa` directory. A clean checkout needs setup. The standalone JSON files work without the viewer.

## Reading a case

1. **Catalog** records both frequency lists, registered nouns, modifier and host pairs, spelling keys and alternative readings. A library fixture uses the general definition when the maker route is unavailable. A modifier can have an untested compatible host. Registry absence or an alias disagreement alone does not prove broken gameplay.
2. **Visual comparison** uses Chromium with the game's painter. Shown includes text. Idle and later suppress Latin captions and use normalized size, with a forced response frame for community art. A fresh redraw checks return to idle. Visible area, bounding edges, opacity, color, a 16 by 16 occupancy mask and nearest masks help localize differences. Crop contact is not proof of in-game clipping. The contrast number is an approximate luminance difference from gray 150. Seven representative scenes use the full race painter with six horizontal camera centers. They are fixtures, not recordings from six connected clients.
3. **Recognition** compares local int8 CLIP image vectors with the entire label bank. Higher cosine and lower rank are better. A negative margin names an alternative preferred by the model. Equivalent spellings share credit keys. The same-host comparison helps isolate modifiers. Controlled label swaps among different images in the same family calibrate a provisional alert threshold on development families. See held-out recall before trusting this screen. The score is not a human recognition probability. Reused art, abstract emblems and intentional aliases are particularly ambiguous.
4. **Behavior** uses terrain seed 0 with a shared placement at (500, 190), saved course reload where supported, P1's eligible private placement, two alternating pickup waves where applicable, then all six at the upper face for twelve idle ticks. Final vectors are x, y, horizontal and vertical velocity. The body and fixture are disposed after reset. Use the stored course fragment at the matching revision to inspect the layout. The fixture injects positions for isolation. It does not prove the route is reachable using ordinary input.
5. **Missing effects** compares independent rules and exclusions with runtime queries and resolved fields. Peer support uses a minimum of six credit keys in an art or concept, material and mobility group. At least 90% of the other keys must exhibit the trait. Treat these differences as hypotheses. Field names and source line matches are navigation aids. A truthy trait does not establish that it fired. Unclassified fields and unexercised behaviors remain unknown.
6. **Combined actions** exercise trigger, state, boundary distance and order, ordered community pairs including self-pairs, repeat and removal sequences, simultaneous grabs, private and shared spray, key exclusions, recoloring and all six maker positions over two finish ticks plus misses. Failure reduction removes commands while preserving a failing sequence. Direct signal probes use controlled traits. The scoring grid tests the scorer, not physical finish detection. Only the [published online match](production2/verification.md) can establish agreement over real connections.

## Evidence files

| File | Contents |
| --- | --- |
| summary.json | Revision, timings up to report writing, controls, model configuration and counts |
| report.json and issues.json | Full cases and isolated findings with reproduction data |
| catalog.json | Role, host, spelling forms, masks, frame hashes and seat crops |
| sim.json and combinations.json | Tick evidence by case ID and combined-action inputs, expectations and observations |
| logic.json and sources.json | Contract results, family coverage, unknowns and source references |
| vision.json | Per-view ranks, margins, swaps and embedding cache counts |

The report is diagnostic. It cannot prove all possible sequences, infer every intended exception or certify that a sprite makes sense to a person. No release depends on a person resolving a candidate.

## Resolve a report

Run these commands in the same checkout as the sweep. Use a separate checkout for concurrent work. Each checkout keeps its own cumulative ledger.

```sh
npm run qa:tickets -- --report report/item-qa/report.json
npm run qa:resolve
npm run qa:repair
npm run qa:test-resolution
```

- `qa:tickets` imports a report without running the suite. Each observed issue gets a stable ticket, the original observation, its current case and a bug or task assignment. Reimporting updates tickets. Regressions reopen them.
- `qa:resolve` retests and applies evidence-based rules offline. It exits unsuccessfully with the queue intact when a repair needs a source editor. Supply `-- --worker path/to/trusted.mjs` to run a local Node worker with the absolute queue filename and pass number. The worker edits the checkout and exits zero to request a retest.
- `qa:repair` uses the same loop with the signed-in Codex CLI as source editor. It needs service access and can incur usage charges. Run it on trusted code. The agent receives workspace write access. On Windows use the npm installation in the default user prefix. The command does not publish changes.
- All three accept `-- --report path/to/report.json`. To preserve a snapshot outside the usual output, copy it before retesting. The loop counts intake toward `--limit` (default 8). It first retests to avoid stale work, then resolves open findings and reruns the entire suite with fresh captures. Unchanged open work stops the loop with an error. Confirmation requires two consecutive matching, complete fresh runs with zero open tickets. Failed scans and exhausted attempts cannot confirm a run.

Open `report/resolution/index.html` to search tickets. The same directory contains `queue.json` with open work grouped by symptom, `tickets.json` with history and evidence, `runs.jsonl` with pass counts and `result.json` with the confirmation flag. Check the command exit code as well as the flag. Keep the raw report beside it.

The raw image model never sees the focus label. Many nouns intentionally share a base sprite. Hover, tap or approach an item to read its name, interaction and owner locally while six players continue racing. Shared images require distinct rendered labels across credit keys. Recognition alerts also require an agent-reviewed image fingerprint and a description in `scripts/item-resolution/reviewed-art.json`. A changed fingerprint requires fresh review. Peer exceptions require positive evidence of another mechanic. These decisions document how the game identifies items. They cannot establish how often people recognize a sprite unaided.

For a focused recognition repair, use the [recognition tool](recognition.md#using-the-tool). It retains raw findings and requires independent race-scale review before reporting a verified candidate.
