import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { example } from "../../../../scripts/edition/cases/A2.C6.Layout/example.ts";

type Proposal = typeof example;
function verify(p: Proposal) {
  const { input: i, expected: e } = p;
  assert.equal(
    i.layout.heightCss - i.layout.topCss - i.layout.bottomCss - i.layout.quoteCss,
    e.layout.routeCss,
  );
  assert.equal(9 * i.layout.minTargetCss + 8 * i.layout.gapCss, e.layout.nineTargetsCss);
  assert.equal(e.transitions.length, 16);
  for (const t of e.transitions) {
    const same = t.from === t.to || [t.from, t.to].every((x) => ["keys", "mouse"].includes(x));
    assert.equal(t.direct, same ? "send once" : "Confirm again");
    assert.equal(t.navigateThenFresh, "send once");
    assert.equal(t.pendingId, i.custody.request);
  }
  for (const s of i.switchTrace) {
    assert.deepEqual(s.terms.route, i.quote.route);
    assert.equal(s.terms.priceFare, 1);
    assert.equal(s.terms.deadline, 899);
  }
  assert.equal(i.switchTrace.filter((s) => s.event === "send 31").length, 1);
  assert.deepEqual(
    e.settlements.map((s) => s.spent),
    [0, 0, 1, 1],
    "debit once at reveal",
  );
  assert.deepEqual(
    e.settlements.map((s) => s.reserved),
    [0, 1, 0, 0],
  );
  assert(e.invalidOffers.every((s) => s.editable && !s.spent && !s.reserved && !s.claim));
  assert(!e.travelOnly.locked && e.travelOnly.offer === null);
  assert.equal(e.exit.movementOnExit + e.exit.submitted, 0);
  const { O, U, S, R } = i.alarm;
  assert(O - U >= 30 && S - O >= 30);
  assert.deepEqual(
    e.stop.pressTicks.map((t) => t >= O && t <= S),
    e.stop.admitted,
  );
  assert.equal(e.stop.execute, R);
  assert.equal(e.interruption.orderFinal.id, i.custody.request);
  assert.equal(e.interruption.lockClockDeduction, 0);
  assert.equal(e.interruption.runStamp.replayedDebits, 0);
  assert.deepEqual(
    e.invalidates.map((v) => v.change),
    ["price", "target", "binding"],
  );
  assert.deepEqual(
    i.switchTrace.slice(3, 8).map((v) => v.event),
    ["ready neutral", "navigate to Lock", "paint quote 7", "fresh South armed", "send 31"],
  );
  assert.deepEqual(
    i.switchTrace.slice(-3).map((v) => v.device),
    ["none", "touch", "touch"],
  );
  assert.equal(e.replayLobby.draft, false);
  assert.equal(e.layout.proseRequired, false);

  assert.deepEqual(p, example);
}

function corrupt(p: Proposal) {
  p.expected.settlements[3].spent = 2;
}

test("A2.C6.Layout clean control", () => verify(structuredClone(example)));
test("A2.C6.Layout hostile control", () => {
  const broken = structuredClone(example);
  corrupt(broken);
  assert.throws(() => verify(broken), /debit once at reveal/);
});
test("A2.C6.Layout portable handoff", () => {
  const proposal = JSON.parse(readFileSync(new URL("./proposal.json", import.meta.url), "utf8"));
  verify(proposal);
});

type Packet = {
  input: Proposal["input"] & { fallback: unknown };
  expected: Proposal["expected"] & {
    holds: unknown;
    deadlineCases: unknown;
  };
};
const packet: Packet = JSON.parse(
  readFileSync(new URL("./proposal.json", import.meta.url), "utf8"),
);

// Independent survey facts. The address order l a s d b c w p fixes the S at s and w.
const fallbackLabel = "Timeout · Split Hammer → Twin Pipes · 0 Fare · Sail · No claim";
const freeTrip = {
  route: ["B.s", "M.s"],
  arrival: "Twin Pipes",
  district: "Millwater",
  mark: "Sail",
  steps: 1,
  addedSteps: 0,
  tolls: 0,
  priceFare: 0,
  floorTouches: [],
  automaticEvents: [],
  claim: "No claim",
  offer: null,
};
function requireTravel(timeout: string, result: string) {
  assert.equal(timeout, fallbackLabel, "ordinary timeout must publish the free trip");
  assert.equal(result, "Travel", "no unchosen Hold at expiry");
}
function requireSupply(mark: string) {
  assert.equal(mark, "Sail", "Sail is the supply mark, Millwater is the district");
}

test("A2.C6.Layout r1 independent survey controls", () => {
  requireTravel(fallbackLabel, "Travel");
  requireSupply("Sail");
  assert.throws(() => requireTravel("Hold for free", "Travel"), /publish the free trip/);
  assert.throws(() => requireTravel(fallbackLabel, "Hold"), /unchosen Hold/);
  assert.throws(() => requireSupply("Millwater"), /supply mark/);
});

test("A2.C6.Layout r1 ordinary timeout carries the published free movement", () => {
  const { input, expected } = packet;
  requireTravel(input.view.timeout, expected.expired.action);
  assert.deepEqual(input.fallback, {
    board: "The Hanging Line",
    published: "before input",
    ...freeTrip,
  });
  assert.equal(input.alternatives.free, fallbackLabel);
  assert(expected.layout.labels.includes(fallbackLabel));
  assert(!expected.layout.labels.includes("Hold for free"));
  assert.deepEqual(expected.expired, {
    at: 900,
    reason: "timeout",
    action: "Travel",
    ...freeTrip,
    spent: 0,
    reserved: 0,
    remainingFare: 2,
    submittedWord: false,
    unfinishedWord: "retained locally",
    public: "Twin Pipes · Sail · No claim",
  });
});

test("A2.C6.Layout r1 supply mark survives every priced quote and the reveal", () => {
  const { input, expected } = packet;
  for (const q of [
    input.quote,
    ...input.switchTrace.map((step) => step.terms),
    expected.travelOnly,
  ]) {
    requireSupply(q.mark);
    assert.deepEqual(q.route, ["B.s", "M.s", "M.w"]);
    assert.equal(q.priceFare, 1);
    assert.equal(q.after, 1);
  }
  assert(expected.layout.labels.includes("Axle Room · Sail"));
  for (const s of expected.settlements.slice(2)) {
    assert.equal(s.public, "Axle Room · Sail · rival won pan");
  }
});

test("A2.C6.Layout r1 ten direct changes guard at 899 and six ordinary presses send", () => {
  const pairs = new Set<string>();
  const scheme = (device: string) => (["keys", "mouse"].includes(device) ? "desktop" : device);
  let guards = 0;
  for (const t of packet.expected.transitions) {
    pairs.add(`${t.from}/${t.to}`);
    const change = scheme(t.from) !== scheme(t.to);
    if (change) guards++;
    assert.equal(t.at899, change ? fallbackLabel : "pending", `${t.from} to ${t.to}`);
    assert.equal(t.direct, change ? "Confirm again" : "send once");
    assert.equal(t.navigateThenFresh, "send once");
    assert.equal(t.pendingId, 31);
  }
  assert.equal(pairs.size, 16);
  assert.equal(guards, 10);
});

test("A2.C6.Layout r1 settle pending before choosing the trip and separate Hold reasons", () => {
  const free = ["B.s", "M.s"];
  const paid = ["B.s", "M.s", "M.w"];
  assert.deepEqual(packet.expected.deadlineCases, [
    {
      south: 899,
      prior: "touch",
      dispatched: 0,
      arrival: null,
      accepted: 0,
      paid: 0,
      result: free,
    },
    {
      south: 899,
      prior: "pad navigated and painted",
      dispatched: 1,
      arrival: "before cutoff",
      accepted: 1,
      paid: 1,
      result: paid,
    },
    {
      south: 899,
      prior: "pad navigated and painted",
      dispatched: 1,
      arrival: "at cutoff",
      accepted: 0,
      paid: 0,
      result: free,
    },
    { pending: 31, dispatched: 0, order: ["settle accepted", "honor lock"], paid: 1, result: paid },
    {
      pending: 31,
      dispatched: 0,
      order: ["settle refused", "use fallback"],
      paid: 0,
      result: free,
    },
  ]);
  assert.deepEqual(
    packet.expected.holds,
    ["chosen", "exceptional recovery"].map((reason) => ({
      reason,
      action: "Hold",
      route: ["B.s"],
      mark: "Sail",
      arrival: null,
      floorTouches: [],
      automaticEvents: [],
      spent: 0,
      offer: null,
      claim: "No claim",
    })),
  );
});
