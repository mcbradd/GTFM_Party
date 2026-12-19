import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Simulation ticks are absolute. Wall offsets use 60 Hz ticks from H.
// The two accepted samples below are INDEPENDENT copies of this vacancy.
const input = {
  phase: "Run",
  epoch: 4,
  incident: 73,
  seat: 2,
  binding: 9,
  inputRevision: 6,
  coverage: 7,
  warning: 6,
  D: 160,
  F: 172,
  J: 160,
  cursor: 159,
  K: 187,
  lastInput: 2399,
  occupiedD: null as string | null,
  ordinary: { unavailable: true, verified: true, choice: null as string | null, carry: false },
  offer: {
    id: 36,
    at: 160,
    movement: "Jump",
    incident: 73,
    seat: 2,
    binding: 9,
    inputRevision: 6,
    coverage: 7,
    warning: 6,
    U: 15,
    O: 45,
    S: 90,
    uncertainty: 0,
    landingVisible: true,
  },
  independentSamples: [54, 81],
  movementTransit: 9,
  proofTransit: 10,
  seal: { through: 187, seats: 63, agreed: 63, timingEpoch: 4, frozen: 159, ack: 102 },
  R: 120,
  execute: 160,
  nextEpoch: 5,
  issued: 0,
  holds: 1,
  backup: { warned: true, joint: true, safeSync: true, resume: true, afterIncident: true },
};
const expected = {
  controller: "human",
  disposition: "wait for release",
  authorizedCountPerTake: 1,
  executionWall: 120,
  forceWall: 132,
  nextOpenWall: 135,
  lastSealedDueWall: 147,
  firstFreshTick: 188,
  nextEpoch: 5,
  originalForce: 172,
  spend: 0,
  award: 0,
};
type Trace = typeof input;
type Press = {
  tick: number;
  move: string;
  fresh: boolean;
  clear: boolean;
  proofAt: number;
  received: number;
};
function jump(tick: number) {
  return { tick, move: "Jump", fresh: true, clear: true, proofAt: tick + 10, received: tick + 9 };
}

// Classify evidence for exactly this stop. A loss at closure revokes
// usability but never creates a vacancy out of an occupied choice.
function inspect(x: Trace, presses: Press[]) {
  const a = x.offer,
    b = x.seal;
  if (
    x.J !== x.cursor + 1 ||
    x.K !== Math.min(x.J + 27, x.lastInput) ||
    b.through !== x.K ||
    b.frozen !== x.cursor ||
    b.seats !== 63 ||
    b.agreed !== b.seats ||
    b.timingEpoch !== x.epoch ||
    b.ack >= 105
  )
    return "interrupt unsealed prefix";
  if (x.execute !== x.J || x.R !== 120 || x.nextEpoch !== x.epoch + 1 || x.R < a.U + 60)
    return "invalid restart";
  if (x.issued || x.holds !== 1) return "incident already charged";
  if (!x.ordinary.verified || !x.ordinary.unavailable) return "vacancy unproved";
  if (x.ordinary.carry || x.ordinary.choice !== null || (x.J === x.D && x.occupiedD !== null))
    return "preserve choice";
  const required = x.J === x.D ? "Jump" : "Right";
  if (
    x.J < x.D ||
    a.at !== x.J ||
    a.incident !== x.incident ||
    a.seat !== x.seat ||
    a.binding !== x.binding ||
    a.inputRevision !== x.inputRevision ||
    a.warning !== x.warning ||
    a.coverage !== x.coverage ||
    a.movement !== required ||
    (x.J > x.D && (x.J !== x.D + 1 || x.occupiedD !== "Jump"))
  )
    return "wrong slot";
  if (
    !a.landingVisible ||
    a.O - a.U < 30 ||
    a.S - a.O < 30 + a.uncertainty ||
    a.S > 90 ||
    a.S + Math.max(x.movementTransit, x.proofTransit) >= 105
  ) {
    return x.backup.warned && x.backup.joint ? "CPU for this incident" : "suppress unsafe force";
  }
  const eligible = presses.filter(
    (p) => p.tick >= a.O && p.tick <= a.S && p.fresh && p.move === required,
  );
  if (!eligible.length) return presses.length ? "no fresh movement" : "closed miss";
  const first = eligible[0];
  if (first.proofAt >= 105 || first.received >= 105) return "refuse late evidence";
  if (!first.clear) return "preserve edge and suppress";
  if (eligible.length !== 1) return "first choice stands";
  return "wait for release";
}
function handback(b: Trace["backup"]) {
  return b.afterIncident && b.safeSync && b.resume ? "human" : "CPU";
}
const faults: [string, string, (x: Trace, p: Press[]) => void][] = [
  [
    "lost packet alone",
    "vacancy unproved",
    (x) => {
      x.ordinary.verified = false;
    },
  ],
  [
    "held direction",
    "preserve choice",
    (x) => {
      x.ordinary.carry = true;
    },
  ],
  [
    "release tied with loss",
    "preserve choice",
    (x) => {
      x.ordinary.choice = "release";
    },
  ],
  [
    "deliberate neutral",
    "preserve choice",
    (x) => {
      x.ordinary.choice = "neutral";
    },
  ],
  [
    "occupied D",
    "preserve choice",
    (x) => {
      x.occupiedD = "Jump";
    },
  ],
  [
    "early tap",
    "no fresh movement",
    (_, p) => {
      p[0].tick = 42;
    },
  ],
  [
    "inherited hold",
    "no fresh movement",
    (_, p) => {
      p[0].fresh = false;
    },
  ],
  [
    "after S",
    "no fresh movement",
    (_, p) => {
      p[0].tick = 91;
    },
  ],
  [
    "stamp",
    "no fresh movement",
    (_, p) => {
      p[0].move = "stamp";
    },
  ],
  [
    "second jump",
    "first choice stands",
    (_, p) => {
      p.push(jump(81));
    },
  ],
  [
    "mask at sample",
    "preserve edge and suppress",
    (_, p) => {
      p[0].clear = false;
    },
  ],
  [
    "device switch",
    "wrong slot",
    (x) => {
      x.binding++;
    },
  ],
  [
    "new coverage",
    "wrong slot",
    (x) => {
      x.coverage++;
    },
  ],
  [
    "offer reused",
    "incident already charged",
    (x) => {
      x.issued++;
    },
  ],
  [
    "child restarts budget",
    "incident already charged",
    (x) => {
      x.holds++;
    },
  ],
  [
    "29 usable ticks",
    "CPU for this incident",
    (x) => {
      x.offer.O = 61;
    },
  ],
  [
    "lost landing without backup proof",
    "suppress unsafe force",
    (x) => {
      x.offer.landingVisible = false;
      x.backup.joint = false;
    },
  ],
  [
    "proof exactly at fence",
    "refuse late evidence",
    (_, p) => {
      p[0].proofAt = 105;
    },
  ],
  [
    "movement exactly at fence",
    "refuse late evidence",
    (_, p) => {
      p[0].received = 105;
    },
  ],
  [
    "window too short for proof",
    "CPU for this incident",
    (x) => {
      x.proofTransit = 15;
    },
  ],
  [
    "unsealed K",
    "interrupt unsealed prefix",
    (x) => {
      x.seal.through--;
    },
  ],
  [
    "missing agreement",
    "interrupt unsealed prefix",
    (x) => {
      x.seal.agreed = 61;
    },
  ],
  [
    "seal at fence",
    "interrupt unsealed prefix",
    (x) => {
      x.seal.ack = 105;
    },
  ],
  [
    "restart one step late",
    "invalid restart",
    (x) => {
      x.execute++;
    },
  ],
  [
    "extra wall tick",
    "invalid restart",
    (x) => {
      x.R++;
    },
  ],
  [
    "old K+1 epoch",
    "invalid restart",
    (x) => {
      x.nextEpoch--;
    },
  ],
];
test("C5 control: opening, two independent takes, last sample and re-arm", () => {
  for (const t of [45, ...input.independentSamples, 90])
    assert.equal(inspect(input, [jump(t)]), expected.disposition);
  assert.equal(inspect(input, [jump(42), jump(54)]), expected.disposition);
  assert.equal(inspect(input, []), "closed miss");
  assert.equal(inspect(input, [jump(44), { ...jump(45), fresh: false }]), "no fresh movement");
  assert.equal(
    inspect(input, [{ ...jump(90), proofAt: 104, received: 104 }]),
    expected.disposition,
  );
});
test("C5 control: missing turn behind occupied D", () => {
  const x = structuredClone(input);
  x.occupiedD = "Jump";
  x.J++;
  x.cursor++;
  x.K++;
  x.execute++;
  x.seal.through++;
  x.seal.frozen++;
  x.offer.at++;
  x.offer.movement = "Right";
  assert.equal(inspect(x, [jump(54)]), "no fresh movement");
  const turn = { ...jump(54), move: "Right" };
  assert.equal(inspect(x, [turn]), expected.disposition);
  x.ordinary.choice = "Left";
  assert.equal(inspect(x, [turn]), "preserve choice");
});
test("C5 control: explicit handback only after incident and sync", () => {
  assert.equal(handback(input.backup), "human");
  for (const key of ["safeSync", "resume", "afterIncident"])
    assert.equal(handback({ ...input.backup, [key]: false }), "CPU");
});
for (const [name, reason, mutate] of faults) {
  test(`C5 refusal: ${name}`, () => {
    const x = structuredClone(input);
    const p = [jump(54)];
    mutate(x, p);
    assert.equal(inspect(x, p), reason);
  });
}
test("C5 portable proposal", () => {
  const proposal = JSON.parse(readFileSync(new URL("./proposal.json", import.meta.url), "utf8"));
  assert.deepEqual(proposal, {
    packet: "C5.v1",
    owner: "Safety",
    input,
    expected,
    refusals: faults.map(([name, reason]) => ({ case: name, reason })),
  });
  const x: Trace = proposal.input;
  for (const t of x.independentSamples) assert.equal(inspect(x, [jump(t)]), expected.disposition);
  assert.equal(x.R, expected.executionWall);
  assert.equal(x.R + x.F - x.J, expected.forceWall);
  assert.equal(x.R + x.K - x.J, expected.lastSealedDueWall);
  assert.equal(x.R + x.K - x.J - 12, expected.nextOpenWall);
  assert.equal(x.K + 1, expected.firstFreshTick);
});
