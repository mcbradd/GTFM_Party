import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const packet = new URL("proposal.json", import.meta.url);
const consumers = ["rules", "Workshop", "Index", "presentation"] as const;
type View = Record<(typeof consumers)[number], string[]>;
type Probe = {
  omit: number;
  spoon: "iron" | "wood";
  full: boolean;
  decoy: boolean;
};
const normal: Probe = { omit: 0, spoon: "iron", full: false, decoy: true };
const probes: Probe[] = [
  normal,
  ...[1, 2, 3, 4].map((omit) => ({ ...normal, omit })),
  { ...normal, spoon: "wood" },
  { ...normal, full: true },
  { ...normal, decoy: false },
];

// Each station starts from its own matched pose. A blocked grate must not
// hide evidence of a working wing, field or gaze at the other stations.
function observations(ids: number[], probe: Probe) {
  const active = (id: number) => ids.includes(id) && probe.omit !== id;
  return [
    active(1) ? "through grate" : "blocked by grate",
    active(2) ? "faces crumb" : "ignores crumb",
    active(3) ? (probe.full ? "strains below ledge" : "clears ledge") : "grounded",
    active(4) && probe.spoon === "iron" ? "kettle pulls spoon" : "spoon stays",
  ];
}

function compare(views: View[], ids: number[]) {
  assert.equal(views.length, probes.length);
  for (const [i, probe] of probes.entries()) {
    assert.deepEqual(Object.keys(views[i]).sort(), [...consumers].sort());
    for (const consumer of consumers) {
      assert.deepEqual(views[i][consumer], observations(ids, probe), `${consumer} probe ${i}`);
    }
  }
}

function orders(ids: number[]): number[][] {
  if (!ids.length) return [[]];
  return ids.flatMap((id) => orders(ids.filter((n) => n !== id)).map((tail) => [id, ...tail]));
}

const ids = [1, 2, 3, 4];
function positive() {
  return probes.map((probe) => {
    const facts = observations(ids, probe);
    return { rules: facts, Workshop: [...facts], Index: facts, presentation: facts };
  });
}

function ghost() {
  const views = positive();
  views[4].Workshop[3] = "kettle pulls spoon";
  return views;
}

test("C2 director | all orders and subtractions agree, preview-only power fails", () => {
  const permutations = orders(ids);
  assert.equal(permutations.length, 24);
  for (const order of permutations) compare(positive(), order);
  assert.throws(() => compare(ghost(), ids), /Workshop probe 4/);
  for (const consumer of consumers) {
    for (const [index] of probes.entries()) {
      const views = structuredClone(positive());
      views[index][consumer] = ["unchanged"];
      assert.throws(() => compare(views, ids), /probe/);
    }
  }
});

test("C2 director | portable stack, part anchors and required cues", () => {
  // Exercise a semantic failure on .1 even without a producer file.
  if (!existsSync(packet)) return compare(ghost(), ids);
  const raw = readFileSync(packet, "utf8");
  assert.ok(raw.endsWith("\n") && !raw.includes("\r"));
  const { packet: version, owner, input, expected, refusals } = JSON.parse(raw);
  assert.equal(version, "C2.v1");
  assert.equal(owner, "Director");
  assert.deepEqual(input.recipe, {
    version: 1,
    sense: 1,
    noun: "tea kettle",
    operations: ids.map((id) => [id, 1]),
    parts: ["handle opening", "pour spout", "wing hinge below lid", "pole"],
    retains: ["heat", "pour"],
    costStamps: 1,
  });
  assert.deepEqual(input.traits, [
    { id: 1, name: "tiny", still: "clearance at grate" },
    { id: 2, name: "hungry", still: "spout toward crumb", effect: "F20" },
    { id: 3, name: "winged", still: "belly above ledge or strain below" },
    { id: 4, name: "magnetic", still: "pole and iron edge", effect: "F15" },
  ]);
  assert.deepEqual(input.probes, probes);
  assert.deepEqual(input.rangesMm, { kettle: 260, spoon: 240, decoy: 90, decoyToSpoon: 100 });
  for (const order of orders(ids)) compare(expected.views, order);

  // Each onset is a separate required pulse, even within 100 ms.
  assert.deepEqual(input.profile, {
    id: 1,
    effect: "F17",
    marks: ["low notch", "middle notch", "high notch"],
    caption: "pulse number, pitch and received strength",
    channel: "goal",
    tickHz: 60,
    drop: "incidental same pair and channel only",
  });

  assert.deepEqual(input.strikeKey, {
    tickOrigin: 120,
    durationTicks: 4,
    absent: null,
    ordinals: "one-based signal and contributor in each incident",
    incident: "one-based row",
    receiver: 7,
    emitter: "1 or ordinal for six simultaneous",
    pitches: ["low", "middle", "high"],
    repeatPitchCycle: true,
  });
  assert.deepEqual(input.signals, [
    [0, 5],
    [0, 6],
    [0, 7],
    [0, 0, 0, 0, 0, 0],
    [0, null],
  ]);
  const required = [[1, 2], [1, 2], [1, 2], ids.concat(5, 6), [1]];
  assert.deepEqual(expected.audible, required);

  assert.deepEqual(expected.still, required);
  assert.deepEqual(input.attribution, [
    { owner: 3, operator: 4, causes: [2, 3] },
    { owner: 4, operator: 3, causes: [2, 3] },
    { owner: 3, operator: null, causes: [] },
  ]);
  assert.deepEqual(expected.seals, [3, 4, 3]);
  assert.deepEqual(expected.actors, [4, 3, null]);
  assert.deepEqual(expected.preservedCauses, [[2, 3], [2, 3], []]);
  assert.deepEqual(expected.mutedMarks, required);
  assert.deepEqual(refusals, [
    { case: "Workshop pulls without trait 4", reason: "preview-only capability" },
    { case: "wood moves", reason: "no ferrous receiver" },
    { case: "nearer decoy credited", reason: "outside field" },
    { case: "loaded flight", reason: "over lift limit" },
    { case: "five ticks debounced", reason: "required onset lost" },
    { case: "missed bounce rings", reason: "no strike" },
  ]);
});
