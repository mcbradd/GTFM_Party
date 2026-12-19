import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Run ticks are absolute. Wall times below are thirds of a millisecond after end(2219).
const input = {
  scope: {
    match: 17,
    epoch: 4,
    contest: 9,
    phase: "Run",
    phaseRevision: 2,
    timingEpoch: 7,
    inputRevision: 5,
    binding: 8,
    seat: 3,
  },
  deck: {
    slot: 9,
    generation: 6,
    tick: 2339,
    sample: 73,
    originMm: 4200,
    localMm: [0, 560, 610, 850],
    lagTicks: 6,
    staleOriginMm: 3900,
    roles: ["rider", "tool", "grip", "load"],
    aimGeneration: 5,
    acquired: 2338,
    release: 2340,
    frames: [2339, 2341],
  },
  warning: {
    incident: 21,
    revision: 9,
    coverage: 8,
    W: 2261,
    D: 2339,
    F: 2351,
    lead: 12,
    pulses: [
      { tick: 2261, ordinal: 2, source: 10 },
      { tick: 2261, ordinal: 3, source: 11 },
    ],
    support: [9, 6],
    controller: "human",
    controls: ["Jump", "release"],
    visible: [2270, 2339],
    marginTicks: 12,
  },
  // Each row is an independent take. The mirrored close cannot fill a missing edge.
  takes: [
    {
      name: "ordinary",
      edges: [80, 81],
      at: 6599,
      lost: 0,
      receipt: 6598,
      carry: false,
      choice: "Jump",
      unavailable: false,
    },
    {
      name: "loss tied with sample",
      edges: [80, 81],
      at: 6599,
      lost: 81,
      receipt: 6598,
      carry: false,
      choice: "release",
      unavailable: true,
    },
    {
      name: "closed silence",
      edges: [80, 81],
      at: 6599,
      lost: 0,
      receipt: 6598,
      carry: false,
      choice: "silence",
      unavailable: false,
    },
    {
      name: "blocked",
      edges: [81],
      at: 6599,
      lost: 0,
      receipt: 6598,
      carry: false,
      choice: "unknown",
      unavailable: false,
    },
    {
      name: "late closure",
      edges: [80, 81],
      at: 6600,
      lost: 0,
      receipt: 6598,
      carry: true,
      choice: "Jump",
      unavailable: false,
    },
    {
      name: "late display proof",
      edges: [80, 81],
      at: 6599,
      lost: 0,
      receipt: 6600,
      carry: false,
      choice: "neutral",
      unavailable: false,
    },
    {
      name: "true vacancy",
      edges: [80, 81],
      at: 6599,
      lost: 80,
      receipt: 6598,
      carry: false,
      choice: "none",
      unavailable: true,
    },
  ],
  close: {
    prior: 79,
    highWater: 81,
    tick: 2339,
    warning: 9,
    coverage: 8,
    revision: 5,
    generation: 8,
    mirrors: 2,
  },
  interrupted: { D: "Jump", held: true, gap: 2340, requires: "steer left", frozenBefore: 2340 },
  renewed: {
    H: 6600,
    U: 7350,
    O: 8850,
    S: 11100,
    uncertainty: 50,
    early: 8849,
    released: 9000,
    fresh: 9300,
    received: 9525,
    actor: 3,
    offer: 42,
    expiry: 11100,
    R: 12600,
  },
  chain: {
    owner: 3,
    amender: 6,
    actor: 4,
    source: [9, 6],
    wake: 11,
    transfer: 12,
    contact: 13,
    scoreTicks: [2351, 2356],
    echoes: 2,
  },
};
const expected = {
  deck: {
    sampleIds: [73, 73, 73, 73],
    worldMm: [4200, 4760, 4810, 5050],
    prediction: "pending",
    attachedFrom: 2338,
    detachedAt: 2340,
    attachedAtNextFrame: false,
    staleAim: "target changed",
    charge: 0,
  },
  ordinary: [true, false, true, false, false, false, false],
  emergency: [false, false, false, false, false, false, true],
  retained: ["Jump", "release", "silence", "unknown", "Jump", "neutral", "none"],
  interrupted: {
    replaceD: false,
    assumeVacancy: false,
    force: false,
    holdAt: 2340,
    additionalBudget: 0,
  },
  renewed: {
    early: "discard",
    at: 9300,
    actor: 3,
    atAuthority: 9525,
    executeAt: 12600,
    actions: 1,
  },
  handback: { after: 2351, synced: true, resume: true, replayedPress: false },
  causal: {
    owner: 3,
    amender: 6,
    actor: 4,
    source: [9, 6],
    edges: [
      [11, 12],
      [12, 13],
    ],
    withoutTransfer: "unproved",
    extraScore: 0,
    extraCue: 0,
  },
  signals: [2351, 2356],
};

type Vector = { input: typeof input; expected: typeof expected };
function check({ input: i, expected: e }: Vector) {
  const { deck: d, warning: w, close: c, scope: s, renewed: r, chain: g } = i;
  assert.deepEqual(
    e.deck.sampleIds,
    d.roles.map(() => d.sample),
    "split deck",
  );
  assert.deepEqual(
    e.deck.worldMm,
    d.localMm.map((x) => d.originMm + x),
    "deck interpolation",
  );
  assert(
    d.lagTicks * 1000 === 60 * 100 &&
      d.aimGeneration !== d.generation &&
      e.deck.staleAim === "target changed" &&
      !e.deck.charge,
    "recycled target",
  );
  assert(
    e.deck.prediction === "pending" &&
      e.deck.attachedFrom === d.acquired &&
      e.deck.detachedAt === d.release &&
      d.frames[0] < d.release &&
      d.release < d.frames[1] &&
      !e.deck.attachedAtNextFrame,
    "late detachment",
  );
  assert.deepEqual(w.support, [d.slot, d.generation], "unsupported warning");
  assert(
    w.F - w.lead === w.D &&
      w.D >= w.W + 60 &&
      w.visible[0] + 30 + w.marginTicks <= w.D &&
      w.visible[1] >= w.D &&
      w.pulses.length === 2 &&
      w.pulses[0].ordinal < w.pulses[1].ordinal &&
      w.controls.includes("Jump"),
    "joint opportunity",
  );
  assert(
    c.tick === w.D &&
      c.generation === s.binding &&
      c.revision === s.inputRevision &&
      c.warning === w.revision &&
      c.coverage === w.coverage,
    "stale closure",
  );
  const cutoff = 50 * (w.D - 2219 + 12);
  for (const [n, t] of i.takes.entries()) {
    const complete =
      t.edges.length === c.highWater - c.prior &&
      t.edges.every((edge, k) => edge === c.prior + k + 1);
    const lost = t.lost > 0 && t.lost <= c.highWater;
    const timely = t.at < cutoff && t.receipt < cutoff;
    assert.equal(e.ordinary[n], complete && timely && !lost && !t.unavailable, "ordinary closure");
    assert.equal(e.retained[n], t.choice, "deleted occupant");
    assert.equal(
      e.emergency[n],
      complete && lost && t.unavailable && !t.carry && t.choice === "none",
      "invented vacancy",
    );
  }
  assert(
    i.interrupted.gap === w.D + 1 &&
      i.interrupted.held &&
      e.interrupted.holdAt === w.D + 1 &&
      !e.interrupted.replaceD &&
      !e.interrupted.assumeVacancy &&
      !e.interrupted.force &&
      !e.interrupted.additionalBudget,
    "occupied D",
  );
  assert(
    r.O >= r.U + 1500 &&
      r.S - r.O >= 1500 + r.uncertainty &&
      r.S <= r.H + 4500 &&
      r.expiry === r.S &&
      r.early < r.O &&
      r.released > r.early &&
      r.fresh > r.released &&
      r.fresh >= r.O &&
      r.fresh <= r.S &&
      r.received >= r.fresh &&
      r.received < r.H + 5250 &&
      r.R >= r.U + 3000 &&
      r.R <= r.H + 6000,
    "unearned window",
  );
  assert.deepEqual(
    e.renewed,
    {
      early: "discard",
      at: r.fresh,
      actor: r.actor,
      atAuthority: r.received,
      executeAt: r.R,
      actions: 1,
    },
    "queued press",
  );
  assert(
    e.handback.after >= w.F && e.handback.synced && e.handback.resume && !e.handback.replayedPress,
    "unsafe handback",
  );
  assert.deepEqual(
    e.causal,
    {
      owner: g.owner,
      amender: g.amender,
      actor: g.actor,
      source: g.source,
      edges: [
        [g.wake, g.transfer],
        [g.transfer, g.contact],
      ],
      withoutTransfer: "unproved",
      extraScore: 0,
      extraCue: 0,
    },
    "false credit",
  );
  assert.deepEqual(e.signals, g.scoreTicks, "missing signal");
}

const attacks: [string, string, (p: Vector) => void][] = [
  [
    "old generation grip",
    "split deck",
    (p) => {
      p.expected.deck.sampleIds[2]--;
    },
  ],
  [
    "100 ms load drift",
    "deck interpolation",
    (p) => {
      p.expected.deck.worldMm[3] -= 300;
    },
  ],
  [
    "debit recycled slot",
    "recycled target",
    (p) => {
      p.expected.deck.charge++;
    },
  ],
  [
    "release postponed until paint",
    "late detachment",
    (p) => {
      p.expected.deck.detachedAt++;
    },
  ],
  [
    "stale support",
    "unsupported warning",
    (p) => {
      p.input.warning.support[1]--;
    },
  ],
  [
    "omit second pulse",
    "joint opportunity",
    (p) => {
      p.input.warning.pulses.pop();
    },
  ],
  [
    "view obscured before D",
    "joint opportunity",
    (p) => {
      p.input.warning.visible[1]--;
    },
  ],
  [
    "wrong generation",
    "stale closure",
    (p) => {
      p.input.close.generation--;
    },
  ],
  [
    "loss at closure ignored",
    "ordinary closure",
    (p) => {
      p.expected.ordinary[1] = true;
    },
  ],
  [
    "mirror fills missing edge",
    "ordinary closure",
    (p) => {
      p.expected.ordinary[3] = true;
    },
  ],
  [
    "closure on deadline",
    "ordinary closure",
    (p) => {
      p.expected.ordinary[4] = true;
    },
  ],
  [
    "late proof trusted",
    "ordinary closure",
    (p) => {
      p.expected.ordinary[5] = true;
    },
  ],
  [
    "erased release",
    "deleted occupant",
    (p) => {
      p.expected.retained[1] = "none";
    },
  ],
  [
    "replace a miss",
    "invented vacancy",
    (p) => {
      p.expected.emergency[2] = true;
    },
  ],
  [
    "grant on packet loss",
    "invented vacancy",
    (p) => {
      p.expected.emergency[3] = true;
    },
  ],
  [
    "carry at vacancy",
    "invented vacancy",
    (p) => {
      p.input.takes[6].carry = true;
    },
  ],
  [
    "rewrite D from later gap",
    "occupied D",
    (p) => {
      p.expected.interrupted.replaceD = true;
    },
  ],
  [
    "force without steering proof",
    "occupied D",
    (p) => {
      p.expected.interrupted.force = true;
    },
  ],
  [
    "proof at deadline",
    "unearned window",
    (p) => {
      p.input.renewed.received = 11850;
    },
  ],
  [
    "queue early tap",
    "queued press",
    (p) => {
      p.expected.renewed.at = p.input.renewed.early;
    },
  ],
  [
    "held edge at return",
    "unsafe handback",
    (p) => {
      p.expected.handback.replayedPress = true;
    },
  ],
  [
    "missing transfer",
    "false credit",
    (p) => {
      p.expected.causal.edges.shift();
    },
  ],
  [
    "operator as owner",
    "false credit",
    (p) => {
      p.expected.causal.owner = 4;
    },
  ],
  [
    "receipt echo awards score",
    "false credit",
    (p) => {
      p.expected.causal.extraScore++;
    },
  ],
  [
    "drop second score",
    "missing signal",
    (p) => {
      p.expected.signals.pop();
    },
  ],
];
export const control = {
  packet: "C4.v1",
  owner: "Wire",
  input,
  expected,
  refusals: attacks.map(([name, reason]) => ({ case: name, reason })),
};

export function verify(vector: typeof control) {
  check(vector);
  assert.deepEqual(vector, control);
}

test("C4 Wire control", () => verify(structuredClone(control)));
for (const [name, reason, damage] of attacks) {
  test(`C4 Wire rejects ${name}`, () => {
    const sample = structuredClone(control);
    damage(sample);
    assert.throws(() => check(sample), {
      name: "AssertionError",
      message: new RegExp(`^${reason}(?:\\n|$)`),
    });
  });
}
test("C4 Wire portable proposal", () => {
  const bytes = readFileSync(new URL("./proposal.json", import.meta.url));
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  assert.equal(Buffer.byteLength(text), bytes.length);
  assert(text.endsWith("\n") && !text.includes("\r"));
  verify(JSON.parse(text));
});
