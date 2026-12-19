import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const file = new URL("proposal.json", import.meta.url);
function readProposal() {
  const bytes = readFileSync(file, "utf8");
  assert.ok(bytes.endsWith("\n") && !bytes.includes("\r"));
  const data = JSON.parse(bytes);
  assert.equal(data.packet, "C5.v1");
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

function vacancy(choice: string | null, carry: boolean, lost: boolean, proved: boolean) {
  return choice === null && !carry && lost && proved;
}
const slots: [string | null, boolean, boolean, boolean][] = [
  ["jump", false, false, true],
  [null, false, true, false],
  [null, false, true, true],
  [null, true, true, true],
  ["release", false, true, true],
  ["neutral", false, true, true],
];
function restore(history: string[], fired: string[]) {
  assert.deepEqual(history, ["B05", "B08", "F17", "F30"], "missing public fact");
  assert.deepEqual(fired, [], "replayed crossing");
}
test("proved absence is distinct from a missing packet and a sampled release", () => {
  assert.deepEqual(
    slots.map((s) => vacancy(...s)),
    [false, false, true, false, false, false],
  );
  const facts = ["B05", "B08", "F17", "F30"];
  restore(facts, []);
  assert.throws(() => restore(facts, ["F30"]), /replayed crossing/);
  assert.throws(
    () =>
      restore(
        facts.filter((id) => id !== "B08"),
        [],
      ),
    /missing public fact/,
  );
});
test("C5 Spark | reconstruct public marks without replaying live cues", () => {
  if (!existsSync(file)) return checkStop(160, false);
  const { input, expected, refusals } = readProposal();
  checkShared(input, expected);
  assert.deepEqual(input.slots, slots);
  assert.deepEqual(
    expected.canOffer,
    slots.map((s) => vacancy(...s)),
  );
  assert.deepEqual(input.renewal, {
    units: "wall ticks after H",
    U: 15,
    O: 45,
    S: 90,
    presses: [44, 54, 81],
    releasedAt: 50,
    cutoffExclusive: 105,
    R: 120,
  });
  assert.deepEqual(expected.edge, ["early", "pending", "already occupied"]);
  assert.deepEqual(input.pair, {
    seats: [1, 2],
    tick: 174,
    sampleMs: 25,
    ingressMs: [25, 100],
    cutoffTicks: 14,
  });
  assert.deepEqual(expected.resume, {
    executeAtR: 160,
    pairAfterTicks: 14,
    nextOpen: 188,
    openAfterTicks: 15,
    lastAfterTicks: 27,
    hit: false,
  });
  assert.deepEqual(input.order, {
    seat: 2,
    epoch: 1,
    control: "pad",
    fare: 1,
    purse: 3,
    tick: 480,
    lastTick: 899,
    requests: [11, 11],
  });
  assert.deepEqual(input.states, [
    "custody",
    "stale offer",
    "Travel only",
    "locked",
    "healthy rejoin",
    "live reveal",
    "lost bid",
    "same receipt",
  ]);
  assert.deepEqual(expected.orders, [
    ["pending", 0, 0, []],
    ["editable", 0, 0, []],
    ["new Lock required", 0, 0, []],
    ["sealed", 1, 0, []],
    ["sealed", 1, 0, []],
    ["paid", 0, 1, ["B05"]],
    ["paid", 0, 1, []],
    ["paid", 0, 1, []],
  ]);
  assert.deepEqual(input.replay, {
    seat: 2,
    control: "pad",
    epoch: 2,
    parent: 1,
    common: "Journey",
    excluded: 2,
    successor: 3,
  });
  assert.deepEqual(input.interruptions, [
    "partial Lock",
    "six revealed",
    "settled Journey",
    "unsealed Make",
    "interrupted Run",
    "verdict",
    "corrupt page 24",
    "epoch 1",
  ]);
  assert.deepEqual(expected.reentry, [
    ["Orders 0", 3],
    ["replay six once", 2],
    ["landing", 2],
    ["landing", 2],
    ["Run start", 2],
    ["settled result", 2],
    ["previous recap", null],
    ["refuse", null],
  ]);
  assert.deepEqual(input.archive, {
    live: 16384,
    pages: 24,
    pageBytes: 2048,
    make: 2160,
    run: 2400,
    holds: 6,
    staged: 6222,
  });
  const a = input.archive;
  assert.equal(expected.compactBytes, a.live + a.pages * a.pageBytes);
  assert.equal(
    expected.reconstructionBytes,
    a.make * 48 + a.run * 112 + a.staged * 2 + a.holds * 128 + 3172,
  );
  assert.deepEqual(input.controllers, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(expected.controllers, input.controllers);
  assert.deepEqual(input.publicEvents, [
    [1, "B05", 2],
    [2, "B08", 4],
    [3, "F17", 6],
    [4, "F30", 1],
  ]);
  assert.deepEqual(expected.reconstructed, input.publicEvents);
  restore(expected.history, expected.fired);
  assert.deepEqual(expected.recovery, {
    caption: "reconstructed",
    audio: 0,
    grants: 0,
    scoreDelta: 0,
    parcelHoles: [1, 2],
    privateDraft: false,
  });
  assert.deepEqual(refusals, [
    { case: "replay F30", reason: "replayed crossing" },
    { case: "unsealed K", reason: "unsealed prefix" },
    { case: "restart at 161", reason: "wrong frozen step" },
    { case: "missing parcel", reason: "missing public fact" },
    { case: "page 24 damaged", reason: "retain previous recap" },
    { case: "old epoch", reason: "wrong branch" },
  ]);
});
