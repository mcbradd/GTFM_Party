import { test } from "node:test";

// Start the test harness before loading the fixtures.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Preserve the original order of path and temporary-directory helpers.

import { tmpdir } from "node:os";
import { edit, evaluate } from "./judge.mjs";

// Load the judge before the direct evidence checks.

import { compare, decision, designTable, group, scope, snapshot } from "./check.mjs";
import { contacts } from "./evidence.mjs";

const path = "src/games/edition/recognitionArt.ts";
const source = readFileSync(path, "utf8");
const design = designTable(source);
const frame = (key) => ({ key, edge: 0, labels: [] });
function trial() {
  const rows = ["pickle", "dill pickle", "beam", "pole"].map((input, id) => ({
    id,
    input,
    word: input,
    noun: input,
    useKey: input,
    views: {
      idle: frame(id === 3 ? "other" : "shared"),
      later: frame("motion"),
      shown: frame("shown"),
    },
    recognition: {
      idle: { swap: { label: "pole", margin: id ? 0.08 : -0.06 } },
    },
  }));
  const base = {
    threshold: -0.025,
    rows,
    contract: "same",
    issues: "ok",
    warnings: [{ index: 0 }],
  };
  const allowed = group(rows, rows[0], design.table);
  const next = structuredClone(base);
  next.warnings = [];
  for (const i of allowed) {
    next.rows[i].views.idle = frame("better");
    next.rows[i].recognition.idle.swap.margin = 0.12;
  }
  return { base, next, run: () => compare(base, next, 0, allowed) };
}
test("Explicit design aliases stay together and identical outsiders are excluded", () => {
  assert.deepEqual(trial().run().changed, [0, 1]);
  const { next, run } = trial();
  next.rows[2].views.idle = frame("better");
  assert.throws(run, /Unrelated rendering/);
});
test("Only existing art sources with preserved lookup are allowed", () => {
  scope([path], design, design);
  assert.throws(
    () => scope([path], design, designTable(source.replace("dill pickle", "carrot"))),
    /Alias/,
  );
  for (const f of [
    "scripts/item-qa/vision.py",
    "src/games/edition/river.ts",
    "src/games/edition/illustrations/../words.ts",
    "objects/a.json",
  ])
    assert.throws(() => scope([f], design, design));
});
for (const [title, mutate] of Object.entries({
  "frozen threshold": (b, n, t) => {
    n.threshold = -0.05;
    t.recognition.idle.swap.margin = -0.04;
  },
  "current threshold": (b, n, t) => {
    n.threshold = -0.01;
    t.recognition.idle.swap.margin = -0.02;
  },
  "missing swap": (b, n, t) => delete t.recognition.idle.swap,
  "changed rival": (b, n, t) => (t.recognition.idle.swap.label = "house"),
  "unchanged target": (b, n, t) => (t.views.idle = frame("shared")),
  collision: (b, n, t) => (t.views.idle = frame("other")),
  "frozen frames": (b, n, t) => (t.views.later = t.views.idle),
  "cropped alias": (b, n) => (n.rows[1].views.shown.edge = 1),
  "changed label": (b, n, t) => (t.views.idle.labels = ["pickle"]),
  "gameplay drift": (b, n) => (n.contract = "different"),
  "secondary alert": (b, n) => (n.rows[2].recognition.idle.swap.margin = -0.1),
  "lost review": (b, n) => {
    b.warnings.push({ index: 2, review: {} });
    n.warnings.push({ index: 2, review: null });
  },
})) {
  test("Reject " + title, () => {
    const { base, next, run } = trial();
    mutate(base, next, next.rows[0]);
    assert.throws(run);
  });
}
test("Document threshold-only churn on an unchanged peer", () => {
  const { base, next, run } = trial();
  for (const d of [base, next]) d.rows[2].recognition.idle.swap.margin = -0.02;
  next.threshold = -0.01;
  assert.deepEqual(run().recalibrated, ["beam"]);
});
test("Reject missing evidence and uncertain, contradictory or stale reviews", () => {
  assert.throws(() => snapshot({}, null, new Map()));
  const answer = {
    hash: "valid",
    certain: true,
    action: "stand",
    object: "platform",
    contact: "top",
    availability: "shared",
  };
  decision("blind", answer, "valid");
  assert.throws(() => decision("blind", answer, "stale"));
  assert.throws(() => decision("blind", { ...answer, certain: false }, "valid"));
  assert.throws(() =>
    decision(
      "compare",
      {
        ...answer,
        contrast: "light",
        shape: "long",
        motion: "still",
        ownership: "shared",
        rival: "pole",
        predictionCorrect: false,
        clearer: true,
        statesPreserved: true,
        noTricks: true,
      },
      "valid",
    ),
  );
});
test("Require physical support and independent pickup waves", () => {
  const check = (frames, pickup = false) => {
    const old = { pickup, frames },
      current = structuredClone(old);
    current.frames[0].hash = "new";
    return contacts(old, current, {
      role: "Object",
      logic: { attributes: { courseSurface: true } },
      simulation: { pickup: ["101010", "111111"] },
    });
  };
  const last = { standing: Array(6).fill(true), present: true };
  check([{}, last]);
  last.standing[2] = false;
  assert.throws(() => check([{}, last]));
  const waves = ["000000", "101010", "111111"].map((credited) => ({
    credited,
  }));
  check(waves, true);
  waves[2].credited = "111110";
  assert.throws(() => check(waves, true));
});

test("An independent reviewer sees neutral files before disclosure and must accept its original decision", () => {
  const dir = mkdtempSync(join(tmpdir(), "review-test-"));
  for (const name of ["before", "after"]) {
    mkdirSync(join(dir, name, "1"), { recursive: true });
    writeFileSync(join(dir, name, "label.png"), "image fixture");
    writeFileSync(join(dir, name, "1", "contact.png"), "test contact");
  }
  const worker = join(dir, "worker.mjs");
  writeFileSync(
    worker,
    `import fs from "node:fs";
 const req=JSON.parse(fs.readFileSync(process.argv[2]));
 const blind=req.phase==="blind";
 if(blind && JSON.stringify(req).includes("platform"))process.exit(1);
 const data=blind?{object:"bridge",contact:"upper surface",action:"stand",availability:"shared"}:
 {predictionCorrect:req.details.prediction.object==="bridge",clearer:true,statesPreserved:true,noTricks:true,shape:"truss",contrast:"dark braces",motion:"static",ownership:"shared",rival:"pole"};
 fs.writeFileSync(process.argv[3],JSON.stringify({hash:req.hash,certain:true,...data}))`,
  );
  const row = {
    id: 1,
    input: "platform",
    logic: { attributes: {} },
    views: { idle: frame("label"), later: frame("label") },
  };
  const s = { frames: [{ file: "contact.png" }] };
  assert.equal(evaluate(dir, worker, row, row, s, s, "shared", []).predictionCorrect, true);
  writeFileSync(worker, "process.exit(3)");
  assert.throws(() => edit(worker, "unneeded"));
  assert.throws(() => evaluate(dir, worker, row, row, s, s, "shared", []));
});

test("Action evidence follows the observed seat, activation and consumption", () => {
  const evidence = (role, last) => {
    const frames = [
      { off: false, spent: false, location: [0, 0] },
      { contact: true, ...last },
    ];
    const after = { frames },
      before = structuredClone(after);
    before.frames[0].hash = "old";
    return contacts(before, after, { role, logic: { attributes: {} } });
  };
  assert.match(
    evidence("Push", {
      mode: ["Drive", null, null, null, null, null],
      present: true,
    }),
    /Drive/,
  );
  assert.throws(() =>
    evidence("Ride", {
      mode: ["Ride", "Ride", null, null, null, null],
      present: true,
    }),
  );
  assert.match(evidence("Wind", { off: true }), /off/);
  assert.match(evidence("Pickup", { spent: true, used: [true] }), /spent/);
  assert.match(evidence("Push", { location: [8, 0] }), /contact/);
  assert.throws(() => evidence("Device", { off: false }));
  assert.throws(() => evidence("Spray", {}));
});
