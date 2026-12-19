import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type Stop = {
  D: number;
  J: number;
  F: number;
  H: number;
  K: number;
  epoch: number;
  sealMask: number;
  U: number;
  O: number;
  S: number;
  proofFence: number;
  R: number;
};
type Motion = {
  frozenThrough: number;
  first: number;
  at: number;
  remaining: number;
  lastInput: number;
};
type Take = [press: number, receipt: number, verdict: string];
type Vector = {
  packet: "C5.v1";
  owner: "Animator";
  input: {
    warning: object;
    stop: Stop;
    takes: Take[];
    prefix: object;
    replay: object;
    rates: object;
    lock: object;
    stamp: object;
    history: object;
  };
  expected: {
    motion: Motion;
    outcomes: object;
    handback: object;
    replay: object;
    lock: object;
    stamp: object;
    limits: object;
    history: object;
  };
  refusals: { case: string; reason: string }[];
};

// H is the original fence in tick-end units. All renewal times are 60 Hz wall offsets from H.
const stop: Stop = {
  D: 120,
  J: 121,
  F: 144,
  H: 133,
  K: 148,
  epoch: 7,
  sealMask: 63,
  U: 15,
  O: 45,
  S: 90,
  proofFence: 105,
  R: 120,
};

function checkRestart(s: Stop, motion: Motion) {
  assert.equal(s.sealMask, 63, "unsealed K");
  assert.equal(s.H, s.J + 12);
  assert.equal(s.K, Math.min(s.H + 15, 2399));
  assert(s.R >= s.U + 60 && s.R <= 120, "restart budget");
  assert.deepEqual(
    motion,
    {
      frozenThrough: s.J - 1,
      first: s.J,
      at: s.R,
      remaining: s.F - s.J,
      lastInput: 2399,
    },
    "resume the first unproved step at R",
  );
}

test("C5 control - an occupied Jump stays fixed through the interrupted reversal", () => {
  const motion: Motion = {
    frozenThrough: 120,
    first: 121,
    at: 120,
    remaining: 23,
    lastInput: 2399,
  };
  checkRestart(stop, motion);
  assert.throws(() => checkRestart({ ...stop, sealMask: 31 }, motion), /unsealed K/);
  assert.throws(() => checkRestart(stop, { ...motion, first: 122 }), /first unproved/);
});

function example(): Vector {
  const vector: Vector = JSON.parse(
    readFileSync(new URL("./proposal.json", import.meta.url), "utf8"),
  );
  assert.deepEqual(Object.keys(vector), ["packet", "owner", "input", "expected", "refusals"]);
  assert.deepEqual(Object.keys(vector.input).sort(), [
    "history",
    "lock",
    "prefix",
    "rates",
    "replay",
    "stamp",
    "stop",
    "takes",
    "warning",
  ]);
  assert.deepEqual(Object.keys(vector.expected).sort(), [
    "handback",
    "history",
    "limits",
    "lock",
    "motion",
    "outcomes",
    "replay",
    "stamp",
  ]);
  return vector;
}

test("C5 - vacancy, interrupted hold, one fresh edge and handback", () => {
  const { packet, owner, input: i, expected: e, refusals } = example();
  assert.deepEqual([packet, owner], ["C5.v1", "Animator"]);
  assert.deepEqual(i.stop, stop);
  assert.deepEqual(i.warning, {
    incident: 8,
    pulses: [21, 22],
    seat: 2,
    controller: 9,
    input: 11,
    warning: 5,
    coverage: 6,
    support: [3, 7, 4, 9],
    matrix: [0, -1, 1, 0, 4000, 2000],
    W: 60,
    L: 24,
    visibleThrough: [64, 120],
    closed: [120, 18, "jump", 130],
    loss: 121,
    vacancy: { localEmpty: true, authorityEmpty: true, carry: false, offer: 7, only: "reverse" },
  });
  checkRestart(i.stop, e.motion);
  const { U, O, S, proofFence } = i.stop;
  assert.equal(O - U, 30);
  assert.equal(S - O, 45);
  assert.deepEqual(
    i.takes.map(([press, receipt]) => [press, receipt]),
    [
      [42, 48],
      [44, 50],
      [45, 51],
      [46, 52],
      [54, 60],
      [81, 87],
      [89, 95],
      [90, 104],
      [91, 104],
      [90, 105],
      [90, 106],
    ],
  );
  // Each row is a fresh take. No press can authorize a second movement.
  for (const [press, receipt, verdict] of i.takes) {
    const valid = press >= O && press <= S;
    assert.equal(verdict, !valid ? "disabled" : receipt >= proofFence ? "late" : "pending");
  }
  assert.deepEqual(i.prefix, {
    early: 42,
    release: 46,
    fresh: 54,
    again: 81,
    heldFrom: 119,
    otherSeat: 4,
    lease: 15,
    sealAt: 104,
    priorTick: 120,
  });
  assert.deepEqual(e.outcomes, {
    accepted: [54],
    queued: [],
    expiredAt: 134,
    blockedAdmission: "no-joint-route",
    occupied: ["wrong-held", "release", "neutral", "valid-miss", "jump"],
    gapOnly: "interrupt",
    unsealed: "interrupt",
    overlapExtraTicks: 0,
    usable29: "CPU",
    repeatedLoss: "CPU",
    noProof: "cancel-harm",
    newImpact: false,
  });
  assert.deepEqual(e.handback, {
    actor: "CPU",
    recap: "CPU",
    credit: null,
    resolved: 144,
    synced: 148,
    resume: 149,
    humanFrom: 150,
    controller: 10,
  });
  assert.deepEqual(refusals, [
    { case: "tap-42", reason: "release-then-press" },
    { case: "replace-jump", reason: "occupied-D" },
    { case: "loss-with-carry", reason: "not-vacant" },
    { case: "seal-mask-31", reason: "unsealed-K" },
    { case: "first-step-122", reason: "skipped-reversal" },
    { case: "cpu-credit-to-guest", reason: "wrong-actor" },
    { case: "old-epoch", reason: "stale-binding" },
    { case: "corrupt-page-24", reason: "preserve-prior-recap" },
    { case: "excluded-plus-two", reason: "superseded-branch" },
    { case: "stale-connector", reason: "missing-transfer" },
  ]);
});

test("C5 - original schedule survives private custody and a control switch", () => {
  const { input: i, expected: e } = example();
  // Separate worked trace with J = D, guest and host under the same 75/75 ms path.
  assert.deepEqual(i.stamp, {
    D: 120,
    H: 132,
    K: 147,
    requests: [
      [2, 51],
      [1, 52],
    ],
    tick: 134,
    sampleMs: 25,
    guestIngressMs: 100,
    noticeMs: 75,
    cutoffThirdMs: 700,
    sealCutoffMs: 1750,
    restartMs: 2000,
    retry: 51,
  });
  assert.deepEqual(e.stamp, {
    custody: "private",
    queuedSpend: 0,
    first: 120,
    applyAfterRThirdMs: 700,
    freshOpenAfterRMs: 250,
    resolveKAfterRMs: 450,
    applied: [
      [51, -1],
      [52, -1],
    ],
    movedInstead: [51, "target-changed", 0],
    interrupted: [51, "unresolved", 0],
    repeatDebits: 0,
  });
});

test("C5 - checkpoint selection preserves the authorized trip and excludes stale suffixes", () => {
  const { input: i, expected: e } = example();
  assert.deepEqual(i.lock, {
    draftRoute: [4, 7],
    invalidOffer: 12,
    quote: 41,
    travelOnlyQuote: 42,
    price: 1,
  });
  assert.deepEqual(e.lock, {
    refused: { editable: true, spent: 0, reserved: 0 },
    travelOnly: { route: [4, 7], offer: null, needsLock: true },
    locked: { quote: 42, reserved: 1, paid: 0 },
    journey: { debited: 1, repeat: 0 },
    contestedLoss: { paid: 1, award: 0 },
  });
  assert.deepEqual(i.replay, {
    original: [1, 2, 3],
    returning: [3, 2],
    confirmed: [2, 3],
    accepted: [2, 3],
    source: "b",
    links: [
      ["a", "b"],
      ["b", "c"],
    ],
    excluded: ["a", 2],
    common: ["b", -3],
    epoch: 7,
    lockMask: 5,
    pages: 24,
    corrupt: 24,
  });
  assert.deepEqual(e.replay, {
    healthyRoom: "preserve-locks-and-clock",
    partial: ["Orders", 0, 0],
    revealed: ["Journey", 1],
    settled: ["Arrival", 0],
    interruptedRun: ["Count", 0],
    afterVerdict: "show-once",
    branch: "c",
    epoch: 8,
    seats: [2, 3],
    cpu: [1, 4, 5, 6],
    carriedScore: -3,
    staleBinding: "refused",
    missingParent: "stop",
    recap: "previous",
  });
});

test("C5 - decoded maxima and supported facts survive reconstruction", () => {
  const { input: i, expected: e } = example();
  assert.deepEqual(i.rates, {
    board: 4096,
    travel: 4096,
    field: [
      [72, 56],
      [64, 12],
      [24, 40],
      [6, 96],
      [64, 8],
      [72, 16],
      [1, 192],
    ],
    page: [128, 384, 960, 192, 384],
    pages: 24,
    make: [2160, 48],
    run: [2400, 112],
    masks: [6222, 2],
    holds: [6, 128],
    metadata: 3172,
  });
  const field = 72 * 56 + 64 * 12 + 24 * 40 + 6 * 96 + 64 * 8 + 72 * 16 + 192;
  const page = 128 + 384 + 960 + 192 + 384;
  const reconstruction = 2160 * 48 + 2400 * 112 + 6222 * 2 + 6 * 128 + 3172;
  assert.deepEqual(e.limits, {
    field,
    page,
    interactive: 4096 + 4096 + field + 24 * page,
    reconstruction,
    spare: 384 * 1024 - reconstruction,
    archive: 24 * 384 * 1024,
    link: 2048,
  });
  assert.deepEqual(i.history, {
    creator: 3,
    amender: 6,
    trigger: 4,
    source: [3, 7, 4],
    replacement: [3, 7, 5],
    events: [
      [117, 1, "acquire"],
      [117, 2, "release"],
    ],
    controller: "CPU",
    missing: "support",
  });
  assert.deepEqual(e.history, {
    label: "reconstructed",
    ownership: 3,
    changesBy: 6,
    wakeBy: 4,
    physical: [3, 7, 4],
    ordinals: [
      [117, 1],
      [117, 2],
    ],
    controller: "CPU",
    attached: false,
    connector: null,
    reissued: { audio: 0, score: 0, grant: 0 },
  });
});
