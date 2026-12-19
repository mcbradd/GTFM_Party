import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const input = {
  view: {
    match: "m6",
    epoch: 7,
    phase: "Orders",
    phaseRevision: 5,
    seat: 2,
    role: "scout",
    binding: 8,
    action: "Lock",
    focus: "lock-trip",
    target: 44,
    generation: 3,
    snapshot: 9,
    quote: 41,
    route: [14, 9],
    offer: "Workshop",
    cost: 1,
    purse: 3,
    finalTick: 899,
    optionalProse: false,
  },
  changes: [
    { from: "pad", to: "touch", gesture: "Lock", changed: "none", presented: true, held: false },
    { from: "pad", to: "keys", gesture: "navigate", changed: "none", presented: true, held: false },
    { from: "mouse", to: "keys", gesture: "Lock", changed: "none", presented: true, held: false },
    {
      from: "keys",
      to: "pad",
      gesture: "navigate",
      changed: "price",
      presented: false,
      held: false,
    },
    {
      from: "keys",
      to: "touch",
      gesture: "navigate",
      changed: "target",
      presented: false,
      held: false,
    },
    {
      from: "touch",
      to: "keys",
      gesture: "navigate",
      changed: "binding",
      presented: false,
      held: false,
    },
    { from: "keys", to: "pad", gesture: "navigate", changed: "none", presented: true, held: true },
  ],
  offer: {
    failed: "receiver witness missing",
    stale: "quote changed",
    nextQuote: 42,
    validRequest: 20,
    winner: 4,
  },
  // Independent final-tick takes, in thirds of a millisecond from Orders start.
  lock: {
    sample: 44975,
    ingress: 45200,
    ruling: 45600,
    reply: 45825,
    paint: 45850,
    instrument: "pad",
    loss: "unplug",
    newInstrument: "touch",
    beforeRevision: 2,
    afterRevision: 3,
  },
  stamp: {
    id: 21,
    tick: 134,
    sample: 6675,
    ingress: 6900,
    receipt: 7125,
    firstPaint: 7150,
    due: 7300,
    H: 6600,
    R: 12600,
    wire: 13525,
    paint: 13550,
    price: 1,
  },
  warning: {
    compose: true,
    exit: 41,
    revoked: 42,
    closing: 42,
    lastOrdinary: 147,
    release: 148,
    heldAtOpen: true,
    O: 45,
    letGo: 46,
    fresh: 54,
    S: 90,
  },
  replay: {
    source: "a",
    host: 3,
    original: [1, 2, 3],
    seats: [1, 2, 3],
    accepted: ["keys", "touch", "pad"],
    branches: [
      ["Orders", "reveal", "Journey"],
      ["Orders", "reveal"],
      ["Orders", "reveal", "Journey"],
    ],
    approvals: [1, 2, 3],
    newEpoch: 8,
  },
};

const expected = {
  essentials: {
    seat: 2,
    role: "scout",
    action: "Lock",
    focus: "lock-trip",
    target: 44,
    quote: 41,
    route: [14, 9],
    cost: 1,
    offer: "Workshop",
    lastTick: 899,
    clock: "running",
    fallback: "free default",
    public: ["sealed status"],
  },
  guards: ["Confirm again", "send once", "send once", "review", "review", "review", "release"],
  refused: {
    reasons: ["receiver witness missing", "quote changed"],
    editable: [14, 9],
    delta: 0,
    locked: false,
    reservation: 0,
    claim: false,
    focus: "lock-trip",
    recovery: "Travel only",
  },
  travelOnly: {
    quote: 42,
    route: [14, 9],
    cost: 1,
    offer: null,
    localDraft: true,
    requires: "fresh Lock",
    sent: 0,
  },
  pending: {
    id: 20,
    seat: 2,
    binding: 8,
    scheme: "touch",
    state: "Sent · awaiting receipt",
    cost: 1,
    clock: 899,
    sendCount: 1,
    focus: "lock-trip",
    competingEnabled: false,
    otherControls: true,
  },
  locked: {
    id: 20,
    state: "locked",
    reservation: 1,
    delta: 0,
    deadline: 45600,
    deviceWire: 850,
    devicePaint: 875,
  },
  paid: {
    id: 20,
    state: "paid",
    balance: 2,
    settlements: 1,
    arrived: true,
    offerWon: false,
    retry: "same receipt",
  },
  expired: { freshActions: 0, draftSubmitted: false, cost: 0, recovery: "free default" },
  stamp: {
    id: 21,
    tick: 134,
    private: true,
    states: ["Sent · awaiting receipt", "Received · waits for play", "applied"],
    custodyPaint: 475,
    custodyDelta: 0,
    at: 13300,
    grossPaint: 6875,
    adjustedPaint: 875,
    delta: -1,
    finals: 1,
  },
  interrupted: {
    id: 21,
    visibleBy: 12600,
    state: "interrupted",
    delta: 0,
    substitute: false,
    recovery: "reconcile original request",
  },
  danger: {
    composing: false,
    focus: "escape",
    staleSubmit: false,
    staleRelease: false,
    atClose: "revoked",
    missingClosure: "stop",
    queued: false,
    moveAt: 54,
  },
  replay: {
    state: "replayed",
    source: "a",
    host: 3,
    seat: 2,
    control: "touch",
    humans: [1, 2, 3],
    cpu: [4, 5, 6],
    common: "reveal",
    epoch: 8,
    route: "sealed",
    priorDebitRepeated: false,
  },
};
type Body = { input: typeof input; expected: typeof expected };
type Attack = [string, string, (body: Body) => void];

function check({ input: i, expected: e }: Body) {
  const { view: v, offer: o, lock: l, stamp: s, warning: w, replay: r } = i;
  const {
    refused: f,
    travelOnly: t,
    pending: p,
    locked: k,
    paid,
    stamp: m,
    interrupted: u,
    danger: d,
    replay: a,
  } = e;
  assert.deepEqual(
    e.essentials,
    {
      seat: v.seat,
      role: v.role,
      action: v.action,
      focus: v.focus,
      target: v.target,
      quote: v.quote,
      route: v.route,
      cost: v.cost,
      offer: v.offer,
      lastTick: v.finalTick,
      clock: "running",
      fallback: "free default",
      public: ["sealed status"],
    },
    "missing decision or leaked draft",
  );
  const scheme = (name: string) => (["mouse", "keys"].includes(name) ? "desktop" : name);
  assert.deepEqual(
    e.guards,
    i.changes.map((c) => {
      if (c.held) return "release";
      if (c.changed !== "none" || !c.presented) return "review";
      if (c.gesture === v.action && scheme(c.from) !== scheme(c.to)) return "Confirm again";
      return "send once";
    }),
    "unsafe confirmation",
  );
  assert.deepEqual(
    f,
    {
      reasons: [o.failed, o.stale],
      editable: v.route,
      delta: 0,
      locked: false,
      reservation: 0,
      claim: false,
      focus: v.focus,
      recovery: "Travel only",
    },
    "atomic refusal",
  );
  assert.deepEqual(
    t,
    {
      quote: o.nextQuote,
      route: v.route,
      cost: v.cost,
      offer: null,
      localDraft: true,
      requires: "fresh Lock",
      sent: 0,
    },
    "rebid required",
  );
  assert(t.quote !== v.quote, "rebid required");
  assert(
    l.afterRevision > l.beforeRevision &&
      p.id === o.validRequest &&
      p.binding === v.binding &&
      p.seat === v.seat &&
      p.scheme === l.newInstrument &&
      p.sendCount === 1 &&
      p.clock === v.finalTick &&
      p.cost === v.cost &&
      p.focus === v.focus &&
      !p.competingEnabled &&
      p.otherControls,
    "pending changed",
  );
  const end = (v.finalTick + 1) * 50;
  assert(
    l.sample >= end - 50 &&
      l.sample < end &&
      l.ingress < end + 600 &&
      l.ruling === end + 600 &&
      k.deadline === l.ruling &&
      k.deviceWire === l.reply - l.sample &&
      k.devicePaint === l.paint - l.sample &&
      l.paint >= l.reply &&
      l.reply >= l.ruling,
    "Lock clock",
  );
  assert(
    k.id === p.id && k.state === "locked" && k.reservation === v.cost && k.delta === 0,
    "early charge",
  );
  assert(
    paid.id === k.id &&
      paid.balance === v.purse - k.reservation &&
      paid.state === "paid" &&
      paid.settlements === 1 &&
      paid.arrived &&
      paid.offerWon === (o.winner === v.seat) &&
      paid.retry === "same receipt",
    "lost trip or repeat spend",
  );
  assert(
    e.expired.freshActions === 0 &&
      !e.expired.draftSubmitted &&
      e.expired.cost === 0 &&
      e.expired.recovery === e.essentials.fallback,
    "late commitment",
  );
  assert(
    m.private &&
      m.id === s.id &&
      m.tick === s.tick &&
      s.ingress < s.due &&
      s.receipt >= s.ingress &&
      s.firstPaint >= s.receipt &&
      m.custodyPaint === s.firstPaint - s.sample &&
      m.custodyDelta === 0,
    "false custody",
  );
  const shift = s.R - s.H;
  assert(
    m.at === s.due + shift &&
      s.wire >= m.at &&
      s.paint >= s.wire &&
      m.grossPaint === s.paint - s.sample &&
      m.grossPaint <= 39000 &&
      m.adjustedPaint === m.grossPaint - shift &&
      m.finals === 1 &&
      m.delta === -s.price,
    "wrong stamp timing",
  );
  assert.deepEqual(
    u,
    {
      id: s.id,
      visibleBy: s.R,
      state: "interrupted",
      delta: 0,
      substitute: false,
      recovery: "reconcile original request",
    },
    "disputed purchase",
  );
  assert(
    w.compose &&
      w.exit < w.closing &&
      !d.composing &&
      d.focus === "escape" &&
      !d.staleSubmit &&
      !d.staleRelease &&
      w.release > w.lastOrdinary &&
      w.revoked <= w.closing &&
      d.atClose === "revoked" &&
      d.missingClosure === "stop",
    "lost revocation",
  );
  assert(
    w.heldAtOpen &&
      !d.queued &&
      w.letGo > w.O &&
      w.fresh > w.letGo &&
      w.fresh <= w.S &&
      d.moveAt === w.fresh,
    "inherited movement",
  );
  assert.deepEqual(r.seats, r.original, "unproved seat");
  assert.deepEqual(r.approvals, r.seats, "unproved seat");
  assert.deepEqual(a.humans, r.seats, "unproved seat");
  assert(
    a.host === r.host && a.seat === v.seat && a.control === r.accepted[r.seats.indexOf(v.seat)],
    "wrong control",
  );
  assert.deepEqual(
    a.cpu,
    [1, 2, 3, 4, 5, 6].filter((seat) => !r.seats.includes(seat)),
    "unproved seat",
  );
  let common = "";
  for (const [index, id] of r.branches[0].entries()) {
    if (!r.branches.every((chain) => chain[index] === id)) break;
    common = id;
  }
  assert(
    a.common === common &&
      a.source === r.source &&
      a.epoch === r.newEpoch &&
      a.epoch > v.epoch &&
      a.state === "replayed" &&
      a.route === "sealed" &&
      !a.priorDebitRepeated,
    "wrong replay",
  );
}

const attacks: Attack[] = [
  [
    "hide cost with prose",
    "missing decision or leaked draft",
    (p) => {
      p.expected.essentials.cost = 0;
    },
  ],
  [
    "publish local draft",
    "missing decision or leaked draft",
    (p) => {
      p.expected.essentials.public.push("draft");
    },
  ],
  [
    "switch directly onto Lock",
    "unsafe confirmation",
    (p) => {
      p.expected.guards[0] = "send once";
    },
  ],
  [
    "guard twice after navigation",
    "unsafe confirmation",
    (p) => {
      p.expected.guards[1] = "Confirm again";
    },
  ],
  [
    "price changed after paint",
    "unsafe confirmation",
    (p) => {
      p.expected.guards[3] = "send once";
    },
  ],
  [
    "stale offer reserved",
    "atomic refusal",
    (p) => {
      p.expected.refused.reservation++;
    },
  ],
  [
    "displaced focus",
    "atomic refusal",
    (p) => {
      p.expected.refused.focus = "other-trip";
    },
  ],
  [
    "Travel only committed",
    "rebid required",
    (p) => {
      p.expected.travelOnly.sent++;
    },
  ],
  [
    "pending ID replaced",
    "pending changed",
    (p) => {
      p.expected.pending.id++;
    },
  ],
  [
    "unplug resubmits",
    "pending changed",
    (p) => {
      p.expected.pending.sendCount++;
    },
  ],
  [
    "ingress at close",
    "Lock clock",
    (p) => {
      p.input.lock.ingress = p.input.lock.ruling;
    },
  ],
  [
    "discount Lock latency",
    "Lock clock",
    (p) => {
      p.expected.locked.devicePaint--;
    },
  ],
  [
    "charge at lock",
    "early charge",
    (p) => {
      p.expected.locked.delta = -1;
    },
  ],
  [
    "cancel contested trip",
    "lost trip or repeat spend",
    (p) => {
      p.expected.paid.arrived = false;
    },
  ],
  [
    "commit at timeout",
    "late commitment",
    (p) => {
      p.expected.expired.freshActions++;
    },
  ],
  [
    "custody as payment",
    "false custody",
    (p) => {
      p.expected.stamp.custodyDelta = -1;
    },
  ],
  [
    "defer twice",
    "wrong stamp timing",
    (p) => {
      p.expected.stamp.adjustedPaint -= 6000;
    },
  ],
  [
    "replace disputed purchase",
    "disputed purchase",
    (p) => {
      p.expected.interrupted.substitute = true;
    },
  ],
  [
    "late composition submit",
    "lost revocation",
    (p) => {
      p.expected.danger.staleSubmit = true;
    },
  ],
  [
    "ignore tied revocation",
    "lost revocation",
    (p) => {
      p.expected.danger.atClose = "closed";
    },
  ],
  [
    "held emergency opening",
    "inherited movement",
    (p) => {
      p.expected.danger.queued = true;
    },
  ],
  [
    "missing agreement",
    "unproved seat",
    (p) => {
      p.input.replay.approvals.pop();
    },
  ],
  [
    "borrow controller",
    "wrong control",
    (p) => {
      p.expected.replay.control = "pad";
    },
  ],
  [
    "higher local record",
    "wrong replay",
    (p) => {
      p.expected.replay.common = "Journey";
    },
  ],
];

export const control = {
  packet: "C6.v1",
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

test("C6 Rooms control", () => verify(structuredClone(control)));
for (const [name, reason, damage] of attacks) {
  test(`C6 refuses ${name}`, () => {
    const candidate = structuredClone(control);
    damage(candidate);
    // Refuse on the semantic check alone, before matching the agreed example.
    assert.throws(() => check(candidate), {
      name: "AssertionError",
      message: new RegExp(`^${reason}(?:\\n|$)`),
    });
  });
}

test("C6 Rooms portable proposal", () => {
  const bytes = readFileSync(new URL("./proposal.json", import.meta.url));
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  assert.equal(bytes.length, Buffer.byteLength(text));
  assert(text.endsWith("\n") && !text.includes("\r"));
  verify(JSON.parse(text));
});
