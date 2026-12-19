import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
  origin: 2219,
  runTicks: 2400,
  paths: [
    { up: 225, down: 225, error: 0 },
    { up: 90, down: 360, error: 135 },
    { up: 360, down: 90, error: -135 },
  ],
  // Sparse observations on a continuous stream. The prime precedes global tick zero.
  grants: [
    { kind: "grant", epoch: 7, seq: 1, send: -111250 },
    { kind: "grant", epoch: 7, seq: 2357, send: 6550 },
    { kind: "grant", epoch: 7, seq: 2357, send: 6550 },
    { kind: "grant", epoch: 7, seq: 2356, send: 6500 },
    { kind: "heartbeat", epoch: 7, seq: 2358, send: 6575 },
    { kind: "prediction", epoch: 7, seq: 2358, send: 6575 },
    { kind: "grant", epoch: 6, seq: 2358, send: 6575 },
    { kind: "grant", epoch: 7, seq: 2358, send: 6600 },
  ],
  wakes: [
    { H: 6600, fence: 180 },
    { H: 6601, fence: 180 },
    { H: 6600, fence: 145 },
    { H: 8800, fence: 180 },
  ],
  admissions: [
    { n: 146, sample: 7299, ingress: 7899, epoch: 7 },
    { n: 147, sample: 7349, ingress: 7949, epoch: 7 },
    { n: 147, sample: 7349, ingress: 7950, epoch: 7 },
    { n: 147, sample: 7350, ingress: 7500, epoch: 7 },
    { n: 148, sample: 7350, ingress: 7500, epoch: 7 },
    { n: 148, sample: 13350, ingress: 13575, epoch: 8 },
    { n: 148, sample: 13350, ingress: 13575, epoch: 7 },
    { n: 180, sample: 14999, ingress: 15599, epoch: 8 },
    { n: 181, sample: 15000, ingress: 15001, epoch: 8 },
  ],
  stop: {
    incident: 21,
    warning: 9,
    mask: 63,
    roster: "r6",
    cursor: 119,
    lease: 7300,
    notice: 6825,
    mirror: true,
    period: 50,
    sealed: 7950,
    releaseSent: 11850,
    stopBytes: 1048576,
    // Opaque, synthetic references to ordered private records, never a public projection.
    seats: [1, 2, 3, 4, 5, 6].map((seat) => ({
      seat,
      binding: 8,
      highWater: 90 + seat,
      digest: `private-${seat}`,
      accounted: true,
      seal: "s21",
      verified: true,
      ack: 11000 + seat,
    })),
  },
  trials: [
    "aligned",
    "notice at expiry",
    "hole",
    "missing ID",
    "diverged",
    "unsealed K",
    "late ack",
    "overflow",
    "lost release",
  ],
  stamps: [
    { seat: 1, id: 20, price: 1, revision: 2, current: 2, copies: 1 },
    { seat: 2, id: 21, price: 1, revision: 5, current: 5, copies: 2 },
  ],
  shifted: { linkedH: 6700, secondH: 12850, heldAt: 132, released: 7351, revision: 5 },
  restoration: {
    board: 4096,
    travel: 4096,
    field: 8192,
    pages: 24,
    pageBytes: 2048,
    historyReserve: 16384,
    liveBranch: "b",
    verified: ["root", "Count"],
    peers: [
      ["root", "Count", "x"],
      ["root", "Count", "y"],
    ],
    lastPage: "bad",
    seats: [1, 2],
    controls: ["keys", "pad"],
  },
  lock: {
    remaining: 31,
    route: [14, 9],
    balance: 3,
    price: 1,
    revisedQuote: 42,
    firstArrival: 1199,
    deadline: 1200,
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
  pathBounds: [
    { slack: 375, wire: 875 },
    { slack: 645, wire: 1145 },
    { slack: 105, wire: 605 },
  ],
  global: { D: 2339, K: 2366, last: 2399 },
  throughGlobal: [9, 2365, 2365, 2365, 2365, 2365, 2365, 2365],
  guestThroughGlobal: [9, 2365, 2365, 2365, 2365, 2365, 2365, 2365],
  limits: [
    { grant: 147, K: 147 },
    { grant: 147, K: 148 },
    { grant: 145, K: 145 },
    { grant: 180, K: 180 },
  ],
  admitted: [true, true, false, false, false, true, false, true, false],
  trials: [
    "resume",
    "interrupt",
    "interrupt",
    "interrupt",
    "interrupt",
    "interrupt",
    "interrupt",
    "interrupt",
    "peer stopped",
  ],
  interruption: { visibleBy: 12600, substitute: false, disputedDebit: 0, K: 147 },
  private: [
    { id: 20, custody: 6675, final: 13300, debits: 1 },
    { id: 21, custody: 6900, final: 13300, debits: 1 },
  ],
  stale: { id: 21, result: "target changed", debits: 0 },
  reconcile: { id: 21, extraDebits: 0 },
  motion: {
    restart: 12600,
    lastResume: 13950,
    nextOpen: 13350,
    heldExpires: 147,
    carry: false,
    revision: 6,
  },
  linked: { K: 147, R: 12600 },
  second: { K: 152, R: 18850 },
  capacity: {
    grants: 14400,
    notice: 38400,
    payload: 230400,
    live: 16384,
    interactive: 65536,
    history: 388864,
  },
  lock: {
    invalid: { route: [14, 9], editable: true, reserved: 0, debit: 0 },
    travelOnly: { quote: 42, offer: null, locked: false },
    sameRoom: { remaining: 31, private: true, reservation: 1, debit: 0 },
    newRoom: { remaining: 900, locks: 0 },
    beforeJourney: "replay sealed orders once",
    afterJourney: "retain paid arrival",
    contestedLoss: { balance: 2, refund: 0 },
    late: "refused",
  },
  restore: {
    checkpoint: "Count",
    parent: "b",
    epoch: 8,
    seats: [1, 2],
    controls: ["keys", "pad"],
    keepPriorPage: true,
    effects: 0,
  },
};
type Vector = { input: typeof input; expected: typeof expected };
function check({ input: i, expected: e }: Vector) {
  const { aligned: a, stop: s, origin, runTicks } = i;
  const { aligned: b } = e;
  const end = (n: number) => n * a.tick;
  const close = (n: number) => end(n + 12);
  const grant = (send: number) => Math.min(a.last, Math.floor((send + 750) / a.tick));
  const notice = (H: number) => Math.min(a.last, Math.ceil((H + 750) / a.tick));
  assert.deepEqual(
    e.pathBounds,
    i.paths.map(({ up, down, error }) => ({ slack: 600 - up + error, wire: 650 + error + down })),
    "inverted path",
  );
  assert.equal(a.H, close(a.D), "wrong fence");
  assert.deepEqual(
    e.global,
    { D: a.D + origin, K: notice(a.H) + origin, last: runTicks - 1 },
    "phase mapping",
  );
  assert.equal(a.last + origin, runTicks - 1, "phase cap");
  assert.equal(b.K, notice(a.H), "lost last tick");
  assert(a.sample >= end(a.intended - 1) && a.sample < end(a.intended), "wrong sample");
  assert.equal(b.hostIngress, a.sample, "host advantage");
  assert.equal(b.guestIngress, a.sample + a.up, "guest ingress");
  assert(
    b.hostIngress < b.stampClose &&
      b.guestIngress < b.stampClose &&
      b.stampClose === close(a.intended) &&
      b.KClose === close(b.K),
    "changed cutoff",
  );
  assert(
    b.ackBefore === a.H + 5250 && b.R === a.H + 6000 && b.nextEpoch === a.epoch + 1,
    "wrong restart",
  );
  const delta = b.R - a.H;
  assert(
    b.resumeD === close(a.D) + delta &&
      b.resolveStamp === close(a.intended) + delta &&
      b.openNext === end(b.K) + delta &&
      b.resolveK === close(b.K) + delta,
    "wrong cadence",
  );
  assert.equal(
    createHash("sha256")
      .update(JSON.stringify([a, b]))
      .digest("hex"),
    "83c30cdeb948c7083d87f138e61d195ddcbfd7b3e0950b18c5315a495c56c371",
    "Rooms trace drift",
  );

  assert(i.grants[0].send + a.down < end(-origin - 1), "late prime");
  let seq = 0,
    through = -1;
  for (const [index, g] of i.grants.entries()) {
    if (g.kind === "grant" && g.seq > seq && g.epoch === a.epoch && g.send < a.H) {
      seq = g.seq;
      through = Math.max(through, origin + grant(g.send));
    }
    assert.equal(e.throughGlobal[index], through, "host lease");
    assert.equal(e.guestThroughGlobal[index], through, "guest lease");
  }
  assert.equal(s.lease, end(through - origin), "lease mismatch");
  assert.deepEqual(
    e.limits,
    i.wakes.map(({ H, fence }) => ({
      grant: Math.min(grant(H), fence),
      K: Math.min(notice(H), fence),
    })),
    "notice rounding",
  );
  assert.deepEqual(
    e.admitted,
    i.admissions.map(({ n, sample, ingress, epoch }) => {
      const offset = n > b.K ? delta : 0;
      return (
        n <= a.last &&
        epoch === (n > b.K ? b.nextEpoch : a.epoch) &&
        sample >= end(n - 1) + offset &&
        sample < end(n) + offset &&
        ingress >= sample &&
        ingress < close(n) + offset
      );
    }),
    "ordinary admission",
  );

  assert(
    s.cursor === a.D - 1 &&
      s.period === a.tick &&
      s.mirror &&
      s.mask === 63 &&
      s.notice === a.H + a.down,
    "bad notice",
  );
  const outcome = (stop: typeof s, release = true) => {
    if (
      stop.notice >= Math.min(stop.lease, end(b.K - 1)) ||
      stop.sealed < b.KClose ||
      stop.stopBytes > 2 ** 20 ||
      stop.seats.length !== 6 ||
      new Set(stop.seats.map((x) => x.digest)).size !== 6 ||
      stop.seats.some(
        (x, n) =>
          x.seat !== n + 1 ||
          x.seal !== "s21" ||
          !x.accounted ||
          !x.verified ||
          x.ack < stop.sealed ||
          x.ack >= b.ackBefore ||
          x.ack > stop.releaseSent,
      ) ||
      stop.releaseSent + a.down > b.R
    )
      return "interrupt";
    return release ? "resume" : "peer stopped";
  };
  const fault = (patch: (v: typeof s) => void) => {
    const v = structuredClone(s);
    patch(v);
    return outcome(v);
  };
  assert.deepEqual(
    e.trials,
    [
      outcome(s),
      fault((v) => {
        v.notice = v.lease;
      }),
      fault((v) => {
        v.lease = v.notice - 1;
      }),
      fault((v) => {
        v.seats[1].accounted = false;
      }),
      fault((v) => {
        v.seats[3].seal = "other";
      }),
      fault((v) => {
        v.sealed--;
      }),
      fault((v) => {
        v.seats[5].ack = b.ackBefore;
      }),
      fault((v) => {
        v.stopBytes++;
      }),
      outcome(s, false),
    ],
    "common seal",
  );
  assert.deepEqual(
    e.interruption,
    { visibleBy: b.R, substitute: false, disputedDebit: 0, K: b.K },
    "unsafe interruption",
  );
  for (const [index, t] of i.stamps.entries()) {
    assert.deepEqual(
      e.private[index],
      {
        id: t.id,
        custody: t.seat === a.host ? b.hostIngress : b.guestIngress,
        final: b.resolveStamp,
        debits: t.revision === t.current ? t.price : 0,
      },
      "duplicate spend",
    );
  }
  assert.deepEqual(
    e.stale,
    { id: i.stamps[1].id, result: "target changed", debits: 0 },
    "stale target",
  );
  assert.deepEqual(e.reconcile, { id: i.stamps[1].id, extraDebits: 0 }, "retry debit");
  assert.deepEqual(
    e.motion,
    {
      restart: b.R,
      lastResume: b.resolveK,
      nextOpen: b.openNext,
      heldExpires: i.shifted.heldAt + 15,
      carry: false,
      revision: i.shifted.revision + 1,
    },
    "replayed motion",
  );
  assert.deepEqual(e.linked, { K: b.K, R: b.R }, "extended linked hold");
  assert.deepEqual(
    e.second,
    { K: Math.max(b.K, notice(i.shifted.secondH - delta)), R: i.shifted.secondH + 6000 },
    "lost displacement",
  );
  const { restoration: r, lock: l } = i;
  const live = r.board + r.travel + r.field;
  assert.deepEqual(
    e.capacity,
    {
      grants: 24 * 60 * 2 * 5,
      notice: 64 * 60 * 2 * 5,
      payload: 6 * 150 * 256,
      live,
      interactive: live + r.pages * r.pageBytes,
      history: 2160 * 48 + 2400 * 112 + r.historyReserve,
    },
    "recovery budget",
  );
  assert.deepEqual(
    e.lock.invalid,
    { route: l.route, editable: true, reserved: 0, debit: 0 },
    "partial lock",
  );
  assert.deepEqual(
    e.lock.travelOnly,
    { quote: l.revisedQuote, offer: null, locked: false },
    "implicit lock",
  );
  assert(
    l.firstArrival < l.deadline &&
      e.lock.sameRoom.remaining === l.remaining &&
      e.lock.sameRoom.private &&
      e.lock.sameRoom.reservation === l.price &&
      !e.lock.sameRoom.debit &&
      !e.lock.newRoom.locks &&
      e.lock.newRoom.remaining === 900 &&
      e.lock.late === "refused",
    "lock continuity",
  );
  assert(
    e.lock.beforeJourney === "replay sealed orders once" &&
      e.lock.afterJourney === "retain paid arrival" &&
      e.lock.contestedLoss.balance === l.balance - l.price &&
      !e.lock.contestedLoss.refund,
    "journey debit",
  );
  assert(
    r.peers.every((peer) => r.verified.every((id, n) => peer[n] === id)) &&
      e.restore.checkpoint === r.verified.at(-1) &&
      e.restore.parent === r.liveBranch &&
      e.restore.epoch === a.epoch + 1 &&
      e.restore.keepPriorPage &&
      !e.restore.effects,
    "branch continuity",
  );
  assert.deepEqual([e.restore.seats, e.restore.controls], [r.seats, r.controls], "seat swap");
}

const attacks: [string, string, (p: Vector) => void][] = [
  [
    "treat inversion as steady",
    "inverted path",
    (p) => {
      p.expected.pathBounds[2].slack = 375;
    },
  ],
  [
    "shortened Run",
    "phase cap",
    (p) => {
      p.input.aligned.last--;
    },
  ],
  [
    "trim K",
    "lost last tick",
    (p) => {
      p.expected.aligned.K--;
    },
  ],
  [
    "guest receipt as sample",
    "guest ingress",
    (p) => {
      p.expected.aligned.guestIngress -= 225;
    },
  ],
  [
    "give host more time",
    "changed cutoff",
    (p) => {
      p.expected.aligned.stampClose++;
    },
  ],
  [
    "burst resumed steps",
    "wrong cadence",
    (p) => {
      p.expected.aligned.resolveK -= 50;
    },
  ],
  [
    "prime at phase start",
    "late prime",
    (p) => {
      p.input.grants[0].send += 25;
    },
  ],
  [
    "regress on reordered grant",
    "guest lease",
    (p) => {
      p.expected.guestThroughGlobal[3]--;
    },
  ],
  [
    "heartbeat extends lease",
    "guest lease",
    (p) => {
      p.expected.guestThroughGlobal[4]++;
    },
  ],
  [
    "host predicts grant",
    "host lease",
    (p) => {
      p.expected.throughGlobal[5]++;
    },
  ],
  [
    "renew old epoch",
    "guest lease",
    (p) => {
      p.expected.guestThroughGlobal[6]++;
    },
  ],
  [
    "grant at stop",
    "host lease",
    (p) => {
      p.expected.throughGlobal[7]++;
    },
  ],
  [
    "round wake down",
    "notice rounding",
    (p) => {
      p.expected.limits[1].K--;
    },
  ],
  [
    "undo tighter fence",
    "notice rounding",
    (p) => {
      p.expected.limits[2].K++;
    },
  ],
  [
    "admit equality",
    "ordinary admission",
    (p) => {
      p.expected.admitted[2] = true;
    },
  ],
  [
    "sample after K",
    "ordinary admission",
    (p) => {
      p.expected.admitted[3] = true;
    },
  ],
  [
    "old epoch after restart",
    "ordinary admission",
    (p) => {
      p.expected.admitted[6] = true;
    },
  ],
  [
    "extra tick",
    "ordinary admission",
    (p) => {
      p.expected.admitted[8] = true;
    },
  ],
  [
    "omit mirror",
    "bad notice",
    (p) => {
      p.input.stop.mirror = false;
    },
  ],
  [
    "stitch over hole",
    "common seal",
    (p) => {
      p.expected.trials[2] = "resume";
    },
  ],
  [
    "unsealed K",
    "common seal",
    (p) => {
      p.expected.trials[5] = "resume";
    },
  ],
  [
    "ack at deadline",
    "common seal",
    (p) => {
      p.input.stop.seats[1].ack = 11850;
    },
  ],
  [
    "contradictory seals",
    "common seal",
    (p) => {
      p.input.stop.seats[1].seal = "s22";
    },
  ],
  [
    "two seats share digest",
    "common seal",
    (p) => {
      p.input.stop.seats[1].digest = "private-1";
    },
  ],
  [
    "overflow by one byte",
    "common seal",
    (p) => {
      p.input.stop.stopBytes++;
    },
  ],
  [
    "lost release restarts",
    "common seal",
    (p) => {
      p.expected.trials[8] = "resume";
    },
  ],
  [
    "guess vacancy",
    "unsafe interruption",
    (p) => {
      p.expected.interruption.substitute = true;
    },
  ],
  [
    "charge both copies",
    "duplicate spend",
    (p) => {
      p.expected.private[1].debits++;
    },
  ],
  [
    "stale stamp billed",
    "stale target",
    (p) => {
      p.expected.stale.debits++;
    },
  ],
  [
    "charge on reconcile",
    "retry debit",
    (p) => {
      p.expected.reconcile.extraDebits++;
    },
  ],
  [
    "motion one tick early",
    "replayed motion",
    (p) => {
      p.expected.motion.nextOpen -= 50;
    },
  ],
  [
    "reset second mask",
    "extended linked hold",
    (p) => {
      p.expected.linked.R += 100;
    },
  ],
  [
    "forget shifted schedule",
    "lost displacement",
    (p) => {
      p.expected.second.K = 180;
    },
  ],
  [
    "drop history reserve",
    "recovery budget",
    (p) => {
      p.input.restoration.historyReserve = 0;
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
    "travel alone commits",
    "implicit lock",
    (p) => {
      p.expected.lock.travelOnly.locked = true;
    },
  ],
  [
    "publish private reservation",
    "lock continuity",
    (p) => {
      p.expected.lock.sameRoom.private = false;
    },
  ],
  [
    "preserve locks on fork",
    "lock continuity",
    (p) => {
      p.expected.lock.newRoom.locks++;
    },
  ],
  [
    "refund contested loss",
    "journey debit",
    (p) => {
      p.expected.lock.contestedLoss.refund++;
    },
  ],
  [
    "promote corrupt page",
    "branch continuity",
    (p) => {
      p.expected.restore.keepPriorPage = false;
    },
  ],
  [
    "advance one peer only",
    "branch continuity",
    (p) => {
      p.expected.restore.checkpoint = "x";
    },
  ],
  [
    "exchange seats",
    "seat swap",
    (p) => {
      p.expected.restore.seats.reverse();
    },
  ],
];
export const control = {
  packet: "C5.v1",
  owner: "Wire",
  input,
  expected,
  refusals: attacks.map(([name, reason]) => ({ case: name, reason })),
};

export function verify(vector: typeof control) {
  check(vector);
  assert.deepEqual(vector, control);
}

test("C5 Wire control", () => verify(structuredClone(control)));
for (const [name, reason, damage] of attacks) {
  test(`C5 Wire rejects ${name}`, () => {
    const sample = structuredClone(control);
    damage(sample);
    assert.throws(() => check(sample), {
      name: "AssertionError",
      message: new RegExp(`^${reason}(?:\\n|$)`),
    });
  });
}
test("C5 Wire portable proposal", () => {
  const bytes = readFileSync(new URL("./proposal.json", import.meta.url));
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  assert.equal(Buffer.byteLength(text), bytes.length);
  assert(text.endsWith("\n") && !text.includes("\r"));
  verify(JSON.parse(text));
});
