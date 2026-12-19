import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const recipe = {
  version: 1,
  sense: 4097,
  form: 70001,
  noun: "tea kettle",
  operations: [
    { id: 1, value: 500, label: "tiny", part: 11, cue: "grate clearance" },
    { id: 161, value: 1, label: "hungry", part: 12, cue: "spout faces crumb" },
    { id: 103, value: 1, label: "winged", part: 14, cue: "wing effort" },
    { id: 81, value: 1, label: "magnetic", part: 15, cue: "iron leaves balance" },
  ],
  hullMm: [500, 400],
  massG: 800,
  material: "steel",
  sockets: [
    { part: 11, role: "belly", xyMm: [250, 400] },
    { part: 12, role: "spout", xyMm: [500, 100] },
    { part: 13, role: "open handle", xyMm: [50, 200] },
    { part: 14, role: "wing hinge", xyMm: [200, 160] },
    { part: 15, role: "pole", xyMm: [350, 300] },
    { part: 16, role: "lid", xyMm: [250, 40] },
  ],
  channels: ["thermal", "liquid", "food", "lift", "magnetic"],
  needs: ["crumb"],
  actuators: ["turn spout", "beat wings", "attract iron"],
  exclusions: ["wooden target"],
  rigLayers: [14, 11, 13, 16, 12, 15],
  actions: ["heat", "pour"],
  palette: ["simmer", "stream", "flutter", "clink"],
  previewStamps: 0,
};

const probes = [
  { name: "full", remove: 0 },
  { name: "no-size", remove: 1 },
  { name: "no-hunger", remove: 161 },
  { name: "no-wings", remove: 103 },
  { name: "no-pull", remove: 81 },
  { name: "wood", remove: 0, spoon: "wood" },
  { name: "overload", remove: 0, waterG: 200 },
  { name: "no-decoy", remove: 0, decoy: false },
];

const bench = {
  grateMm: 300,
  tinyMassG: 100,
  liftCapacityG: 150,
  normalLiftCapacityG: 900,
  waterG: 0,
  spoon: "iron",
  poleReachMm: 400,
  poleDistanceMm: 300,
  decoyReachMm: 100,
  decoyDistanceMm: 110,
};

function score(id: number, onset: number, pitch: "low" | "high") {
  return {
    id,
    incident: 20,
    emitter: 17,
    receiver: 18,
    signal: "score",
    pitch,
    contributors: [id],
    owner: 3,
    operator: 6,
    onset,
    end: onset + 8,
  };
}

const input = {
  recipe,
  bench,
  probes,
  signalParts: [
    { id: 17, role: "clapper" },
    { id: 18, role: "receiver" },
    { id: 19, role: "nearer magnet" },
  ],
  signals: [
    score(21, 60, "low"),
    { ...score(22, 61, "low"), signal: "material chatter" },
    score(23, 65, "high"),
  ],
};

// Measurements are independent. A failed passage cannot establish a failed transfer.
function observation(
  name: string,
  widthMm: number,
  crumb: "pursue" | "ignore" | "turn",
  wings: "lift" | "grounded" | "strain",
  pullPart: number,
) {
  return {
    name,
    widthMm,
    clears: widthMm < bench.grateMm,
    crumb,
    wings,
    pullPart,
    pourPart: 12,
    pourMm: widthMm === 250 ? [250, 50] : [500, 100],
  };
}

const readings = [
  observation("full", 250, "pursue", "lift", 15),
  observation("no-size", 500, "pursue", "lift", 15),
  observation("no-hunger", 250, "ignore", "lift", 15),
  observation("no-wings", 250, "turn", "grounded", 15),
  observation("no-pull", 250, "pursue", "lift", 0),
  observation("wood", 250, "pursue", "lift", 0),
  observation("overload", 250, "turn", "strain", 15),
  observation("no-decoy", 250, "pursue", "lift", 15),
];

const expected = {
  readings,
  consumers: {
    rules: readings.map((row) => row.name),
    Workshop: readings.map((row) => row.name),
    Index: readings.map((row) => row.name),
    presentation: readings.map((row) => row.name),
  },
  attacks: [
    { id: 21, onset: 60, mark: "1 low", caption: "Low strike" },
    { id: 23, onset: 65, mark: "2 high", caption: "High strike" },
  ],
  discarded: [22],
};

type Vector = {
  packet: "C2.v1";
  owner: "ArtTools";
  input: typeof input;
  expected: typeof expected;
  refusals: { case: string; reason: string }[];
};

type Fault = [string, string, (v: Vector) => void];

const faults: Fault[] = [
  [
    "stale-socket",
    "geometry",
    (v) => {
      v.input.recipe.sockets[1].xyMm[0]--;
    },
  ],
  [
    "fifth-effect",
    "recipe",
    (v) => {
      v.input.recipe.operations.push(recipe.operations[0]);
    },
  ],
  [
    "preview-only",
    "consumers",
    (v) => {
      v.expected.consumers.Workshop[4] = "full";
    },
  ],
  [
    "handle-pour",
    "working-part",
    (v) => {
      v.expected.readings[0].pourPart = 13;
    },
  ],
  [
    "decoy-credit",
    "working-part",
    (v) => {
      v.expected.readings[4].pullPart = 19;
    },
  ],
  [
    "wood-pull",
    "working-part",
    (v) => {
      v.expected.readings[5].pullPart = 15;
    },
  ],
  [
    "overloaded-flight",
    "working-part",
    (v) => {
      v.expected.readings[6].wings = "lift";
    },
  ],
  [
    "reversed-credit",
    "signal",
    (v) => {
      v.input.signals[2].operator = 3;
    },
  ],
  [
    "missing-cause",
    "signal",
    (v) => {
      v.input.signals[2].contributors = [];
    },
  ],
  [
    "lost-score",
    "lasting-fact",
    (v) => {
      v.expected.attacks.pop();
    },
  ],
];

const control: Vector = {
  packet: "C2.v1",
  owner: "ArtTools",
  input,
  expected,
  refusals: faults.map(([name, reason]) => ({ case: name, reason })),
};

function check(v: Vector) {
  assert.equal(v.packet, control.packet);
  assert.equal(v.owner, control.owner);
  assert.deepEqual(v.input.recipe.sockets, control.input.recipe.sockets, "geometry");
  assert.deepEqual(v.input.recipe, control.input.recipe, "recipe");
  assert.deepEqual(v.input.signals, input.signals, "signal");
  assert.deepEqual(v.input, input);
  assert.deepEqual(v.expected.consumers, expected.consumers, "consumers");
  assert.deepEqual(v.expected.readings, readings, "working-part");
  assert.deepEqual(v.expected.attacks, expected.attacks, "lasting-fact");
  assert.deepEqual(v, control);

  const { bench, recipe, probes } = v.input;
  const spout = recipe.sockets.find((socket) => socket.role === "spout");
  assert.ok(spout);
  for (const [index, probe] of probes.entries()) {
    const row = v.expected.readings[index];
    const enabled = recipe.operations.filter((op) => op.id !== probe.remove);
    const scale = (enabled.find((op) => op.label === "tiny")?.value ?? 1000) / 1000;
    assert.equal(row.name, probe.name);
    assert.equal(row.widthMm, recipe.hullMm[0] * scale);
    assert.equal(row.clears, row.widthMm < bench.grateMm);
    assert.equal(row.pourPart, spout.part);
    assert.deepEqual(
      row.pourMm,
      spout.xyMm.map((mm) => mm * scale),
    );
    const mass = recipe.massG * scale ** 3 + (probe.waterG ?? bench.waterG);
    const capacity = scale === 1 ? bench.normalLiftCapacityG : bench.liftCapacityG;
    const winged = enabled.some((op) => op.label === "winged");
    assert.equal(row.wings, !winged ? "grounded" : mass > capacity ? "strain" : "lift");
    const pole = enabled.find((op) => op.label === "magnetic");
    const iron = (probe.spoon ?? bench.spoon) === "iron";
    assert.ok(bench.decoyDistanceMm > bench.decoyReachMm);
    assert.equal(
      row.pullPart,
      iron && pole && bench.poleDistanceMm <= bench.poleReachMm ? pole.part : 0,
    );
  }
}

test("C2 ArtTools clean four-effect control and each subtraction", () => {
  const trial = structuredClone(control);
  if (process.env.ARTTOOLS_RED === "1") trial.expected.readings[0].pourPart = 13;
  check(trial);
});

for (const [name, reason, change] of faults) {
  test(`C2 ArtTools refuses ${name}`, () => {
    const trial = structuredClone(control);
    change(trial);
    assert.throws(() => check(trial), {
      code: "ERR_ASSERTION",
      message: new RegExp(`^${reason}(?:\\n|$)`),
    });
  });
}

test("C2 ArtTools portable proposal", () => {
  const raw = readFileSync(new URL("proposal.json", import.meta.url), "utf8");
  assert.ok(!raw.includes("\r") && raw.endsWith("\n"));
  check(JSON.parse(raw));
});
