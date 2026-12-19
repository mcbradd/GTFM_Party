import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const input = {
  scope: {
    match: "m4",
    epoch: 3,
    contest: 2,
    phase: "Run",
    phaseRevision: 6,
    boardRevision: 9,
    timingEpoch: 7,
  },
  deck: {
    slot: 4,
    generation: 3,
    tick: 110,
    mm: [1400, 800],
    quarterTurns: 1,
    offsetMs: 100,
    release: 111,
    nextPaint: 113,
    attached: [
      { kind: "rider", local: [75, 0] },
      { kind: "tool", local: [100, 50] },
      { kind: "grip", local: [125, 0] },
      { kind: "load", local: [200, 25] },
    ],
  },
  aim: {
    slot: 12,
    generation: 5,
    socket: 2,
    currentGeneration: 6,
    seat: 2,
    binding: 8,
    inputRevision: 4,
    sequence: 32,
    tick: 114,
    request: 18,
    verb: "Link",
    copies: 2,
    price: 1,
  },
  chain: {
    owner: 3,
    amender: 6,
    actor: 4,
    source: [8, 2],
    target: [9, 1],
    action: 30,
    transfers: [
      { id: 31, from: 30, kind: "wake" },
      { id: 32, from: 31, kind: "move pin" },
    ],
  },
  signals: [
    {
      id: 33,
      parent: 32,
      emitter: [8, 2],
      receiver: [9, 1],
      pitch: "low",
      ordinal: 1,
      tick: 150,
      end: 151,
    },
    {
      id: 34,
      parent: 32,
      emitter: [8, 2],
      receiver: [10, 1],
      pitch: "middle",
      ordinal: 1,
      tick: 155,
      end: 156,
    },
  ],
  warning: {
    incident: 40,
    revision: 5,
    coverage: 2,
    seat: 2,
    binding: 8,
    inputRevision: 4,
    support: [4, 3],
    W: 55,
    unobscured: [60, 120],
    D: 120,
    turn: 121,
    L: 12,
    F: 132,
    pulses: [
      { id: 41, force: 132, escape: "Jump then steer right" },
      { id: 42, force: 134, escape: "Jump then steer right" },
    ],
    blocked: { id: 43, escape: "steer left" },
    controls: ["Jump", "right"],
    ordered: [
      { tick: 120, edge: "Jump", sequence: 50, highWater: 50, closed: true },
      { tick: 121, edge: "unknown", sequence: 51, highWater: 50, closed: false },
    ],
  },
  // Independent copies of the second slot. Only the final two prove vacancy.
  slots: [
    {
      state: "gap",
      unavailable: false,
      complete: false,
      choice: null,
      carry: false,
      usableTicks: 0,
    },
    {
      state: "interrupted hold",
      unavailable: true,
      complete: true,
      choice: null,
      carry: true,
      usableTicks: 0,
    },
    {
      state: "vacant",
      unavailable: true,
      complete: true,
      choice: null,
      carry: false,
      usableTicks: 45,
    },
    {
      state: "short window",
      unavailable: true,
      complete: true,
      choice: null,
      carry: false,
      usableTicks: 29,
    },
  ],
  renewal: {
    unit: "wall ticks from H",
    U: 15,
    O: 45,
    S: 90,
    expiry: 105,
    R: 120,
    edges: [
      { at: 44, action: "press" },
      { at: 46, action: "release" },
      { at: 54, action: "press" },
      { at: 81, action: "press" },
    ],
    independentJumpSamples: [44, 45, 54, 81, 90, 91],
    receipt: 85,
    atStep: 121,
    sealThrough: 148,
    firstSafeStep: 135,
    explicitResume: true,
    freshSync: true,
  },
  history: {
    board: 4096,
    control: 4096,
    field: 8192,
    page: 2048,
    pages: 24,
    makeTicks: 2160,
    runTicks: 2400,
    maskBytes: 12444,
    holds: 6,
    metadata: 3172,
    liveHead: "ac",
    branch: { parent: "ac", child: "bd", discarded: "ad" },
  },
};

const expected = {
  attachment: {
    before: "anticipation",
    acquired: 110,
    poses: [
      { kind: "rider", tick: 110, generation: 3, mm: [1400, 875] },
      { kind: "tool", tick: 110, generation: 3, mm: [1350, 900] },
      { kind: "grip", tick: 110, generation: 3, mm: [1400, 925] },
      { kind: "load", tick: 110, generation: 3, mm: [1375, 1000] },
    ],
    detached: 111,
    nextPaint: "detached",
    hitTargets: [] as number[],
  },
  correction: {
    request: 18,
    authorityTick: 114,
    state: "refused",
    reason: "target changed",
    reservation: 0,
    delta: 0,
    affected: [12, 5],
    current: [12, 6],
    finals: 1,
    cues: 0,
    score: 0,
  },
  recovered: {
    owner: 3,
    amender: 6,
    actor: 4,
    emitter: [8, 2],
    path: [30, 31, 32],
    strikes: [33, 34],
    onsets: [150, 155],
    scores: [150, 155],
    replayCues: 0,
    replayAwards: 0,
    head: "bd",
  },
  opportunity: {
    incident: 40,
    revision: 5,
    coverage: 2,
    seat: 2,
    binding: 8,
    inputRevision: 4,
    support: [4, 3],
    pulseIds: [41, 42],
    blocked: 43,
    blockedDelta: 0,
    occupied: 120,
    stopBefore: 121,
    force: 132,
    unprovedHits: 0,
    decisions: ["interrupt", "preserve hold and suppress", "human right", "CPU for this incident"],
  },
  renewal: {
    independentJumps: [false, true, true, true, true, false],
    accepted: [54],
    executeAt: 120,
    step: 121,
    K: 148,
    handback: 135,
  },
  bytes: { live: 16384, interactive: 65536, chapter: 388864, spare: 4352 },
};

type Body = { input: typeof input; expected: typeof expected };
type Attack = [string, string, (body: Body) => void];

function check({ input: i, expected: e }: Body) {
  const { deck: d, aim: a, chain: c, signals, warning: w, renewal: r, history: h } = i;
  const { attachment: t, correction, recovered, opportunity: o, renewal } = e;
  assert.equal(d.quarterTurns, 1, "deck sample");
  assert.equal(t.before, "anticipation", "deck sample");
  assert.equal(t.acquired, d.tick, "deck sample");
  assert.deepEqual(
    t.poses,
    d.attached.map(({ kind, local: [x, y] }) => ({
      kind,
      tick: d.tick,
      generation: d.generation,
      mm: [d.mm[0] - y, d.mm[1] + x],
    })),
    "deck sample",
  );
  assert(
    d.release < d.nextPaint &&
      t.detached === d.release &&
      t.nextPaint === "detached" &&
      t.hitTargets.length === 0,
    "retired grip",
  );
  assert(a.generation !== a.currentGeneration && a.copies > 1, "target changed");
  assert.deepEqual(
    correction,
    {
      request: a.request,
      authorityTick: a.tick,
      state: "refused",
      reason: "target changed",
      reservation: 0,
      delta: 0,
      affected: [a.slot, a.generation],
      current: [a.slot, a.currentGeneration],
      finals: 1,
      cues: 0,
      score: 0,
    },
    "target changed",
  );
  let last = c.action;
  const path = [last];
  for (const edge of c.transfers) {
    assert.equal(edge.from, last, "broken transfer");
    last = edge.id;
    path.push(last);
  }
  assert.deepEqual(recovered.path, path, "broken transfer");
  assert.deepEqual(
    [recovered.owner, recovered.amender, recovered.actor, recovered.emitter],
    [c.owner, c.amender, c.actor, c.source],
    "false credit",
  );
  assert(
    signals.every((s) => s.parent === last && s.end > s.tick),
    "broken transfer",
  );
  assert.deepEqual(
    recovered.strikes,
    signals.map((s) => s.id),
    "lost score",
  );
  assert.deepEqual(
    recovered.onsets,
    signals.map((s) => s.tick),
    "lost score",
  );
  assert.deepEqual(recovered.scores, recovered.onsets, "lost score");
  assert(recovered.replayAwards === 0 && recovered.replayCues === 0, "duplicate award");
  assert.deepEqual(
    [o.incident, o.revision, o.coverage, o.seat, o.binding, o.inputRevision, o.support],
    [w.incident, w.revision, w.coverage, w.seat, w.binding, w.inputRevision, w.support],
    "wrong controller",
  );
  assert(
    w.F === w.D + w.L && w.D - w.W >= 60 && w.unobscured[0] + 30 <= w.D && w.unobscured[1] >= w.D,
    "lost warning",
  );
  assert(
    w.pulses.every((p) => p.escape === w.controls.join(" then steer ") && p.force >= w.F),
    "no joint escape",
  );
  assert.deepEqual(
    o.pulseIds,
    w.pulses.map((p) => p.id),
    "no joint escape",
  );
  assert(
    w.blocked.escape !== w.pulses[0].escape && o.blocked === w.blocked.id && o.blockedDelta === 0,
    "blocked admission",
  );
  const [jump, turn] = w.ordered;
  assert(
    jump.closed &&
      jump.highWater === jump.sequence &&
      jump.tick === w.D &&
      o.occupied === jump.tick,
    "occupied decision",
  );
  assert(
    turn.tick === w.D + 1 &&
      !turn.closed &&
      turn.highWater < turn.sequence &&
      o.stopBefore === turn.tick &&
      o.force === w.F &&
      o.unprovedHits === 0,
    "follow through gap",
  );
  assert.deepEqual(
    o.decisions,
    i.slots.map((s) => {
      if (!s.complete) return "interrupt";
      if (s.carry || !s.unavailable || s.choice !== null) return "preserve hold and suppress";
      return s.usableTicks >= 30 ? "human right" : "CPU for this incident";
    }),
    "unproved vacancy",
  );
  assert(
    r.O - r.U >= 30 && r.S - r.O >= 30 && r.S <= 90 && r.receipt < r.expiry && r.R <= 120,
    "short renewal",
  );
  assert.deepEqual(
    renewal.independentJumps,
    r.independentJumpSamples.map((sample) => sample >= r.O && sample <= r.S),
    "wrong emergency interval",
  );
  let held = false;
  const eligible = [];
  for (const { at, action } of r.edges) {
    if (action === "press" && !held && at >= r.O && at <= r.S) eligible.push(at);
    held = action === "press";
  }
  assert.deepEqual(renewal.accepted, eligible.slice(0, 1), "premature or duplicate edge");
  assert(
    renewal.executeAt === r.R &&
      r.R >= r.U + 60 &&
      renewal.step === o.stopBefore &&
      renewal.K === r.sealThrough,
    "wrong restart",
  );
  assert(
    r.explicitResume &&
      r.freshSync &&
      renewal.handback === r.firstSafeStep &&
      w.pulses.every((p) => p.force < renewal.handback),
    "unsafe handback",
  );
  const live = h.board + h.control + h.field;
  const chapter =
    h.makeTicks * 48 +
    h.runTicks * (6 * 16 + 16) +
    h.maskBytes +
    h.holds * (44 + 6 * 14) +
    h.metadata;
  assert.deepEqual(
    e.bytes,
    { live, interactive: live + h.pages * h.page, chapter, spare: 384 * 1024 - chapter },
    "truncated recovery",
  );
  assert(chapter === 388864 && e.bytes.interactive === 65536, "truncated recovery");
  assert(
    h.branch.parent === h.liveHead &&
      recovered.head === h.branch.child &&
      recovered.head !== h.branch.discarded,
    "mixed branch",
  );
}

const attacks: Attack[] = [
  [
    "second independent Jump lost",
    "wrong emergency interval",
    (p) => {
      p.expected.renewal.independentJumps[3] = false;
    },
  ],
  [
    "second Jump in a single take",
    "premature or duplicate edge",
    (p) => {
      p.expected.renewal.accepted.push(81);
    },
  ],
  [
    "load sampled 100 ms late",
    "deck sample",
    (p) => {
      p.expected.attachment.poses[3].tick += (p.input.deck.offsetMs * 60) / 1000;
    },
  ],
  [
    "reused deck generation",
    "deck sample",
    (p) => {
      p.expected.attachment.poses[0].generation++;
    },
  ],
  [
    "missed release frame",
    "retired grip",
    (p) => {
      p.expected.attachment.detached = p.input.deck.nextPaint;
    },
  ],
  [
    "retarget reused socket",
    "target changed",
    (p) => {
      p.expected.correction.state = "applied";
    },
  ],
  [
    "repeat receipt",
    "target changed",
    (p) => {
      p.expected.correction.finals++;
    },
  ],
  [
    "missing causal edge",
    "broken transfer",
    (p) => {
      p.input.chain.transfers.shift();
    },
  ],
  [
    "owner credited as operator",
    "false credit",
    (p) => {
      p.expected.recovered.actor = 3;
    },
  ],
  [
    "drop second score five ticks later",
    "lost score",
    (p) => {
      p.expected.recovered.scores.pop();
    },
  ],
  [
    "replay sound",
    "duplicate award",
    (p) => {
      p.expected.recovered.replayCues++;
    },
  ],
  [
    "stale controller",
    "wrong controller",
    (p) => {
      p.expected.opportunity.binding--;
    },
  ],
  [
    "obscured close",
    "lost warning",
    (p) => {
      p.input.warning.unobscured[1]--;
    },
  ],
  [
    "opposed second pulse",
    "no joint escape",
    (p) => {
      p.input.warning.pulses[1].escape = "steer left";
    },
  ],
  [
    "charge blocked pulse",
    "blocked admission",
    (p) => {
      p.expected.opportunity.blockedDelta = -1;
    },
  ],
  [
    "replace occupied Jump",
    "occupied decision",
    (p) => {
      p.expected.opportunity.occupied++;
    },
  ],
  [
    "ignore D plus one gap",
    "follow through gap",
    (p) => {
      p.expected.opportunity.unprovedHits++;
    },
  ],
  [
    "treat carried hold as vacant",
    "unproved vacancy",
    (p) => {
      p.expected.opportunity.decisions[1] = "human right";
    },
  ],
  [
    "receipt at expiry",
    "short renewal",
    (p) => {
      p.input.renewal.receipt = p.input.renewal.expiry;
    },
  ],
  [
    "queue early tap",
    "premature or duplicate edge",
    (p) => {
      p.expected.renewal.accepted = [44];
    },
  ],
  [
    "resume motion one tick early",
    "wrong restart",
    (p) => {
      p.expected.renewal.step--;
    },
  ],
  [
    "unsealed K",
    "wrong restart",
    (p) => {
      p.input.renewal.sealThrough--;
    },
  ],
  [
    "implicit handback",
    "unsafe handback",
    (p) => {
      p.input.renewal.explicitResume = false;
    },
  ],
  [
    "truncate a page",
    "truncated recovery",
    (p) => {
      p.input.history.pages--;
    },
  ],
  [
    "restore discarded suffix",
    "mixed branch",
    (p) => {
      p.expected.recovered.head = p.input.history.branch.discarded;
    },
  ],
];

export const control = {
  packet: "C4.v1",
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

test("C4 Rooms control", () => verify(structuredClone(control)));
for (const [name, reason, damage] of attacks) {
  test(`C4 refuses ${name}`, () => {
    const candidate = structuredClone(control);
    damage(candidate);
    // Refuse on the semantic check alone, before matching the agreed example.
    assert.throws(() => check(candidate), {
      name: "AssertionError",
      message: new RegExp(`^${reason}(?:\\n|$)`),
    });
  });
}

test("C4 Rooms portable proposal", () => {
  const bytes = readFileSync(new URL("./proposal.json", import.meta.url));
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  assert.equal(bytes.length, Buffer.byteLength(text));
  assert(text.endsWith("\n") && !text.includes("\r"));
  verify(JSON.parse(text));
});
