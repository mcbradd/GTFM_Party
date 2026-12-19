import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const input = {
  aligned: {
    unit: "1/3 ms",
    tick: 50,
    phase: "Run",
    epoch: 7,
    last: 180,
    D: 120,
    H: 6600,
    up: 225,
    down: 225,
    sample: 6675,
    intended: 134,
    host: 1,
    guest: 2,
  },
  stop: {
    incident: 21,
    warning: 9,
    roster: "r6",
    frozenCursor: 119,
    previousSend: 6550,
    liveMask: 63,
    notice: 6825,
    mirrored: true,
    repeatEvery: 50,
    sealAt: 7950,
    releaseSent: 11850,
    // Opaque references to six independent private ordered digests.
    seats: [1, 2, 3, 4, 5, 6].map((seat) => ({
      seat,
      generation: 8,
      highWater: 90 + seat,
      gaps: [],
      digest: `p${seat}`,
      verified: true,
      ack: 11000 + seat,
    })),
    occupant: { seat: 3, D: "Jump", laterGap: 121, carry: true, emergency: false, actor: "human" },
  },
  grants: [
    { kind: "grant", epoch: 7, sequence: 1, send: -50 },
    { kind: "grant", epoch: 7, sequence: 133, send: 6550 },
    { kind: "heartbeat", epoch: 7, sequence: 134, send: 6600 },
    { kind: "prediction", epoch: 7, sequence: 134, send: 6600 },
    { kind: "grant", epoch: 6, sequence: 140, send: 6650 },
    { kind: "grant", epoch: 7, sequence: 132, send: 6500 },
    { kind: "grant", epoch: 7, sequence: 134, send: 6600 },
  ],
  requests: [
    {
      seat: 1,
      id: 20,
      sequence: 81,
      binding: 8,
      payload: "host-A",
      revision: 2,
      price: 1,
      copies: 1,
    },
    {
      seat: 2,
      id: 21,
      sequence: 83,
      binding: 8,
      payload: "guest-B",
      revision: 5,
      price: 1,
      copies: 2,
    },
  ],
  dueChecks: [
    "binding at sample",
    "reach",
    "stock",
    "eligibility",
    "clearance",
    "target",
    "price",
    "priority",
    "joint safety",
  ],
  // Independently change one admission fact in each copy of the aligned stop.
  // For each seat, the first notice, actual lease expiry, pending ID accounting, seal and release.
  // No repair by retransmission if the first authority cutoff has elapsed.
  offers: [
    {
      name: "aligned",
      notice: 6825,
      expiry: 7300,
      accounted: true,
      sealed: true,
      ack: 11006,
      bytes: 1048576,
    },
    {
      name: "late notice",
      notice: 7301,
      expiry: 7300,
      accounted: true,
      sealed: true,
      ack: 11006,
      bytes: 1048576,
    },
    {
      name: "lease hole",
      notice: 6825,
      expiry: 6800,
      accounted: true,
      sealed: true,
      ack: 11006,
      bytes: 1048576,
    },
    {
      name: "lost ID",
      notice: 6825,
      expiry: 7300,
      accounted: false,
      sealed: true,
      ack: 11006,
      bytes: 1048576,
    },
    {
      name: "unsealed",
      notice: 6825,
      expiry: 7300,
      accounted: true,
      sealed: false,
      ack: 11006,
      bytes: 1048576,
    },
    {
      name: "ack at cutoff",
      notice: 6825,
      expiry: 7300,
      accounted: true,
      sealed: true,
      ack: 11850,
      bytes: 1048576,
    },
    {
      name: "overflow",
      notice: 6825,
      expiry: 7300,
      accounted: true,
      sealed: true,
      ack: 11006,
      bytes: 1048577,
    },
  ],
  faults: [
    "lost notice",
    "lease hole",
    "notice at expiry",
    "missing ID",
    "contradiction",
    "divergent seal",
    "ack at deadline",
    "unsealed K",
    "two colluding seats",
    "authority stalled",
    "overflow",
  ],
  motion: {
    heldAt: 132,
    release: 147,
    physicalRelease: 7351,
    inputRevision: 5,
    nextInputRevision: 6,
  },
  limits: {
    firstGlobal: 2220,
    runLast: 2399,
    lateH: 6601,
    tighterK: 145,
    linkedH: 6700,
    secondH: 12850,
    hazardAt: 147,
    initiators: [1, 2, 3, 4, 5, 6, 1],
    phases: [
      { phase: "Orders", count: 900 },
      { phase: "Make", count: 2160 },
      { phase: "Run", count: 2400 },
    ],
  },
  recovery: {
    sections: [4096, 4096, 8192],
    page: 2048,
    pages: 24,
    make: [2160, 48],
    run: [2400, 112],
    reserve: 16384,
    originalSeats: [1, 2, 3],
    source: "root",
    branches: [
      { id: "b", parent: "root", start: "Count", exclude: "plus2", result: "minus3" },
      { id: "c", parent: "b", start: "minus3", exclude: null, result: null },
    ],
    // Host 3 has a shorter verified chain. Each time below is in wall ms from registration.
    peerChains: [
      ["Orders", "reveal", "Journey", "Count", "plus2"],
      ["Orders", "reveal", "Journey", "Count", "plus2"],
      ["Orders", "reveal", "Journey", "Count"],
    ],
    registrationMs: [1000, 2000, 29999],
    proposalMs: 31000,
    confirmMs: [32000, 33000, 50999],
    controls: ["pad", "keys", "touch"],
    priorArchive: "v1",
    updateFinalPage: "corrupt",
  },
  lock: {
    seat: 2,
    route: [14, 9],
    offer: 8,
    quote: 41,
    cost: 1,
    purse: 3,
    deadline: 899,
    remaining: 31,
    locked: 2,
    contestWinner: 4,
  },
};

const expected = {
  aligned: {
    K: 147,
    hostIngress: 6675,
    guestIngress: 6900,
    stampClose: 7300,
    KClose: 7950,
    ackBefore: 11850,
    R: 12600,
    resumeD: 12600,
    resolveStamp: 13300,
    openNext: 13350,
    resolveK: 13950,
    nextEpoch: 8,
  },
  cumulative: [14, 146, 146, 146, 146, 146, 146],
  seal: {
    phase: "Run",
    epoch: 7,
    incident: 21,
    warning: 9,
    D: 120,
    cursor: 119,
    K: 147,
    roster: "r6",
    mask: 63,
    digests: ["p1", "p2", "p3", "p4", "p5", "p6"],
    release: 12600,
  },
  stopped: {
    oldGrant: 146,
    currentPicture: 119,
    force: false,
    charges: 0,
    clock: "frozen",
    exposedOrders: 0,
    ordinaryThrough: 147,
    editingAfterK: false,
    draft: "private readable",
    heldExpiry: 147,
    releaseSealed: 147,
    repeatPress: false,
  },
  stamps: [
    {
      seat: 1,
      id: 20,
      payload: "host-A",
      tick: 134,
      deadline: 7300,
      ingress: 6675,
      custody: 6675,
      at: 13300,
      final: "applied",
      delta: -1,
    },
    {
      seat: 2,
      id: 21,
      payload: "guest-B",
      tick: 134,
      deadline: 7300,
      ingress: 6900,
      custody: 6900,
      at: 13300,
      final: "applied",
      delta: -1,
    },
  ],
  stale: { id: 21, at: 13300, final: "target changed", delta: 0 },
  noStop: [-1, -1],
  admission: [
    { tick: 146, epoch: 7, sample: 7299, arrival: 7899, result: "accepted" },
    { tick: 147, epoch: 7, sample: 7349, arrival: 7949, result: "accepted" },
    { tick: 147, epoch: 7, sample: 7349, arrival: 7950, result: "late" },
    { tick: 147, epoch: 7, sample: 7349, arrival: 7951, result: "late" },
    { tick: 147, epoch: 7, sample: 7350, arrival: 7351, result: "closed" },
    { tick: 148, epoch: 7, sample: 7350, arrival: 7351, result: "stale epoch" },
    { tick: 148, epoch: 8, sample: 13350, arrival: 13575, result: "accepted" },
  ],
  outcomes: [
    "release",
    "interrupt",
    "interrupt",
    "interrupt",
    "interrupt",
    "interrupt",
    "interrupt",
  ],
  interruption: {
    by: 12600,
    visible: true,
    disputedDelta: 0,
    substitute: false,
    trim: false,
    adjudicate: false,
  },
  lostRelease: { peer: "stopped", reconcile: 21, finals: 1, trial: "failed" },
  boundaries: {
    lateK: 148,
    lateGrant: 147,
    linkedK: 145,
    linkedR: 12600,
    secondK: 152,
    hazardK: 174,
    through: 2399,
    finalSamples: [899, 2159, 2399],
    afterLast: "settlement",
    holdTicks: 720,
    seventh: "denied",
  },
  bytes: {
    interactive: 65536,
    history: 388864,
    grantPerSecond: 14400,
    noticePerSecond: 38400,
    stopMax: 1048576,
  },
  lock: {
    invalid: { route: [14, 9], editable: true, reserved: 0, debit: 0, claim: 0, locked: false },
    travelOnly: { route: [14, 9], offer: null, quote: 42, requiresLock: true, debit: 0 },
    valid: { state: "locked", reserved: 1, debit: 0, private: true },
    reveal: { state: "paid", balance: 2, arrived: true, won: false },
    sameRoom: { remaining: 31, locks: 2 },
    newRoom: { tick: 0, locks: 0, reserved: 0 },
    beforeJourney: "replay six sealed routes once",
    afterJourney: "keep paid landing",
    repeatDebit: 0,
  },
  replay: {
    host: 3,
    seats: [1, 2, 3],
    controls: ["pad", "keys", "touch"],
    cpu: [4, 5, 6],
    common: "Count",
    branch: "b",
    epoch: 8,
    nextSource: "b",
    restart: "minus3",
    head: "c",
    restoredArchive: "v1",
    replayEffects: 0,
  },
};
type Body = { input: typeof input; expected: typeof expected };
type Attack = [string, string, (body: Body) => void];

function check({ input: i, expected: e }: Body) {
  const { aligned: a, stop: s, limits: l, recovery: b, lock: q } = i;
  const { aligned: x, boundaries: y, stopped: z, lock: k, replay: v } = e;
  const { tick, D, H, epoch, sample, intended } = a;
  const end = (n: number) => n * tick;
  const close = (n: number) => end(n) + 12 * tick;
  const notice = (h: number) => Math.min(a.last, Math.ceil((h + 750) / tick));
  const grant = (h: number) => Math.min(a.last, Math.floor((h + 750) / tick));
  const K = notice(H),
    R = H + 6000,
    shift = R - H;
  let prior = -1,
    latest = -1;
  assert.deepEqual(
    e.outcomes,
    i.offers.map((row) =>
      row.notice < Math.min(row.expiry, end(K - 1)) &&
      row.accounted &&
      row.sealed &&
      row.ack >= close(K) &&
      row.ack < H + 5250 &&
      row.bytes <= 1024 * 1024
        ? "release"
        : "interrupt",
    ),
    "unverified release",
  );
  const cumulative = i.grants.map((g) => {
    if (g.kind === "grant" && g.epoch === epoch && g.sequence > prior && g.send < H) {
      prior = g.sequence;
      latest = Math.max(latest, grant(g.send));
    }
    return latest;
  });
  assert.deepEqual(e.cumulative, cumulative, "grant without authority");
  assert(
    H === close(D) &&
      intended === D + 14 &&
      sample === H + 75 &&
      sample >= end(intended - 1) &&
      sample < end(intended),
    "bad sample",
  );
  assert(
    x.K === K && K === D + 27 && z.oldGrant === grant(s.previousSend) && z.oldGrant < K,
    "common last tick",
  );
  assert(
    s.notice < Math.min(end(z.oldGrant), end(K - 1)) && s.mirrored && s.repeatEvery === tick,
    "notice missing or late",
  );
  assert.deepEqual(
    [x.KClose, x.stampClose, x.hostIngress, x.guestIngress],
    [close(K), close(intended), sample, sample + a.up],
    "first arrival",
  );
  assert.deepEqual(
    [x.R, x.resumeD, x.resolveStamp, x.openNext, x.resolveK, x.nextEpoch],
    [R, R, close(intended) + shift, end(K) + shift, close(K) + shift, epoch + 1],
    "displaced cadence",
  );
  assert(
    s.frozenCursor === D - 1 &&
      z.currentPicture === s.frozenCursor &&
      !z.force &&
      z.charges === 0 &&
      z.clock === "frozen" &&
      z.exposedOrders === 0 &&
      z.ordinaryThrough === K &&
      !z.editingAfterK,
    "frozen world",
  );
  assert(
    z.heldExpiry === i.motion.heldAt + 15 && z.releaseSealed === i.motion.release && !z.repeatPress,
    "held across gap",
  );
  assert(
    s.occupant.carry &&
      s.occupant.laterGap === D + 1 &&
      !s.occupant.emergency &&
      s.occupant.actor === "human",
    "occupied slot",
  );
  assert.deepEqual(
    e.seal,
    {
      phase: a.phase,
      epoch,
      incident: s.incident,
      warning: s.warning,
      D,
      cursor: s.frozenCursor,
      K,
      roster: s.roster,
      mask: s.liveMask,
      digests: s.seats.map((row) => row.digest),
      release: R,
    },
    "divergent seal",
  );
  assert(
    s.sealAt >= close(K) &&
      x.ackBefore === H + 5250 &&
      s.seats.length === 6 &&
      new Set(e.seal.digests).size === 6 &&
      s.seats.every(
        (r, n) =>
          r.seat === n + 1 &&
          r.verified &&
          r.gaps.length === 0 &&
          r.ack >= s.sealAt &&
          r.ack < x.ackBefore,
      ),
    "unsealed prefix",
  );
  assert(
    s.releaseSent >= Math.max(...s.seats.map((row) => row.ack)) && s.releaseSent + a.down <= R,
    "late release",
  );
  assert.equal(e.stamps.length, i.requests.length, "repeat disposition");
  for (const [j, req] of i.requests.entries()) {
    const seat = s.seats[req.seat - 1];
    const ingress = req.seat === a.host ? sample : sample + a.up;
    assert(
      req.binding === seat.generation &&
        req.sequence <= seat.highWater &&
        ingress < close(intended),
      "unknown commitment",
    );
    assert.deepEqual(
      e.stamps[j],
      {
        seat: req.seat,
        id: req.id,
        payload: req.payload,
        tick: intended,
        deadline: close(intended),
        ingress,
        custody: ingress,
        at: close(intended) + shift,
        final: "applied",
        delta: -req.price,
      },
      "custody or debit",
    );
    assert.equal(e.noStop[j], e.stamps[j].delta, "custody or debit");
  }
  assert.deepEqual(
    e.stale,
    { id: i.requests[1].id, at: x.resolveStamp, final: "target changed", delta: 0 },
    "stale spend",
  );
  for (const row of e.admission) {
    const offset = row.tick > K ? shift : 0;
    const result =
      row.epoch !== (offset ? epoch + 1 : epoch)
        ? "stale epoch"
        : row.sample < end(row.tick - 1) + offset || row.sample >= end(row.tick) + offset
          ? "closed"
          : row.arrival >= close(row.tick) + offset
            ? "late"
            : "accepted";
    assert.equal(row.result, result, "admission changed");
  }
  assert.deepEqual(
    e.interruption,
    { by: R, visible: true, disputedDelta: 0, substitute: false, trim: false, adjudicate: false },
    "unsafe interruption",
  );
  assert.deepEqual(
    e.lostRelease,
    { peer: "stopped", reconcile: e.stamps[1].id, finals: 1, trial: "failed" },
    "lost release retried",
  );
  assert(
    y.lateK === notice(l.lateH) && y.lateGrant === grant(l.lateH) && y.lateGrant === y.lateK - 1,
    "rounded notice down",
  );
  assert(
    y.linkedK === Math.min(l.tighterK, notice(l.linkedH)) && y.linkedR === R,
    "reset linked stop",
  );
  const duringReplay = (h: number) => Math.max(K, notice(h - shift));
  assert(
    y.secondK === duringReplay(l.secondH) && y.hazardK === duringReplay(close(l.hazardAt) + shift),
    "shifted prefix lost",
  );
  assert(
    y.through === l.runLast &&
      l.firstGlobal - 1 + notice(end(a.last)) === y.through &&
      y.afterLast === "settlement",
    "phase cap",
  );
  assert.deepEqual(
    y.finalSamples,
    l.phases.map((p) => p.count - 1),
    "phase cap",
  );
  assert(
    y.holdTicks === (new Set(l.initiators).size * shift) / tick &&
      y.holdTicks <= 12 * 60 &&
      y.seventh === "denied",
    "extra hold",
  );
  assert.deepEqual(
    e.bytes,
    {
      interactive: b.sections.reduce((sum, n) => sum + n) + b.page * b.pages,
      history: b.make[0] * b.make[1] + b.run[0] * b.run[1] + b.reserve,
      grantPerSecond: 24 * 2 * 5 * 60,
      noticePerSecond: 64 * 2 * 5 * 60,
      stopMax: 1024 * 1024,
    },
    "recovery overflow",
  );
  assert.deepEqual(
    k.invalid,
    { route: q.route, editable: true, reserved: 0, debit: 0, claim: 0, locked: false },
    "partial lock",
  );
  assert(
    k.travelOnly.requiresLock &&
      k.travelOnly.offer === null &&
      k.travelOnly.debit === 0 &&
      k.travelOnly.quote !== q.quote,
    "implicit lock",
  );
  assert.deepEqual(k.travelOnly.route, q.route, "implicit lock");
  assert(
    k.valid.reserved === q.cost &&
      k.valid.debit === 0 &&
      k.valid.private &&
      k.reveal.balance === q.purse - q.cost &&
      k.reveal.arrived &&
      k.reveal.won === (q.contestWinner === q.seat) &&
      k.repeatDebit === 0,
    "journey charged twice",
  );
  assert(
    k.sameRoom.locks === q.locked &&
      k.sameRoom.remaining === q.remaining &&
      k.newRoom.tick === 0 &&
      k.newRoom.locks === 0 &&
      k.newRoom.reserved === 0,
    "partial restore",
  );
  assert(
    b.registrationMs.every((t) => t < 30000) &&
      b.confirmMs.every((t) => t >= b.proposalMs && t < b.proposalMs + 20000),
    "late confirmation",
  );
  assert.deepEqual([v.seats, v.controls], [b.originalSeats, b.controls], "wrong replay seat");
  let common = "";
  for (const [n, id] of b.peerChains[0].entries()) {
    if (!b.peerChains.every((chain) => chain[n] === id)) break;
    common = id;
  }
  const [first, second] = b.branches;
  assert(
    first.parent === b.source &&
      first.start === common &&
      v.common === common &&
      v.branch === first.id &&
      v.epoch > epoch,
    "unverified start",
  );
  assert(
    second.parent === first.id &&
      v.nextSource === second.parent &&
      second.start === first.result &&
      second.start !== first.exclude &&
      v.restart === second.start &&
      v.head === second.id &&
      v.replayEffects === 0,
    "broken ancestry",
  );
  assert.equal(v.restoredArchive, b.priorArchive, "corrupt page");
}
const attacks: Attack[] = [
  [
    "stitch a lease hole",
    "unverified release",
    (p) => {
      p.expected.outcomes[2] = "release";
    },
  ],
  [
    "overflow by one byte",
    "unverified release",
    (p) => {
      p.expected.outcomes[6] = "release";
    },
  ],
  [
    "heartbeat as grant",
    "grant without authority",
    (p) => {
      p.expected.cumulative[2]++;
    },
  ],
  [
    "predicted renewal",
    "grant without authority",
    (p) => {
      p.expected.cumulative[3]++;
    },
  ],
  [
    "stale grant",
    "grant without authority",
    (p) => {
      p.expected.cumulative[4]++;
    },
  ],
  [
    "grant after H",
    "grant without authority",
    (p) => {
      p.expected.cumulative[6]++;
    },
  ],
  [
    "backdate both stamps",
    "bad sample",
    (p) => {
      p.input.aligned.sample--;
    },
  ],
  [
    "retreat to previous grant",
    "common last tick",
    (p) => {
      p.expected.aligned.K--;
    },
  ],
  [
    "missing last notice",
    "notice missing or late",
    (p) => {
      p.input.stop.mirrored = false;
    },
  ],
  [
    "notice at lease expiry",
    "notice missing or late",
    (p) => {
      p.input.stop.notice = 7300;
    },
  ],
  [
    "late guest arrival",
    "first arrival",
    (p) => {
      p.expected.aligned.guestIngress = p.expected.aligned.stampClose;
    },
  ],
  [
    "shift offered deadline",
    "first arrival",
    (p) => {
      p.expected.aligned.KClose += 6000;
    },
  ],
  [
    "restart D one tick late",
    "displaced cadence",
    (p) => {
      p.expected.aligned.resumeD += 50;
    },
  ],
  [
    "reopen K plus one early",
    "displaced cadence",
    (p) => {
      p.expected.aligned.openNext -= 50;
    },
  ],
  [
    "burst play through K",
    "displaced cadence",
    (p) => {
      p.expected.aligned.resolveK = p.expected.aligned.R;
    },
  ],
  [
    "apply force before D",
    "frozen world",
    (p) => {
      p.expected.stopped.force = true;
    },
  ],
  [
    "replay held press",
    "held across gap",
    (p) => {
      p.expected.stopped.repeatPress = true;
    },
  ],
  [
    "substitute after occupied D",
    "occupied slot",
    (p) => {
      p.input.stop.occupant.emergency = true;
    },
  ],
  [
    "conflicting digest",
    "divergent seal",
    (p) => {
      p.expected.seal.digests[4] = "stale";
    },
  ],
  [
    "colluding seats share digest",
    "unsealed prefix",
    (p) => {
      p.input.stop.seats[4].digest = "p6";
      p.expected.seal.digests[4] = "p6";
    },
  ],
  [
    "ack exactly at expiry",
    "unsealed prefix",
    (p) => {
      p.input.stop.seats[1].ack = p.expected.aligned.ackBefore;
    },
  ],
  [
    "missing adapter",
    "unsealed prefix",
    (p) => {
      p.input.stop.seats[3].verified = false;
    },
  ],
  [
    "seal before K closed",
    "unsealed prefix",
    (p) => {
      p.input.stop.sealAt--;
    },
  ],
  [
    "release at R without transit",
    "late release",
    (p) => {
      p.input.stop.releaseSent = p.expected.aligned.R;
    },
  ],
  [
    "repeat after control switch",
    "repeat disposition",
    (p) => {
      p.expected.stamps.push(p.expected.stamps[1]);
    },
  ],
  [
    "missing commitment",
    "unknown commitment",
    (p) => {
      p.input.stop.seats[1].highWater = 82;
    },
  ],
  [
    "pay at custody",
    "custody or debit",
    (p) => {
      p.expected.stamps[1].at = p.expected.stamps[1].ingress;
    },
  ],
  [
    "debit stale target",
    "stale spend",
    (p) => {
      p.expected.stale.delta = -1;
    },
  ],
  [
    "cutoff equality timely",
    "admission changed",
    (p) => {
      p.expected.admission[2].result = "accepted";
    },
  ],
  [
    "old epoch K plus one",
    "admission changed",
    (p) => {
      p.expected.admission[5].result = "accepted";
    },
  ],
  [
    "spend on interruption",
    "unsafe interruption",
    (p) => {
      p.expected.interruption.disputedDelta = -1;
    },
  ],
  [
    "repair lost release by rebid",
    "lost release retried",
    (p) => {
      p.expected.lostRelease.finals++;
    },
  ],
  [
    "roll late wake backward",
    "rounded notice down",
    (p) => {
      p.expected.boundaries.lateK--;
    },
  ],
  [
    "concurrent resync resets budget",
    "reset linked stop",
    (p) => {
      p.expected.boundaries.linkedR += 100;
    },
  ],
  [
    "forgot first displacement",
    "shifted prefix lost",
    (p) => {
      p.expected.boundaries.secondK = 180;
    },
  ],
  [
    "extra Run step",
    "phase cap",
    (p) => {
      p.expected.boundaries.through++;
    },
  ],
  [
    "seventh initiating seat",
    "extra hold",
    (p) => {
      p.expected.boundaries.seventh = "allowed";
    },
  ],
  [
    "omit history reserve",
    "recovery overflow",
    (p) => {
      p.input.recovery.reserve = 0;
    },
  ],
  [
    "reserve invalid offer",
    "partial lock",
    (p) => {
      p.expected.lock.invalid.reserved++;
    },
  ],
  [
    "Travel only sends",
    "implicit lock",
    (p) => {
      p.expected.lock.travelOnly.requiresLock = false;
    },
  ],
  [
    "refund later contested loss",
    "journey charged twice",
    (p) => {
      p.expected.lock.reveal.balance++;
    },
  ],
  [
    "reuse partial locks on new branch",
    "partial restore",
    (p) => {
      p.expected.lock.newRoom.locks = 2;
    },
  ],
  [
    "confirmation at cutoff",
    "late confirmation",
    (p) => {
      p.input.recovery.confirmMs[2]++;
    },
  ],
  [
    "host swaps seats",
    "wrong replay seat",
    (p) => {
      p.expected.replay.seats.reverse();
    },
  ],
  [
    "select longest chain",
    "unverified start",
    (p) => {
      p.expected.replay.common = "plus2";
    },
  ],
  [
    "recover rejected suffix",
    "broken ancestry",
    (p) => {
      p.input.recovery.branches[1].start = "plus2";
    },
  ],
  [
    "promote corrupt recap",
    "corrupt page",
    (p) => {
      p.expected.replay.restoredArchive = "v2";
    },
  ],
];

export const control = {
  packet: "C5.v1",
  owner: "Rooms",
  input,
  expected,
  refusals: attacks.map(([name, reason]) => ({ case: name, reason })),
};

export function verify(candidate: typeof control) {
  check(candidate);
  // Keep this particular worked example immutable as well as internally consistent.
  assert.deepEqual(candidate, control);
}

test("C5 Rooms control", () => verify(structuredClone(control)));
for (const [name, reason, damage] of attacks) {
  test(`C5 refuses ${name}`, () => {
    const candidate = structuredClone(control);
    damage(candidate);
    // Refuse on the semantic check alone, before matching the agreed example.
    assert.throws(() => check(candidate), {
      name: "AssertionError",
      message: new RegExp(`^${reason}(?:\\n|$)`),
    });
  });
}

test("C5 Rooms portable proposal", () => {
  const bytes = readFileSync(new URL("./proposal.json", import.meta.url));
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  assert.equal(bytes.length, Buffer.byteLength(text));
  assert(text.endsWith("\n") && !text.includes("\r"));
  verify(JSON.parse(text));
});
