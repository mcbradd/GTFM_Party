import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type Point = [x: number, y: number];
type Deck = {
  ref: [contest: number, slot: number, generation: number, binding: number];
  tick: number;
  matrix: [number, number, number, number, number, number];
};
type Anchor = [part: string, xMm: number, yMm: number];
type Pose = [
  part: string,
  at: number,
  generation: number,
  binding: number,
  xMm: number,
  yMm: number,
];
type Strike = {
  id: number;
  emitter: number;
  receiver: number;
  incident: number;
  pitch: string;
  signal: string;
  onset: number;
  end: number;
  contributors: number[];
  owner: number;
  actor: number;
};
type Vector = {
  packet: "C4.v1";
  owner: "Animator";
  input: {
    deck: Deck;
    anchors: Anchor[];
    projection: object;
    contact: object;
    joint: object;
    strikes: Strike[];
    shells: object[];
    command: object;
  };
  expected: {
    posed: Pose[];
    lifecycle: object;
    correction: object;
    decisions: object;
    sound: number[];
    marks: number[];
    orderedSteps: number[];
  };
  refusals: { case: string; reason: string }[];
};

const deck: Deck = { ref: [3, 7, 4, 9], tick: 120, matrix: [0, -1, 1, 0, 4000, 2000] };

// Row-major rotation followed by translation, in integer millimetres.
function endpoint(root: Deck, [x, y]: Point): Point {
  const [a, b, c, d, tx, ty] = root.matrix;
  return [a * x + b * y + tx, c * x + d * y + ty];
}

function checkAnchor(root: Deck, [part, x, y]: Anchor, actual: Pose) {
  const [, , generation, binding] = root.ref;
  assert.deepEqual(actual, [part, root.tick, generation, binding, ...endpoint(root, [x, y])], part);
}

test("C4 control - wrist and tool meet on the sampled root", () => {
  const wrist: Pose = ["wrist", 120, 4, 9, 3700, 2400];
  checkAnchor(deck, ["wrist", 400, 300], wrist);
  checkAnchor(deck, ["tool", 400, 300], ["tool", 120, 4, 9, 3700, 2400]);
  const stale: Pose = ["wrist", 114, 4, 9, 3500, 2400];
  assert.equal(((120 - stale[1]) * 1000) / 60, 100);
  assert.equal(((wrist[4] - stale[4]) * 28) / 1000, 5.6);
  assert.throws(() => checkAnchor(deck, ["wrist", 400, 300], stale), /wrist/);
});

function example(): Vector {
  const vector: Vector = JSON.parse(
    readFileSync(new URL("./proposal.json", import.meta.url), "utf8"),
  );
  assert.deepEqual(Object.keys(vector), ["packet", "owner", "input", "expected", "refusals"]);
  assert.deepEqual(Object.keys(vector.input).sort(), [
    "anchors",
    "command",
    "contact",
    "deck",
    "joint",
    "projection",
    "shells",
    "strikes",
  ]);
  assert.deepEqual(Object.keys(vector.expected).sort(), [
    "correction",
    "decisions",
    "lifecycle",
    "marks",
    "orderedSteps",
    "posed",
    "sound",
  ]);
  return vector;
}

test("C4 - one root, contact across skipped paints, cancellation and reacquisition", () => {
  const { packet, owner, input: i, expected: e, refusals } = example();
  assert.deepEqual([packet, owner], ["C4.v1", "Animator"]);
  assert.deepEqual(i.deck, deck);
  assert.deepEqual(i.projection, {
    hz: 60,
    paintHz: 30,
    displayMs: 2000,
    pxPerM: 28,
    velocityMmPerS: 2000,
  });
  assert.deepEqual(i.anchors, [
    ["rider", 200, 0],
    ["boot", 200, 0],
    ["shadow", 200, 0],
    ["remote", -300, 0],
    ["wrist", 400, 300],
    ["grip", 400, 300],
    ["tool", 400, 300],
    ["load", 400, 500],
    ["target", 400, 300],
  ]);
  assert.equal(e.posed.length, i.anchors.length);
  for (const [index, anchor] of i.anchors.entries()) {
    const pose = e.posed[index];
    checkAnchor(i.deck, anchor, pose);
    for (const field of [1, 2, 3, 4, 5] as const) {
      const changed: Pose = [...pose];
      changed[field] += field === 1 ? -6 : 1;
      assert.throws(() => checkAnchor(i.deck, anchor, changed), assert.AssertionError);
    }
  }
  assert.deepEqual(i.contact, {
    paints: [116, 118, 120, 122],
    socket: 2,
    events: [
      [117, 1, "acquire"],
      [117, 2, "release"],
      [119, 1, "acquire"],
      [121, 1, "detach"],
    ],
    invalidate: ["transfer", "cancel", "thaw", "replacement", "rewind", "resync"],
  });
  assert.deepEqual(e.lifecycle, {
    phases: [
      [116, "anticipate", false],
      [118, "empty", false],
      [120, "gripped", true],
      [122, "empty", false],
    ],
    strip: [
      [117, 1],
      [117, 2],
    ],
    extraImpacts: 0,
    canceledReach: "retract-empty",
    retiredTargets: [118, 122],
    oldAnchorAfterInvalidation: false,
  });
  assert.deepEqual(i.command, {
    match: 1,
    epoch: 4,
    contest: 3,
    phase: "Run",
    phaseRevision: 6,
    composition: 8,
    tick: 123,
    binding: 9,
    timing: 7,
    input: 11,
    sequence: 18,
    handle: { socket: 2, target: [3, 7, 4], verb: "take" },
    live: [3, 7, 5],
    receipts: [51, 51],
  });
  assert.deepEqual(e.correction, {
    final: [51, 123, "refused", "target-changed"],
    delta: 0,
    grip: null,
    action: "aim-again",
    missingEdge: { connector: null, credit: null },
    newCues: 0,
    points: 0,
  });
  assert.deepEqual(refusals, [
    { case: "wrist-tick-114", reason: "different-support-sample" },
    { case: "grip-after-release", reason: "retired-anchor" },
    { case: "slot-7-generation-5", reason: "target-changed" },
    { case: "missing-transfer", reason: "unproved-credit" },
    { case: "receipt-51-again", reason: "already-final" },
    { case: "second-score-muted", reason: "required-pulse" },
    { case: "two-exclusive-grips", reason: "no-joint-route" },
    { case: "closure-gap", reason: "unproved-force" },
  ]);
});

test("C4 - mandatory attacks survive chatter filtering, attribution and tied ticks", () => {
  const { input: i, expected: e } = example();
  // IDs are ordinals within the same Run revision. Contact evidence survives mute.
  const onsets = [120, 120, 120, 120, 120, 120, 121, 122, 125, 126, 127];
  assert.equal(i.strikes.length, onsets.length);
  for (const [index, s] of i.strikes.entries()) {
    const source = index < 6 ? index + 1 : 1;
    assert.deepEqual(s, {
      id: index + 1,
      emitter: source,
      receiver: 12,
      incident: 8,
      pitch: "low",
      signal: index === 6 || index === 7 ? "rattle" : "score",
      onset: onsets[index],
      end: onsets[index] + 1,
      contributors: [source, 19],
      owner: 3,
      actor: 4,
    });
  }
  assert.deepEqual(
    e.sound,
    i.strikes.filter((s) => s.signal === "score" || s.onset === 121).map((s) => s.id),
  );
  assert.deepEqual(
    e.marks,
    i.strikes.map((s) => s.id),
  );
  assert.deepEqual(i.shells, [
    { ticks: [120, 120, 122], pitches: ["low", "middle", "high"], bracket: true },
    { ticks: [120, 121, 122], pitches: ["low", "middle", "high"], bracket: false },
    { ticks: [120, 120], pitches: ["low", "low"], bracket: false },
  ]);
  assert.deepEqual(e.orderedSteps, [0, 3, 1]);
});

test("C4 - one unobscured joint maneuver and distinct unsafe continuations", () => {
  const { input: i, expected: e } = example();
  assert.deepEqual(i.joint, {
    incident: 8,
    pulses: [21, 22],
    seat: 2,
    controller: 9,
    input: 11,
    warning: 5,
    coverage: 6,
    support: i.deck.ref,
    W: 60,
    D: 120,
    L: 24,
    F: 144,
    visible: [64, 121],
    controls: [
      [120, 18, "jump"],
      [121, 19, "reverse"],
    ],
    closure: [
      [120, 18, 130],
      [121, 19, 131],
    ],
    cutoff: [132, 133],
    forceCoverage: 6,
  });
  assert.deepEqual(e.decisions, {
    common: "cleared",
    exclusive: { admit: false, debit: 0 },
    laterConflict: { keepCreation: true, cancel: 22, impact: false, refund: 0 },
    missingReversal: { freezeBefore: 121, retain: 18, force: false, slot: "prove-vacancy" },
    carryTicks: 15,
    handback: "sync-then-resume",
  });
});
