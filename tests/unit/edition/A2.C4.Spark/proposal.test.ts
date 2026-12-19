import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const file = new URL("proposal.json", import.meta.url);
function readProposal() {
  const bytes = readFileSync(file, "utf8");
  assert.ok(bytes.endsWith("\n") && !bytes.includes("\r"));
  const data = JSON.parse(bytes);
  assert.equal(data.packet, "C4.v1");
  assert.equal(data.owner, "Spark");
  return data;
}

const support = {
  slot: 3,
  generation: 6,
  sample: 90,
  speedMmPerSecond: 2000,
  reach: 81,
  acquire: 84,
  release: 89,
  paint: [82, 90],
};
const warning = {
  incident: 8,
  seat: 2,
  controller: "guest",
  supportGeneration: 6,
  inputRevision: 3,
  coverage: 2,
  from: "right",
  response: "Jump left",
  clearFrom: 100,
  close: 160,
  force: 172,
};
const stop = { D: 160, K: 187, Hms: 0, Rms: 2000, firstFrozen: 160 };
const observed = {
  deck: 90,
  boot: 90,
  grip: 90,
  tool: 90,
  load: 90,
  at82: "pending",
  at90: "detached",
  strip: [84, 89],
};
function checkFrame(frame: typeof observed) {
  for (const part of ["deck", "boot", "grip", "tool", "load"] as const) {
    assert.equal(
      ((frame[part] - support.sample) * support.speedMmPerSecond) / 60,
      0,
      `${part} drift in mm`,
    );
  }
  assert.equal(frame.at90, "detached", "missed release");
  assert.deepEqual(frame, observed);
}
const disruptions = [
  "blocked admission",
  "overlapping unsafe pulse",
  "interrupted Return",
  "handback",
  "occupied D",
  "D+1 gap",
  "early tap held",
  "proved vacant",
  "unsealed K",
  "wrong restart",
];
const response = [
  "refuse before spend",
  "suppress second force",
  "clear F28 meter",
  "retire CPU prompt after sync",
  "keep jump",
  "require independent proof",
  "release and press on Now",
  "one fresh movement",
  "interrupt without spend",
  "stay stopped",
];
function checkStop(resumed: number | null, sealed: boolean) {
  assert.equal(
    resumed,
    sealed ? stop.firstFrozen : null,
    sealed ? "wrong frozen step" : "unsealed prefix",
  );
}
function checkShared(
  input: Record<string, unknown>,
  expected: { poses: typeof observed; responses: string[]; restart: number },
) {
  assert.deepEqual(input.support, support);
  assert.deepEqual(input.warning, warning);
  assert.deepEqual(input.stop, stop);
  assert.deepEqual(input.disruptions, disruptions);
  checkFrame(expected.poses);
  checkStop(expected.restart, true);
  assert.deepEqual(expected.responses, response);
}
test("one generation, one transform and one restart", () => {
  checkFrame(observed);
  for (const part of ["deck", "boot", "grip", "tool", "load"]) {
    assert.throws(() => checkFrame({ ...observed, [part]: 84 }), /drift/);
  }
  assert.throws(() => checkFrame({ ...observed, at90: "held" }), /missed release/);
  checkStop(null, false);
  checkStop(160, true);
  assert.throws(() => checkStop(160, false), /unsealed prefix/);
  assert.throws(() => checkStop(161, true), /wrong frozen step/);
});

const offsets = [[0, 5], [0, 6], [0, 7], [0, 0, 0, 0, 0, 0], [0]];
const strikes = offsets.map((group, i) =>
  group.map((delta, j) => ({
    id: j + 1,
    emitter: i === 3 ? j + 1 : 1,
    receiver: 7,
    signal: j + 1,
    incident: i + 1,
    pitch: ["low", "middle", "high"][j % 3],
    contributors: [j + 1],
    onset: 120 + delta,
    end: 124 + delta,
  })),
);
function checkSignals(heard: number[][], seen: number[][]) {
  const ids = strikes.map((group) => group.map((s) => s.signal));
  assert.deepEqual(heard, ids, "required attack lost");
  assert.deepEqual(seen, ids, "missing or invented pulse");
}
test("F17 | preserve pulse identity above incidental material chatter", () => {
  const ids = [[1, 2], [1, 2], [1, 2], [1, 2, 3, 4, 5, 6], [1]];
  checkSignals(ids, ids);
  for (const [i, row] of ids.entries()) {
    const broken = structuredClone(ids);
    if (row.length === 1) broken[i].push(2);
    else broken[i].pop();
    assert.throws(() => checkSignals(ids, broken), /missing or invented/);
    assert.throws(() => checkSignals(broken, ids), /required attack/);
  }
});

const source = new URL("../../../../docs/production2/direction.md", import.meta.url);
const rows = readFileSync(source, "utf8")
  .split(/\r?\n/)
  .slice(339, 379)
  .map((line) => {
    const [, label, moving, still, route] = line.split("|").map((s) => s.trim());
    const [id, trigger] = label.split(" · ");
    const [author, consumer] = route.split(" → ");
    return { id, trigger, moving, still, author, consumer };
  });
function join(effects: typeof rows) {
  const byId = new Map(effects.map((row) => [row.id, row]));
  assert.equal(byId.size, 40, "missing effect");
  assert.equal(effects.length, 40);
  for (const row of rows) assert.deepEqual(byId.get(row.id), row, row.id);
}
test("each F and B row independently binds cancellation and primary consumer", () => {
  assert.equal(
    createHash("sha256").update(JSON.stringify(rows)).digest("hex"),
    "91a69cf6f186a8717bb919e7e2ff95b8237c068fccc88ff29721e2a15cc25cb8",
  );
  join([...rows].reverse());
  for (const [i, row] of rows.entries()) {
    const lost = structuredClone(rows);
    lost[i].still = "";
    assert.throws(() => join(lost), new RegExp(row.id));
  }
});
const causes = [
  [1, []],
  [2, [1]],
  [3, [1]],
  [4, [2, 3]],
  [5, [4]],
];
function checkStroke(parents: number[], stroke: number[]) {
  assert.deepEqual(stroke, parents.includes(4) ? [2, 3, 4, 5] : [], "unproved release");
}
test("C4 Spark | contact, motion, last evidence and cancellation", () => {
  if (!existsSync(file)) return checkFrame({ ...observed, grip: 84 });
  const { input, expected, refusals } = readProposal();
  checkShared(input, expected);
  join(input.effects);
  assert.deepEqual(input.run, {
    match: 1,
    epoch: 1,
    contest: 1,
    phase: "Run",
    phaseRevision: 2,
    composition: 3,
    tickHz: 60,
  });
  assert.deepEqual(input.aim, {
    slot: 8,
    generation: 2,
    currentGeneration: 3,
    request: 11,
    deliveries: [11, 11],
  });
  assert.deepEqual(expected.receipts, [
    {
      request: 11,
      effect: "F05",
      reason: "target changed",
      spend: 0,
      score: 0,
      action: "Aim again",
    },
  ]);
  assert.deepEqual(input.roles, {
    owner: 3,
    magnetTool: 6,
    wakeActor: 4,
    emitter: "heron pole",
    target: "ferry pin",
  });
  assert.deepEqual(input.contact, {
    event: 4,
    part: 2,
    pointMm: [200, 120],
    normal: [1, 0],
    before: "seated",
    after: "moving",
  });
  assert.deepEqual(
    input.events.map((e: { id: number; parents: number[] }) => [e.id, e.parents]),
    causes,
  );
  assert.deepEqual(
    input.events.map((e: { tick: number; kind: string }) => [e.tick, e.kind]),
    [
      [30, "print"],
      [40, "amend"],
      [48, "wake"],
      [60, "pull"],
      [61, "release"],
    ],
  );
  assert.deepEqual(expected.marks, { round: 3, square: 6, wake: 4, source: "F15", canLift: 3 });
  checkStroke(input.events[4].parents, expected.stroke);
  assert.deepEqual(input.withoutPull, []);
  checkStroke(input.withoutPull, expected.unsupported);
  assert.throws(() => checkStroke([], expected.stroke), /unproved release/);
  assert.deepEqual(input.otherRoles, [
    [4, 3, [2, 3]],
    [3, null, []],
  ]);
  assert.deepEqual(expected.otherMarks, [
    [4, 3, [2, 3]],
    [3, null, []],
  ]);
  assert.deepEqual(input.strikes, strikes);
  assert.deepEqual(input.pulse, {
    profile: 1,
    effect: "F17",
    part: 1,
    energy: 10,
    damping: 2,
    received: 8,
    threshold: 7,
    accepted: true,
  });
  checkSignals(expected.attacks, expected.muted);
  assert.deepEqual(input.bellTicks, [
    [120, 120, 122],
    [120, 121, 122],
  ]);
  assert.deepEqual(expected.bell, [
    { bracket: [1, 2], steps: 0 },
    { bracket: [], steps: 3 },
  ]);
  assert.deepEqual(input.conditions, [
    "light",
    "stressed",
    "interrupted",
    "static",
    "exhausted pool",
    "identity rebind",
    "missed frame",
    "crowded unselected",
  ]);
  assert.deepEqual(expected.budget, {
    fieldPixels: 32 * 128 ** 2,
    boardPixels: 8 * 128 ** 2,
    letterPixels: 262144,
  });
  assert.deepEqual(expected.restore, {
    pool: 0,
    retain: ["source", "receiver", "support", "deadline", "actor", "owner", "six acts"],
    repeatCrossing: false,
  });
  assert.deepEqual(refusals, [
    { case: "grip 84 at deck 90", reason: "200 mm drift" },
    { case: "held at 90", reason: "missed release" },
    { case: "missing pull parent", reason: "unproved release" },
    { case: "repeat 11", reason: "no second effect" },
    { case: "second bounce incident 5", reason: "no contact" },
    { case: "D certifies D+1", reason: "missing prefix" },
  ]);
});
