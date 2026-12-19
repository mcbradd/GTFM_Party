import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

// Clock units are thirds of one millisecond. A 60 Hz step is exactly 50 units.
const D = 120;
const H = (D + 1 + 12) * 50;
const K = D + 27;
const R = H + 6000;
const stamp = {
  request: 44,
  intendedTick: D + 14,
  originalDeadline: H + 700,
  sample: H + 75,
  ingress: H + 300,
  orderedPayload: [17, 2, 1, 7, 134, 6, 4, 11, 8, "amend", 8, 3, 2, 5, 3, 1, 44],
};
const input = {
  clock: {
    unitsPerSecond: 3000,
    unitsPerTick: 50,
    transitTicks: 12,
    lastTick: { Orders: 899, Make: 2159, Run: 2399 },
  },
  stop: {
    phase: "Run",
    epoch: 4,
    incident: 9,
    D,
    H,
    K,
    R,
    frozenCursor: D - 1,
    warningRevision: 3,
    lastGrant: K - 1,
    noticeAt: H + 300,
    sealAcksAt: H + 5100,
    commonRosterDigest: createHash("sha256").update("17/2/1:6,2:6,3:6,4:8,5:6,6:6").digest("hex"),
    mask: 63,
    seats: [1, 2, 3, 4, 5, 6].map((seat) => ({
      seat,
      generation: seat === 4 ? 8 : 6,
      highWater: seat === 4 ? 17 : 8,
    })),
  },
  stamp,
  alternateAdmissions: { guest: H + 300, host: H + 75, exact: H + 700, late: H + 701 },
  interruption: {
    seat: 4,
    occupied: { tick: D, edge: "Jump", closureRevoked: true },
    alternatives: ["unproved D+1 gap", "proved vacancy at D+1", "unavailable at D+1"],
    gap: D + 1,
    U: H + 750,
    O: H + 2250,
    S: H + 4500,
    early: H + 2200,
    separateTakes: [H + 2700, H + 4050],
    lastPulse: 133,
    handback: 134,
  },
  scout: { seat: 3, fares: 1, offer: "Workshop", price: 1, quote: 7, snapshot: 3, submitted: 899 },
  branch: {
    id: 17,
    epoch: 2,
    originalHumans: [1, 3, 5],
    hostSeat: 3,
    registrationSeconds: 30,
    confirmSeconds: 20,
    verified: [1, 3],
    confirmed: [1, 3],
    agreedControls: ["seat 1 guest", "seat 3 host"],
    common: ["orders", "reveal", "settled"],
    excluded: "incomplete page",
    successor: 18,
  },
  archiveBytes: {
    board: 4096,
    travel: 4096,
    field: 8192,
    page: 2048,
    pages: 24,
    make: 103680,
    run: 268800,
    metadata: 16384,
  },
};
function close(tick: number) {
  return (tick + 1 + input.clock.transitTicks) * input.clock.unitsPerTick;
}
function disposition(ingress: number, sealAt: number) {
  if (ingress >= stamp.originalDeadline) return { state: "late", delta: 0 };
  if (sealAt >= H + 5250) return { state: "interrupted", delta: 0 };
  return {
    state: "applied",
    tick: stamp.intendedTick,
    due: close(stamp.intendedTick) + R - H,
    delta: -1,
  };
}
const expected = {
  closes: Array.from({ length: K - D + 1 }, (_, i) => close(D + i)),
  privateCustody: {
    request: 44,
    intendedTick: 134,
    originalDeadline: H + 700,
    ingress: H + 300,
    payloadSHA256: createHash("sha256").update(JSON.stringify(stamp.orderedPayload)).digest("hex"),
    reservation: 0,
    delta: 0,
  },
  result: disposition(stamp.ingress, input.stop.sealAcksAt),
  alternativeResults: Object.fromEntries(
    Object.entries(input.alternateAdmissions).map(([path, ingress]) => [
      path,
      disposition(ingress, input.stop.sealAcksAt),
    ]),
  ),
  retry: "return final 44",
  restart: {
    tick: 120,
    at: R,
    shift: R - H,
    nextInput: 148,
    nextOpensAt: R + 750,
    nextEpoch: 5,
    lastResolution: R + 1350,
    oldEpochThrough: 147,
    backlogHz: 60,
  },
  emergency: {
    occupied: "keep Jump",
    unverified: "suppress unsafe force",
    vacantOnly: 121,
    ignoreEarly: true,
    validTakes: [H + 2700, H + 4050],
    executeAt: R + 50,
    unavailable: "CPU",
    resume: ["incident ended", "fresh sync", "explicit Resume"],
    newGeneration: 9,
  },
  orders: {
    invalid: { editable: true, reserved: 0, delta: 0, sealed: false },
    stale: { editable: true, reserved: 0, delta: 0, sealed: false },
    travelOnly: { offer: null, quote: 8, price: 1, locked: false, action: "Lock" },
    pending: { private: true, request: 45, reserved: 0, delta: 0 },
    sealed: { request: 45, reserved: 1, delta: 0, public: ["locked"] },
    confirmedTravelOnly: { quote: 8, request: 46, reserved: 1, delta: 0 },
    travelOnlyReveal: { request: 46, reserved: 0, delta: -1, mark: "Sail", claim: null },
    reveal: { request: 45, reserved: 0, delta: -1, mark: "Sail", claim: "lost", fares: 0 },
    late: { tick: 900, route: "free default", delta: 0 },
  },
  live: {
    independentEarlierLock: true,
    ordersTick: 700,
    remaining: 200,
    keepLock: true,
    keepReservation: 1,
    oldCues: 0,
  },
  replay: {
    hostSeat: 3,
    humans: [1, 3],
    cpu: [2, 4, 5, 6],
    branch: 18,
    epoch: 3,
    partial: { restart: "Orders", tick: 0, remaining: 900, locks: 0, reserved: 0, fares: 1 },
    reveal: { restart: "Journey", sealedRoutes: 6, debits: 1, reopenOrders: false },
    settled: { restart: "Arrival", voteAgain: false, newDebit: 0, sameOpening: true, fares: 0 },
    corruptLastPage: { status: "incomplete", retry: true, branchAllowed: false },
    secondLoss: { source: 18, excludedAncestorPoints: 2, acceptedPoints: -3, head: 19 },
  },
};
const refusals = [
  { case: "arrival at cutoff", reason: "late" },
  { case: "missing K seal", reason: "interrupted" },
  { case: "restart at D+1", reason: "skipped frozen step" },
  { case: "old timing epoch after K", reason: "stale epoch" },
  { case: "replace Jump", reason: "occupied" },
  { case: "gap without proof", reason: "unsafe force" },
  { case: "stale offer", reason: "whole order refused" },
  { case: "auto Lock Travel only", reason: "confirmation required" },
  { case: "missing last page digest", reason: "incomplete archive" },
  { case: "seat without proof", reason: "CPU fills absence" },
  { case: "reclaim discarded +2", reason: "superseded branch" },
];
test("C5 control shifts resolution alone and interrupts an unsealed prefix", () => {
  assert.deepEqual(expected.alternativeResults.host, expected.alternativeResults.guest);
  assert.equal(expected.alternativeResults.exact.state, "late");
  assert.equal(expected.alternativeResults.late.state, "late");
  assert.equal(expected.closes.at(0), H);
  assert.equal(expected.closes.at(-1), H + 1350);
  assert.equal(expected.closes[14], stamp.originalDeadline);
  assert.deepEqual(expected.result, { state: "applied", tick: 134, due: R + 700, delta: -1 });
  assert.deepEqual(disposition(close(134), H + 5000), { state: "late", delta: 0 });
  assert.deepEqual(disposition(stamp.ingress, H + 5250), { state: "interrupted", delta: 0 });
  assert.equal(expected.restart.nextOpensAt, (K + 1) * 50 + R - H);
  assert.equal(expected.restart.tick, D);
  assert.equal(expected.restart.oldEpochThrough, K);
  assert.equal(expected.emergency.executeAt, close(D + 1) + R - H);
  assert.equal(input.interruption.O - input.interruption.U, 1500);
  for (const sample of expected.emergency.validTakes) {
    assert(sample >= input.interruption.O && sample <= input.interruption.S);
  }
});
test("C5 control keeps private reservations separate from paid travel and live resume", () => {
  const { invalid, stale, travelOnly, pending, sealed, reveal } = expected.orders;
  for (const entry of [invalid, stale, pending, sealed]) assert.equal(entry.delta, 0);
  assert.equal(travelOnly.locked, false);
  assert.equal(sealed.reserved, -reveal.delta);
  assert.equal(expected.live.ordersTick + expected.live.remaining, input.clock.lastTick.Orders + 1);
  assert.equal(close(input.scout.submitted), 45600);
  assert.equal(expected.replay.partial.remaining, 900);
  assert.equal(expected.replay.partial.reserved, 0);
  assert.equal(expected.replay.reveal.debits + expected.replay.settled.newDebit, 1);
});
test("C5 control rejects ambiguous replay lineage and preserves the original host seat", () => {
  const { replay } = expected;
  assert.equal(replay.hostSeat, input.branch.hostSeat);
  assert.deepEqual(replay.humans, input.branch.verified);
  assert.deepEqual(replay.humans, input.branch.confirmed);
  assert.equal(replay.epoch, input.branch.epoch + 1);
  assert.equal(replay.corruptLastPage.branchAllowed, false);
  assert.equal(replay.secondLoss.source, replay.branch);
  assert.equal(replay.secondLoss.acceptedPoints, -3);
  const b = input.archiveBytes;
  assert.equal(b.board + b.travel + b.field + b.pages * b.page, 65536);
  assert.equal(b.make + b.run + b.metadata, 388864);
});

test("C5 Session portable example matches every case and refusal", () => {
  const data = readFileSync(new URL("proposal.json", import.meta.url), "utf8");
  assert(!data.includes("\r") && data.endsWith("\n"));
  assert.deepEqual(JSON.parse(data), {
    packet: "C5.v1",
    owner: "Session",
    input,
    expected,
    refusals,
  });
});
