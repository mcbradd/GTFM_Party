import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// A single joint route certificate. Integers are ticks at 60 Hz, including
// the absolute authority cutoff (sample end + 12 ticks). No physics here.
const input = {
  incident: 73,
  seat: 2,
  binding: 9,
  inputRevision: 5,
  warning: 6,
  coverage: 7,
  deck: { contest: 1, slot: 8, generation: 4 },
  pulses: [
    {
      id: 81,
      warningAt: 99,
      owner: 3,
      actor: 4,
      transfer: 91,
      routes: ["Jump/Right", "Jump/Left"],
    },
    { id: 82, warningAt: 100, owner: 6, actor: 5, transfer: 92, routes: ["Jump/Right"] },
  ],
  force: 172,
  lead: 12,
  controls: ["Jump", "Right"],
  display: {
    incident: 73,
    seat: 2,
    binding: 9,
    inputRevision: 5,
    warning: 6,
    coverage: 7,
    support: 4,
    from: 110,
    through: 161,
    allowance: 12,
    landing: "east",
    clear: true,
  },
  decisions: [
    {
      at: 160,
      action: "Jump",
      sequence: 18,
      through: 18,
      received: 169,
      loss: null as number | null,
    },
    {
      at: 161,
      action: "Right",
      sequence: 19,
      through: 19,
      received: 170,
      loss: null as number | null,
    },
  ],
  recheck: { at: 172, support: 4, coverage: 7, clear: true, noActionImpact: 174 },
};
const expected = {
  admission: "joint",
  incident: 73,
  orderedPulses: [81, 82],
  transfers: [91, 92],
  response: "Jump/Right",
  lastSample: 161,
  actor: 2,
  outcome: "evaded",
  receipts: [73],
  responseDebit: 0,
  hitCues: 0,
  scoreDelta: 0,
};
type Trace = typeof input;

function inspect(x: Trace, result: typeof expected) {
  const d = x.force - x.lead;
  const view = x.display;
  if (x.pulses.some((p) => p.warningAt + 60 > d)) return "incomplete warning";
  if (x.pulses.some((p) => !p.routes.includes(x.controls.join("/"))))
    return "conflict before debit";
  if (
    x.pulses.length !== result.orderedPulses.length ||
    x.pulses.some((p, i) => p.transfer !== result.transfers[i] || p.id !== result.orderedPulses[i])
  )
    return "unsupported cause";
  if (
    view.incident !== x.incident ||
    view.seat !== x.seat ||
    view.binding !== x.binding ||
    view.inputRevision !== x.inputRevision ||
    view.warning !== x.warning ||
    view.coverage !== x.coverage ||
    view.support !== x.deck.generation ||
    !view.clear ||
    !view.landing ||
    view.from + 30 + view.allowance > d
  )
    return "no usable alarm";
  if (x.decisions.length !== 2) return "missing continuation";
  for (const [i, sample] of x.decisions.entries()) {
    if (
      sample.at !== d + i ||
      sample.action !== x.controls[i] ||
      sample.through !== sample.sequence ||
      (i && sample.sequence !== x.decisions[i - 1].sequence + 1) ||
      sample.received >= sample.at + 12 ||
      view.through < sample.at ||
      (sample.loss !== null && sample.loss <= sample.at)
    )
      return `stop before ${d + i}`;
  }
  const force = x.recheck;
  if (
    force.at !== x.force ||
    !force.clear ||
    force.support !== x.deck.generation ||
    force.coverage !== x.coverage ||
    Math.min(d, force.at, force.noActionImpact) - view.from < 30
  )
    return "suppress unsupported harm";
  if (
    result.receipts.length !== 1 ||
    result.receipts[0] !== x.incident ||
    result.actor !== x.seat ||
    result.response !== x.controls.join("/") ||
    result.lastSample !== d + 1 ||
    result.hitCues ||
    result.scoreDelta ||
    result.responseDebit
  )
    return "false disposition";
  return "joint";
}

const faults: [string, string, (x: Trace, r: typeof expected) => void][] = [
  [
    "opposed turns after common jump",
    "conflict before debit",
    (x) => {
      x.pulses[0].routes = ["Jump/Left"];
    },
  ],
  [
    "late pulse",
    "incomplete warning",
    (x) => {
      x.pulses[1].warningAt++;
    },
  ],
  [
    "removed transfer",
    "unsupported cause",
    (x) => {
      x.pulses[1].transfer = 0;
    },
  ],
  [
    "slot reused during aim",
    "no usable alarm",
    (x) => {
      x.deck.generation++;
    },
  ],
  [
    "landing obscured",
    "no usable alarm",
    (x) => {
      x.display.clear = false;
    },
  ],
  [
    "wrong controller",
    "no usable alarm",
    (x) => {
      x.binding++;
    },
  ],
  [
    "short interval",
    "no usable alarm",
    (x) => {
      x.display.from = 119;
    },
  ],
  [
    "loss tied at D",
    "stop before 160",
    (x) => {
      x.decisions[0].loss = 160;
    },
  ],
  [
    "D proof at cutoff",
    "stop before 160",
    (x) => {
      x.decisions[0].received = 172;
    },
  ],
  [
    "occupied D, absent D+1",
    "missing continuation",
    (x) => {
      x.decisions.pop();
    },
  ],
  [
    "interrupted hold",
    "stop before 161",
    (x) => {
      x.display.through = 160;
    },
  ],
  [
    "high-water gap",
    "stop before 161",
    (x) => {
      x.decisions[1].through--;
    },
  ],
  [
    "support moved",
    "suppress unsupported harm",
    (x) => {
      x.recheck.support++;
    },
  ],
  [
    "stale coverage",
    "suppress unsupported harm",
    (x) => {
      x.recheck.coverage++;
    },
  ],
  [
    "receipt replayed twice",
    "false disposition",
    (_, r) => {
      r.receipts.push(73);
    },
  ],
  [
    "owner credited",
    "false disposition",
    (_, r) => {
      r.actor = 3;
    },
  ],
  [
    "impact on evasion",
    "false disposition",
    (_, r) => {
      r.hitCues++;
    },
  ],
  [
    "invented point",
    "false disposition",
    (_, r) => {
      r.scoreDelta++;
    },
  ],
];
test("C4 joint control and closure", () => {
  assert.equal(inspect(input, expected), "joint");
  const after = structuredClone(input);
  after.decisions[1].loss = 162;
  assert.equal(inspect(after, expected), "joint");
});
for (const [name, reason, mutate] of faults) {
  test(`C4 refusal: ${name}`, () => {
    const x = structuredClone(input);
    const r = structuredClone(expected);
    mutate(x, r);
    assert.equal(inspect(x, r), reason);
  });
}
test("C4 portable proposal", () => {
  const proposal = JSON.parse(readFileSync(new URL("./proposal.json", import.meta.url), "utf8"));
  assert.deepEqual(proposal, {
    packet: "C4.v1",
    owner: "Safety",
    input,
    expected,
    refusals: faults.map(([name, reason]) => ({ case: name, reason })),
  });
  assert.equal(inspect(proposal.input, proposal.expected), proposal.expected.admission);
});
