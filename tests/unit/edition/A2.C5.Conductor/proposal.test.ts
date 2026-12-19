import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

function read() {
  const bytes = readFileSync(new URL("proposal.json", import.meta.url));
  const value = JSON.parse(bytes.toString("utf8"));
  assert.deepEqual(bytes, Buffer.from(bytes.toString("utf8")));
  assert(!bytes.includes(13) && bytes.at(-1) === 10 && bytes[0] === 123);
  console.log("C5.Conductor sha256", createHash("sha256").update(bytes).digest("hex"));
  assert.deepEqual(Object.keys(value), ["packet", "owner", "input", "expected", "refusals"]);
  assert.equal(value.packet, "C5.v1");
  assert.equal(value.owner, "Conductor");
  return value;
}

type Disposition = { id: number; status: string; reserve: number; delta: number; tick: number };
function disposition(rows: Disposition[], id: number, status: string, tick: number) {
  assert.equal(rows.length, 1, "exactly one final disposition per request");
  assert.deepEqual(rows[0], {
    id,
    status,
    tick,
    reserve: Number(status === "reserved"),
    delta: status === "applied" ? -1 : 0,
  });
}

test("C5 control rejects duplicate final judgment after rejoin", () => {
  const rows = [{ id: 42, status: "reserved", reserve: 1, delta: 0, tick: 899 }];
  const duplicate = rows.concat(rows);
  assert.throws(() => disposition(duplicate, 42, "reserved", 899), /exactly one/);
  disposition(process.env.B24_RED === "C5" ? duplicate : rows, 42, "reserved", 899);
});

test("C5 private custody, atomic ticket and full online Lock time", () => {
  const { input: i, expected: e } = read();
  assert.deepEqual(Object.keys(i), ["room", "route", "commands", "stop", "replay"]);
  assert.deepEqual(Object.keys(e), ["orders", "lock", "journey", "run", "restore", "support"]);
  assert.deepEqual(i.room, {
    match: 21,
    epoch: 3,
    contest: 1,
    phase: "Orders",
    phaseRevision: 7,
    timingEpoch: 2,
    binding: 6,
    seat: 4,
    hz: 60,
    transitTicks: 12,
  });
  assert.deepEqual(i.route, {
    path: ["S.b", "S.l", "S.w"],
    fare: 1,
    step: 1,
    toll: 0,
    mark: "Sail",
    flag: false,
    receiver: 8,
  });
  assert.deepEqual(i.commands, [
    [40, 600, "Lock", "unsupported"],
    [41, 720, "Lock", "stale"],
    [null, 810, "Travel only", "withdraw"],
    [42, 899, "Lock", "revised"],
    [43, 899, "Lock", "valid competing branch"],
  ]);
  assert.deepEqual(e.orders, {
    refused: [40, 41],
    retained: ["route", "local draft"],
    sealed: false,
    reserve: 0,
    spent: 0,
    votes: 0,
    claims: 0,
    newQuote: ["S.w", "Sail", 1, 0, "no offer", "Lock"],
    submittedByWithdrawal: false,
    timeout: ["S.b", "S.l", 0, "Leaf", "claim flag"],
    drainBeforeDefault: true,
  });
  const lock = e.lock;
  assert.deepEqual(Object.keys(lock), [
    "sample",
    "custody",
    "public",
    "final",
    "retry",
    "grossMs",
    "deductMs",
    "netMs",
  ]);
  const end = ((899 + 1 + i.room.transitTicks) * 1000) / i.room.hz;
  assert.equal(lock.sample, 14990);
  const digest = createHash("sha256")
    .update(JSON.stringify([i.room, i.route, i.commands[3]]))
    .digest("hex");
  assert.deepEqual(lock.custody, {
    seat: 4,
    id: 42,
    tick: 899,
    cutoffMs: end,
    ingressMs: 15065,
    payloadSHA256: digest,
    reserve: 0,
    delta: 0,
  });
  assert(lock.custody.ingressMs < end);
  assert.deepEqual(lock.public, { sealed: [1, 4] });
  disposition(lock.final, 42, "reserved", 899);
  assert.deepEqual(lock.retry, lock.final[0]);
  assert.deepEqual(lock.grossMs, { custody: [150, 160], final: [end - lock.sample + 75, 300] });
  assert.equal(lock.deductMs, 0);
  assert.deepEqual(lock.netMs, lock.grossMs);
  assert.deepEqual(e.journey, {
    revealSeats: [1, 2, 3, 4, 5, 6],
    debits: [-1],
    balance: 0,
    mark: "Sail",
    revised: "no offer",
    competing: {
      id: 43,
      reserved: 1,
      debits: [-1],
      mark: "Sail",
      winner: 1,
      reason: "priority",
      effect: false,
    },
  });
});

test("C5 safety moves only the ruling and never creates a fresh ID", () => {
  const {
    input: { stop: s },
    expected: { run: r },
  } = read();
  assert.deepEqual(s, {
    phase: "Run",
    incident: 9,
    D: 60,
    K: 87,
    request: 44,
    tick: 74,
    sampleMs: 25,
    ingressMs: 100,
    releaseMs: 2000,
    sealMs: 1600,
  });
  const due = ((s.tick - s.D) * 1000) / 60;
  assert(s.ingressMs < due && s.sealMs < 1750);
  assert.deepEqual(r.custody, [44, 4, 100, 0, 0]);
  assert.deepEqual(r.oldDueThirdMs, [700, 1350]);
  assert.equal(r.shiftedDueThirdMs, (due + s.releaseMs) * 3);
  assert.deepEqual(r.grossMs, { custody: [150, 165], final: [2290, 2300] });
  assert.deepEqual(r.netMs, {
    custody: r.grossMs.custody,
    final: r.grossMs.final.map((ms: number) => ms - s.releaseMs),
  });
  assert(r.grossMs.final[1] <= 13000);
  disposition(r.final, 44, "applied", 74);
  disposition(r.changedTarget, 44, "refused", 74);
  assert.deepEqual(r.missingSeal, [2000, "interrupted", 44, "unresolved", 0]);
  assert.deepEqual(r.prefix, {
    occupiedD: "retain",
    gapD1: "prove separately",
    earlyTap: "reject",
    vacancy: "fresh movement",
    force: "blocked until proved",
    resumeAt: 60,
  });
  assert.deepEqual(Object.keys(r), [
    "custody",
    "oldDueThirdMs",
    "shiftedDueThirdMs",
    "grossMs",
    "netMs",
    "final",
    "changedTarget",
    "missingSeal",
    "prefix",
  ]);
});

test("C5 restore only the common milestone and preserve the previous save", () => {
  const {
    input: { replay },
    expected: { restore },
  } = read();
  assert.deepEqual(replay, {
    newMatch: 22,
    epoch: 4,
    originalHumans: [3, 4],
    host: 3,
    proofMs: [1000, 29999],
    confirmMs: [1000, 19999],
    record: ["Orders", "reveal", "settled"],
    peerDepths: [3, 2],
    proposal: 71,
  });
  assert.deepEqual(restore, {
    shortRejoin: [4, "Resume", 42, "reserved", 1, 0],
    partialReplay: ["Orders", 0, 0, 0],
    common: ["reveal", 71, [3, 4], [1, 2, 5, 6]],
    acceptedControls: [
      [3, 71],
      [4, 71],
    ],
    replayed: ["Journey", "recorded routes", 1, 1],
    settledReplay: ["Arrival", "same opening", 0, 0],
    corruptPage: ["keep prior recap", "retry"],
    staleEpoch: "refuse",
  });
  assert.equal(restore.common[0], replay.record[Math.min(...replay.peerDepths) - 1]);
  assert.deepEqual(read().refusals, [
    { case: "ingress 15200 ms", reason: "late" },
    { case: "timing epoch 1", reason: "stale epoch" },
    { case: "missing K seal", reason: "interrupt before disputed spend" },
    { case: "duplicate final", reason: "repeat receipt only" },
    { case: "seat 4 proof at 30000 ms", reason: "registration closed" },
    { case: "seat 3 approval at 20000 ms", reason: "no replay" },
    { case: "corrupt last page", reason: "preserve prior save" },
    { case: "claim seat by room code", reason: "original proof required" },
  ]);
});

test("C5 support corrections retain the warning and actual release across a missed frame", () => {
  const {
    expected: { support },
  } = read();
  assert.deepEqual(support, {
    generation: 5,
    offsetMs: 100,
    tick: 60,
    transformId: 271,
    attached: { rider: 271, tool: 271, grip: 271, load: 271 },
    anticipation: 48,
    acquisition: 52,
    lastFrame: 59,
    detachment: 61,
    recoveredFrame: 62,
    recoveredSupport: null,
    warning: {
      revision: 7,
      incident: 9,
      visibleFrom: 20,
      required: ["Jump", "steer"],
      closure: 60,
      force: 90,
      overlap: [90, 91],
    },
    blocked: "no force",
    interruptedHold: "release before reuse",
    handback: "sync and Resume",
    maxHolds: 6,
    maxDisplacementMs: 12000,
    wrongRestart: "interrupt",
  });
  assert.equal(support.maxDisplacementMs, support.maxHolds * 2000);
  assert(support.lastFrame < support.detachment && support.detachment < support.recoveredFrame);
});
