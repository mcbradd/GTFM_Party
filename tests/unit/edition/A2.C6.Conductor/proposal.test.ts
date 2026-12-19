import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

function read() {
  const bytes = readFileSync(new URL("proposal.json", import.meta.url));
  const value = JSON.parse(bytes.toString("utf8"));
  assert.deepEqual(bytes, Buffer.from(bytes.toString("utf8")));
  assert(!bytes.includes(13) && bytes.at(-1) === 10 && bytes[0] === 123);
  console.log("C6.Conductor sha256", createHash("sha256").update(bytes).digest("hex"));
  assert.deepEqual(Object.keys(value), ["packet", "owner", "input", "expected", "refusals"]);
  assert.equal(value.packet, "C6.v1");
  assert.equal(value.owner, "Conductor");
  return value;
}

type Edge = {
  withdraw: number;
  direct: number;
  confirmed: number;
  pendingSwitch: number;
  replay: number;
};
function onePurchase(actions: Edge) {
  assert.equal(actions.withdraw, 0, "Travel only must never dispatch Lock");
  assert.deepEqual(actions, { withdraw: 0, direct: 0, confirmed: 1, pendingSwitch: 0, replay: 0 });
}
test("C6 control refuses an implicit purchase on withdrawal", () => {
  const actions = { withdraw: 0, direct: 0, confirmed: 1, pendingSwitch: 0, replay: 0 };
  const mutant = { ...actions, withdraw: 1 };
  assert.throws(() => onePurchase(mutant), /Travel only/);
  onePurchase(process.env.B24_RED === "C6" ? mutant : actions);
});

test("C6 restore a readable choice and wait for a fresh edge on the exact terms", () => {
  const { input: i, expected: e } = read();
  assert.deepEqual(Object.keys(i), ["view", "preview", "edges", "pending", "warning", "lobby"]);
  assert.deepEqual(Object.keys(e), [
    "refused",
    "travelOnly",
    "actions",
    "direct",
    "navigated",
    "review",
    "outcomes",
    "run",
    "emergency",
    "replayed",
  ]);
  assert.deepEqual(i.view, {
    match: 21,
    epoch: 3,
    phase: "Orders",
    revision: 7,
    seat: 4,
    binding: 6,
    maker: 1,
    role: "scout",
    owner: "human",
    goal: "Reach Runner Shed",
    clock: "running",
    lastTick: 899,
    device: "touch",
    focus: "Lock",
    optionalProse: false,
  });
  assert.deepEqual(i.preview, {
    quote: 80,
    route: ["S.b", "S.l", "S.w"],
    receiver: 8,
    price: 1,
    before: 1,
    after: 0,
    mark: "Sail",
    risk: "Rival can win the Workshop",
    expires: 900,
    default: ["S.b", "S.l", 0, "Leaf", "claim flag"],
  });
  assert.deepEqual(e.refused, {
    reasons: ["unsupported", "target changed"],
    retain: [i.preview.route, "private draft"],
    reserve: 0,
    spent: 0,
    sealed: false,
    votes: 0,
    claims: 0,
    actions: ["Edit load", "Travel only"],
  });
  assert.deepEqual(e.travelOnly, {
    quote: 81,
    route: i.preview.route,
    accessibleName: "Lock Runner Shed, 1 Fare, 0 left, Sail, no offer",
    flag: false,
    offer: null,
    spent: 0,
    privateDraft: "retained",
    requires: "fresh Lock",
  });
  onePurchase(e.actions);
  assert.deepEqual(i.edges, {
    direct: ["South", 899],
    navigate: ["pad focus Lock", 897],
    paint: 898,
    fresh: ["South", 899],
    quote: 81,
  });
  assert.deepEqual(e.direct, ["Confirm again", "consume release", "timeout", i.preview.default]);
  assert.deepEqual(e.navigated, {
    ready: 897,
    paint: 898,
    armedEdge: 899,
    dispatch: [42, 899],
    authorityEndMs: 15200,
    ackMs: 15275,
    inputRevision: 2,
  });
  assert(e.navigated.paint < e.navigated.armedEdge);
  assert.deepEqual(e.review, {
    changes: ["price", "target", "binding"],
    oldPress: "reject",
    rearm: ["release", "paint current quote", "fresh confirmation"],
  });
});

test("C6 reconcile pending and replay from seat proof without exposing work", () => {
  const { input: i, expected: e } = read();
  assert.deepEqual(i.pending, {
    id: 42,
    firstSampleMs: 14990,
    device: "keyboard",
    interrupt: "guest disconnect",
    return: "Resume",
  });
  const ack = e.navigated.ackMs - i.pending.firstSampleMs;
  assert.deepEqual(e.outcomes, {
    privatePending: [42, "Received", 1, 0, 0, "Status"],
    grossMs: [150, 160, ack, 300],
    lockDeductionMs: 0,
    publicOrders: { sealed: [1, 4] },
    locked: [42, 4, "human", 1, 1, 0, "Inspect"],
    paid: [42, -1, "Sail", "no offer"],
    competing: [43, -1, "Sail", "seat 1 wins by priority", "Inspect"],
    cpuLock: [4, "CPU", "Resume", "Inspect"],
    finalCount: 1,
    retry: "return same receipt",
  });
  assert.deepEqual(e.run, {
    id: 44,
    privateCustody: [0, 0],
    sampleAfterStopMs: 25,
    displacementMs: 2000,
    grossMs: 2300,
    adjustedFinalMs: 300,
    applied: [44, -1],
    onInterruption: ["reconcile original", 44],
    duplicateSpends: 0,
  });
  assert.deepEqual(i.lobby, {
    host: 3,
    originalSeats: [3, 4],
    proved: [3, 4],
    proposal: 71,
    confirmedBy: [3, 4],
    common: "settled Journey",
    newMatch: 22,
  });
  assert.deepEqual(e.replayed, {
    seat: 4,
    host: 3,
    proposal: 71,
    accepted: [3, 4],
    record: i.lobby.common,
    action: "Review landing",
    newDebit: 0,
    newVote: 0,
  });
});

test("C6 focus loss does not transfer a composing gesture or invent a vacant slot", () => {
  const { input: i, expected: e, refusals } = read();
  assert.deepEqual(i.warning, {
    phase: "Run",
    incident: 9,
    composing: true,
    focus: "editor",
    vacant: true,
    heldAtOpen: "Jump",
    wallHz: 60,
    U: 15,
    O: 45,
    S: 90,
    R: 120,
    release: 48,
    fresh: 54,
  });
  assert.deepEqual(e.emergency, {
    exit: "Back to play",
    focus: "movement",
    draft: "local review",
    lateCallbacks: "discard",
    revoked: "block force",
    missingClosure: "stop and verify",
    displacedFocus: "restore legal target",
    heldDispatch: 0,
    lateRelease: "cleanup only",
    freshMovement: ["Jump", 54],
    executeAt: 120,
    spend: 0,
  });
  const { U, O, S, R, release, fresh } = i.warning;
  assert(O - U >= 30 && S - O >= 30 && release > O && fresh > release && fresh <= S && R >= U + 60);
  assert.deepEqual(refusals, [
    { case: "Travel only submits", reason: "fresh Lock required" },
    { case: "direct South at 899", reason: "guard once" },
    { case: "price target or binding changed", reason: "review again" },
    { case: "pending ID on device change", reason: "no duplicate" },
    { case: "hidden cost", reason: "incomplete presentation" },
    { case: "late IME release", reason: "editor fenced" },
    { case: "missing closure", reason: "no proved vacancy" },
    { case: "held Jump at opening", reason: "release first" },
    { case: "unconfirmed lobby", reason: "preserve archive" },
  ]);
});
