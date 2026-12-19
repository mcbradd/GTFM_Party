import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const view = {
  match: 17,
  epoch: 2,
  phase: "Orders",
  phaseRevision: 3,
  seat: 3,
  binding: 6,
  owner: "human",
  maker: 1,
  role: "scout",
  goal: "Reach Runner Shed",
  clock: "running",
  lastTick: 899,
  inventory: { fares: 1 },
  public: { sealedMask: 0 },
  forecast: "Sail",
  threat: null,
  focus: "Lock",
  returnTo: "route",
  scrollKey: 2,
  device: "touch",
  held: [],
  inputRevision: 11,
};
const quote = { revision: 7, target: 21, binding: 6, price: 1 };
type Edge = {
  device: "touch" | "pad" | "keyboard" | "mouse";
  tick: number;
  switchOnAction: boolean;
  presented: typeof quote;
  current: typeof quote;
  fresh: boolean;
  pending: number | null;
};
const ready: Edge = {
  device: "pad",
  tick: 899,
  switchOnAction: false,
  presented: quote,
  current: quote,
  fresh: true,
  pending: null,
};
const input = {
  view,
  preview: {
    action: "Lock",
    quote,
    route: ["Windbreak", "Cracked Summit", "Runner Shed"],
    before: 1,
    step: 1,
    toll: 0,
    remaining: 0,
    contingency: "Workshop priority",
    default: "free route",
    optionalProse: false,
    visible: ["step", "total", "remaining", "clock", "target"],
  },
  edges: {
    navigateThenConfirm: ready,
    desktop: { ...ready, device: "keyboard", tick: 897 },
    switchDirect: { ...ready, switchOnAction: true },
    afterRelease: { ...ready, tick: 898 },
    stalePrice: { ...ready, current: { ...quote, price: 0 } },
    staleTarget: { ...ready, current: { ...quote, target: 22 } },
    staleBinding: { ...ready, current: { ...quote, binding: 7 } },
    staleRevision: { ...ready, current: { ...quote, revision: 8 } },
    held: { ...ready, fresh: false },
    expired: { ...ready, tick: 900 },
    repeat: { ...ready, device: "mouse", pending: 45, switchOnAction: true },
  } satisfies Record<string, Edge>,
  offer: { request: 45, deadlineUnits: 45600, ingressUnits: 45599, unitsPerTick: 50, transit: 12 },
  stamp: {
    unitsPerSecond: 3000,
    request: 44,
    tick: 134,
    sample: 6725,
    ingress: 6950,
    deadline: 7350,
    shift: 6000,
  },
  escape: {
    composing: true,
    revision: 11,
    exit: 12,
    open: 45,
    heldAtOpen: true,
    release: 46,
    fresh: 47,
    closeMissing: true,
    revoked: true,
    oldFocusRevision: 11,
  },
  replay: {
    hostSeat: 3,
    verifiedOriginalSeats: [1, 3],
    acceptedBy: [1, 3],
    common: "settled",
    epoch: 3,
  },
};
function action(edge: Edge) {
  if (edge.pending !== null) return "await original";
  if (edge.tick > view.lastTick) return "expired";
  if (edge.switchOnAction) return "confirm again";
  if (!edge.fresh) return "release first";
  for (const field of ["price", "target", "binding", "revision"] as const) {
    if (edge.current[field] !== edge.presented[field]) return `review ${field}`;
  }
  return "send";
}
const expected = {
  dispatch: Object.fromEntries(Object.entries(input.edges).map(([name, e]) => [name, action(e)])),
  chronology: { ready: 896, paint: 897, armedEdge: 899, executeTick: 899, acknowledgedRequest: 45 },
  repair: {
    invalid: {
      reason: "load hovering",
      editable: true,
      delta: 0,
      sealed: false,
      action: "replace load",
    },
    stale: {
      reason: "quote changed",
      editable: true,
      delta: 0,
      sealed: false,
      action: "review quote",
    },
    travelOnly: {
      offer: null,
      quote: 8,
      step: 1,
      total: 1,
      remaining: 0,
      locked: false,
      action: "Lock",
    },
  },
  travelOnlyConfirmation: { request: 46, quote: 8, event: "fresh Lock", delta: 0, claim: null },
  purchase: [
    { state: "pending", request: 45, private: true, reserved: 0, delta: 0 },
    { state: "locked", request: 45, private: true, reserved: 1, delta: 0 },
    {
      state: "paid",
      request: 45,
      mark: "Sail",
      reserved: 0,
      delta: -1,
      claim: "priority lost",
      action: "inspect winner",
    },
  ],
  publicBeforeReveal: { sealedMask: 4 },
  interruptedStamp: {
    request: 44,
    custody: "private",
    reserved: 0,
    delta: 0,
    action: "await original",
    resolution: 13350,
    final: "applied",
    stockDelta: -1,
    replayDelta: 0,
  },
  emergency: {
    exit: "preserve editor",
    staleRelease: "ignore",
    oldFocus: "ignore",
    closure: "unproved",
    held: "ignore",
    firstMovement: 47,
    require: "fresh press",
    unprovedForce: "suppress",
  },
  restored: { controller: "CPU", showChanges: true, action: "Resume", replayOldCues: false },
  replayed: { seat: 3, controls: [1, 3], epoch: 3, milestone: "settled", delta: 0 },
};
const refusals = [
  { case: "switch onto Lock at 899", reason: "confirm again" },
  { case: "held across 899", reason: "release first" },
  { case: "press at 900", reason: "expired" },
  { case: "pending duplicate", reason: "await original" },
  { case: "repriced", reason: "review price" },
  { case: "retargeted", reason: "review target" },
  { case: "rebound", reason: "review binding" },
  { case: "stale offer", reason: "quote changed" },
  { case: "invalid offer", reason: "load hovering" },
  { case: "missing closure", reason: "unproved" },
  { case: "held at emergency opening", reason: "fresh press" },
];
test("C6 control dispatches a fresh 899 edge only after an unchanged presented quote", () => {
  assert.deepEqual(expected.dispatch, {
    navigateThenConfirm: "send",
    desktop: "send",
    switchDirect: "confirm again",
    afterRelease: "send",
    stalePrice: "review price",
    staleTarget: "review target",
    staleBinding: "review binding",
    staleRevision: "review revision",
    held: "release first",
    expired: "expired",
    repeat: "await original",
  });
  assert.equal(
    input.offer.deadlineUnits,
    (view.lastTick + 1 + input.offer.transit) * input.offer.unitsPerTick,
  );
  assert(input.offer.ingressUnits < input.offer.deadlineUnits);
  assert.equal(expected.emergency.firstMovement, input.escape.fresh);
  assert(expected.emergency.firstMovement > input.escape.release);
});
test("C6 control keeps an invalid order editable and settles one original request", () => {
  const { repair, purchase, interruptedStamp, replayed } = expected;
  for (const attempt of [repair.invalid, repair.stale]) {
    assert(attempt.editable && !attempt.sealed);
    assert.equal(attempt.delta, 0);
  }
  assert.equal(repair.travelOnly.locked, false);
  assert.equal(repair.travelOnly.action, "Lock");
  assert.notEqual(repair.travelOnly.quote, quote.revision);
  assert.deepEqual(
    purchase.map((row) => row.request),
    [45, 45, 45],
  );
  assert.deepEqual(
    purchase.map((row) => row.delta),
    [0, 0, -1],
  );
  assert.deepEqual(expected.publicBeforeReveal, { sealedMask: 1 << (view.seat - 1) });
  assert.equal(interruptedStamp.resolution, input.stamp.deadline + input.stamp.shift);
  assert.equal(interruptedStamp.stockDelta + interruptedStamp.replayDelta, -1);
  assert.deepEqual(replayed.controls, input.replay.acceptedBy);
  assert.equal(replayed.milestone, input.replay.common);
});

test("C6 Session portable example matches every case and refusal", () => {
  const data = readFileSync(new URL("proposal.json", import.meta.url), "utf8");
  assert(!data.includes("\r") && data.endsWith("\n"));
  assert.deepEqual(JSON.parse(data), {
    packet: "C6.v1",
    owner: "Session",
    input,
    expected,
    refusals,
  });
});
