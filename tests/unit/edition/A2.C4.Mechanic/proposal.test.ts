import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Test witnesses only. No solver, renderer, wire codec or registry is imported.
type Ref = [contest: number, slot: number, generation: number];
type EventID = [
  match: number,
  epoch: number,
  contest: number,
  phaseRevision: number,
  composition: number,
  tick: number,
  ordinal: number,
];
type Pulse = {
  id: EventID;
  incident: number;
  contributors: number[];
  pair: [striker: Ref, struck: Ref];
  part: number;
  emitter: Ref;
  channel: string;
  pitch: "low" | "middle" | "high";
  kind: "score" | "learned" | "incidental";
  onset: number;
  end: number;
  contact: [x: number, y: number, nx: number, ny: number, impulse: number];
  signal: number;
  receiver: Ref;
  energy: [before: number, after: number, threshold: number];
  response: "accepted" | "damped";
};
type Cue = { attacks: number[]; marks: number[]; responses: number[] };

// Each trial is a separate take. The pair and channel form the chatter key.
// Contact IDs outlive a missed paint and an identical retransmission.
function checkCues(contacts: Pulse[], expected: Cue) {
  const attacks: number[] = [];
  const marks: number[] = [];
  const responses: number[] = [];
  const seen = new Map<string, Pulse>();
  const last = new Map<string, number>();
  for (const p of contacts) {
    const id = JSON.stringify(p.id);
    if (seen.has(id)) {
      assert.deepEqual(p, seen.get(id), "conflicting contact");
      continue;
    }
    seen.set(id, p);
    const [before, after, threshold] = p.energy;
    assert(before >= after && after >= 0 && threshold > 0);
    assert.equal(p.response, after >= threshold ? "accepted" : "damped");
    if (p.response === "accepted") responses.push(p.signal);
    marks.push(p.signal);
    if (p.kind === "incidental") {
      const key = JSON.stringify([p.pair, p.channel]);
      if (p.onset - (last.get(key) ?? -Infinity) < 6) continue;
      last.set(key, p.onset);
    }
    attacks.push(p.signal);
  }
  assert.deepEqual(expected.attacks, attacks, "lost or invented attack");
  assert.deepEqual(expected.marks, marks, "lost contact");
  assert.deepEqual(expected.responses, responses, "false bounce");
}

test("C4 Mechanic calibration retains a second score at five ticks", () => {
  const strike = (tick: number, signal: number): Pulse => ({
    id: [1, 1, 1, 1, 1, tick, 1],
    incident: 3,
    contributors: [6, 4],
    pair: [
      [1, 1, 1],
      [1, 2, 1],
    ],
    part: 1,
    emitter: [1, 2, 1],
    channel: "bell",
    pitch: "low",
    kind: "score",
    onset: tick,
    end: tick + 1,
    contact: [512, 0, 0, 1, 3],
    signal,
    receiver: [1, 3, 1],
    energy: [10, 7, 4],
    response: "accepted",
  });
  const contacts = [strike(120, 1), strike(125, 2)];
  const clean = { attacks: [1, 2], marks: [1, 2], responses: [1, 2] };
  checkCues(contacts, clean);
  assert.throws(() => checkCues(contacts, { ...clean, attacks: [1] }), /lost or invented attack/);
});

type Envelope = {
  match: number;
  epoch: number;
  contest: number;
  phase: "Run";
  phaseRevision: number;
  intendedTick: number;
  bindingGeneration: number;
  timingEpoch: number;
  inputRevision: number;
  sequence: number;
};
type Intent =
  | { tag: "motion"; axes: [number, number]; held: number; edges: [number, string][] }
  | { tag: "handle"; target: Ref; part: number; socket: number; verb: string }
  | {
      tag: "stamp";
      kind: "Amend";
      recipe: [number, number, number];
      pose: [number, number, number];
      target: Ref;
      expectedRevision: number;
      request: number;
    }
  | { tag: "release"; target: Ref; socket: number };
type Command = Envelope & { intent: Intent };
type Disposition = {
  request: number;
  tick: number;
  state: "refused" | "reserved" | "applied";
  reason: string;
  reservation: number;
  delta: number;
  affected: Ref[];
  revision: number;
};
type Event = {
  id: EventID;
  kind: string;
  subject: Ref;
  emitter: Ref;
  target: Ref;
  owner: number | null;
  actor: number | string | null;
  action: number | null;
  parents: [string, number][];
  reason: string;
  change: [string, string];
  socket: number;
};
type Attachment = [role: string, localX: number, localY: number];
type Gate = [
  name: string,
  D: string,
  follow: string,
  seal: boolean,
  U: number,
  O: number,
  S: number,
  presses: number[],
  ingress: number,
];
type Result = [
  name: string,
  step: number | null,
  actor: string,
  sample: number | null,
  effect: string,
  resume: number | null,
];
type Packet = {
  packet: "C4.v1";
  owner: "Mechanic";
  input: {
    binding: [number, number];
    opening: { composition: number; placement: number; stampOrdinal: number };
    commands: Command[];
    liveTarget: Ref;
    custody: {
      request: number;
      tick: number;
      originalCutoff: number;
      ingress: number;
      payloadDigest: string;
    };
    answers: Disposition[];
    delivery: string[];
    events: Event[];
    takes: Pulse[][];
    missed: [number, number];
    support: {
      ref: Ref;
      binding: number;
      tick: number;
      offsetMs: number;
      transform: number[];
      anchors: Attachment[];
      reach: number;
      acquire: number;
      release: number;
      paints: number[];
    };
    warning: {
      incident: number;
      seat: number;
      generation: number;
      control: number;
      support: Ref;
      revision: number;
      coverage: number;
      pulses: number[][];
      visible: [first: number, through: number];
      lossAt?: number;
      controls: string[];
      last: number;
    };
    stop: {
      D: number;
      F: number;
      L: number;
      K: number;
      H: number;
      R: number;
      timingEpoch: number;
      frozen: number;
      mask: number;
      seal: string;
      prefix: number[][];
    };
    gates: Gate[];
    recovery: {
      field: number[][];
      page: number[][];
      sections: number[];
      history: number[][];
      branch: string[];
    };
  };
  expected: {
    aim: { reason: string; cost: number; anchor: boolean; cue: boolean; score: number; retry: Ref };
    replies: string[];
    deltas: number[];
    balance: number;
    cooldownUntil: number;
    ownership: (number | null)[];
    chain: number[];
    separate: string[];
    cues: Cue[];
    attached: Attachment[];
    trace: number[];
    missedGrip: { paints: number[]; trace: number[]; active: boolean; targets: number[] };
    hitArea: boolean;
    outcomes: Result[];
    handback: {
      seat: number;
      prior: number;
      generation: number;
      settled: number;
      sync: number;
      explicit: boolean;
      ordinary: number;
    };
    closure: {
      order: string[];
      display: number;
      warning: number;
      coverage: number;
      through: number;
      lastEdge: number;
      ingress: number;
      deadline: number;
      force: number;
      cost: number;
    };
    frame: {
      tick: number;
      phase: string;
      deadline: number;
      presentationRevision: number;
      ack: number;
      bindings: number[][];
      poses: number[][];
      supports: Ref[];
      windows: number[][];
      conditions: string[];
      budgets: number[];
      finishMask: number;
      scores: number[];
    };
    ledger: {
      boardDigest: string;
      maker: number;
      travel: number[];
      opening: number;
      gauge: string;
      outcomes: number[];
      delta: number;
      totals: number[];
      compositionDigest: string;
      observed: EventID[];
    };
    restore: {
      snapshot: number;
      archive: number;
      long: number;
      actor: number | string;
      replayCues: number;
      replayDelta: number;
      parent: string;
    };
  };
  refusals: { case: string; reason: string }[];
};

const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const read = (): Packet =>
  JSON.parse(readFileSync(new URL("./proposal.json", import.meta.url), "utf8"));

function checkCommand(p: Packet) {
  const { binding, opening, commands, liveTarget, custody, answers, delivery } = p.input;
  const out = p.expected;
  assert.deepEqual(binding, [6, 9]);
  assert.deepEqual(opening, { composition: 8, placement: 5, stampOrdinal: 1 });
  assert.equal(commands.length, 4);
  for (const [i, command] of commands.entries()) {
    const { intent, ...header } = command;
    assert.deepEqual(
      header,
      {
        match: 42,
        epoch: 2,
        contest: 1,
        phase: "Run",
        phaseRevision: 7,
        intendedTick: 60 + i,
        bindingGeneration: binding[1],
        timingEpoch: 4,
        inputRevision: 3,
        sequence: 21 + i,
      },
      "binding or epoch",
    );
    assert.equal(intent.tag, ["motion", "handle", "release", "stamp"][i]);
  }
  assert.deepEqual(commands[0].intent, {
    tag: "motion",
    axes: [-1, 1],
    held: 1,
    edges: [
      [50, "jump"],
      [51, "release"],
    ],
  });
  assert.deepEqual(commands[1].intent, {
    tag: "handle",
    target: [1, 11, 2],
    part: 4,
    socket: 2,
    verb: "grip",
  });
  assert.deepEqual(commands[2].intent, { tag: "release", target: [1, 11, 2], socket: 2 });
  assert.deepEqual(liveTarget, [1, 11, 3], "slot reuse");
  assert.deepEqual(
    out.aim,
    { reason: "target changed", cost: 0, anchor: false, cue: false, score: 0, retry: liveTarget },
    "stale grip",
  );
  const stamp = commands[3];
  assert.deepEqual(stamp.intent, {
    tag: "stamp",
    kind: "Amend",
    recipe: [7, 5, 1],
    pose: [2048, 1024, 0],
    target: [1, 5, 1],
    expectedRevision: 8,
    request: 31,
  });
  assert.deepEqual(
    custody,
    { request: 31, tick: 63, originalCutoff: 76, ingress: 70, payloadDigest: digest(stamp) },
    "custody",
  );
  const applied = {
    request: 31,
    tick: 63,
    state: "applied",
    reason: "accepted",
    reservation: 0,
    delta: -1,
    affected: [[1, 5, 1]],
    revision: 9,
  };
  assert.deepEqual(
    answers,
    [
      applied,
      ...[
        "blocked gate",
        "unfree socket",
        "target changed",
        "no clearance",
        "too far",
        "occupied support",
        "conflict",
        "exhausted",
        "expired",
      ].map((reason, i) => ({
        ...applied,
        request: 32 + i,
        state: "refused",
        reason,
        delta: 0,
        affected: [],
        revision: 8,
      })),
    ],
    "final disposition",
  );
  assert.deepEqual(delivery, ["custody", "custody", "final", "final", "custody"]);
  assert.deepEqual(
    out.replies,
    ["pending", "pending", "applied", "applied", "applied"],
    "final supersedes custody",
  );
  assert.deepEqual(out.deltas, [0, 0, -1, 0, 0], "double debit");
  assert.equal(out.balance, 3 + out.deltas.reduce((sum, d) => sum + d, 0));
  assert.equal(out.cooldownUntil, stamp.intendedTick + 45);
}

// Parent indices are zero-based offsets into the immutable ordered event
// list, not engine handles. Multiple transfers can meet at one observation.
function checkAncestry(p: Packet) {
  const { events } = p.input;
  const { ownership, chain, separate } = p.expected;
  const bird: Ref = [1, 5, 1],
    pin: Ref = [1, 6, 1],
    ferry: Ref = [1, 7, 2],
    runner: Ref = [1, 8, 1],
    wind: Ref = [1, 9, 1];
  assert.deepEqual(
    events.map((e) => e.id),
    [10, 63, 90, 91, 92, 93, 95, 110, 115].map((t) => [42, 2, 1, 7, 8, t, 1]),
    "event identity",
  );
  assert.deepEqual(
    events.map((e) => [e.kind, e.subject, e.emitter, e.target, e.socket]),
    [
      ["print", bird, bird, bird, 0],
      ["amend", bird, bird, bird, 1],
      ["wake", bird, bird, bird, 1],
      ["gust", wind, wind, pin, 0],
      ["pull", pin, bird, pin, 2],
      ["support", runner, ferry, runner, 3],
      ["cross", runner, runner, runner, 0],
      ["replace", bird, bird, bird, 1],
      ["amend", ferry, ferry, ferry, 2],
    ],
  );
  assert.deepEqual(
    events.map((e) => e.parents),
    [
      [],
      [["trait", 0]],
      [["trigger", 1]],
      [],
      [
        ["magnet", 2],
        ["wind", 3],
      ],
      [["transport", 4]],
      [["footing", 5]],
      [["supersedes", 1]],
      [],
    ],
    "missing transfer",
  );
  assert.deepEqual(
    events.map((e) => [e.owner, e.actor, e.action]),
    [
      [3, 3, 11],
      [3, 6, 31],
      [3, 4, 41],
      [null, null, null],
      [3, "heron", 41],
      [null, 2, 52],
      [null, 2, 52],
      [3, 5, 63],
      [null, 1, 71],
    ],
    "false attribution",
  );
  assert.deepEqual(
    events.map((e) => [e.reason, ...e.change]),
    [
      ["printed", "absent", "asleep"],
      ["magnetized", "plain", "magnetic"],
      ["handled", "asleep", "awake"],
      ["weather", "still", "gust"],
      ["combined", "locked", "open"],
      ["boarded", "air", "deck"],
      ["live traversal", "outside", "finished"],
      ["superseded", "magnetic", "plain"],
      ["resident", "plain", "rough"],
    ],
  );
  assert.deepEqual(
    ownership,
    events.map((e) => e.owner),
  );
  assert.deepEqual(chain, [0, 1, 2, 3, 4, 5, 6], "incomplete cause");
  assert.deepEqual(separate, ["wake", "cross"], "no connector without support");
}

function checkStrikes(p: Packet) {
  const { takes, missed } = p.input;
  const { cues } = p.expected;
  assert.equal(takes.length, 9);
  assert.equal(cues.length, takes.length);
  assert.deepEqual(missed, [119, 123]);
  for (const [i, take] of takes.entries()) {
    for (const pulse of take) {
      const {
        id,
        incident,
        contributors,
        pair,
        part,
        emitter,
        channel,
        pitch,
        kind,
        onset,
        end,
        contact,
        signal,
        receiver,
      } = pulse;
      assert.deepEqual(id, [42, 2, 1, 7, 8, onset, signal]);
      assert.deepEqual(
        [incident, contributors, part, emitter, end, contact, receiver],
        [77, [6, 4], 4, pair[1], onset + 1, [1024, 512, 0, 1, 3], [1, 30, 2]],
      );
      assert.equal(channel, i === 6 && signal === 3 ? "scrape" : "bell");
      assert.equal(
        pitch,
        i === 7 ? ["low", "middle", "high", "low", "middle", "high"][signal - 1] : "low",
      );
      assert.equal(kind, i < 3 || i >= 7 ? "score" : i === 3 ? "learned" : "incidental");
      assert.deepEqual(pair, [
        [1, i === 7 ? 10 + signal : 11, 3],
        [1, i === 6 && signal === 2 ? 21 : 20, 1],
      ]);
      assert.deepEqual(pulse.energy, i === 8 && signal === 2 ? [10, 2, 4] : [10, 7, 4]);
    }
    checkCues(take, cues[i]);
  }
  assert.deepEqual(
    takes.map((t) => t.map((p) => [p.onset, p.signal])),
    [
      ...[5, 6, 7, 5, 5, 6].map((gap) => [
        [120, 1],
        [120 + gap, 2],
      ]),
      [
        [120, 1],
        [121, 2],
        [122, 3],
        [127, 4],
      ],
      [1, 2, 3, 4, 5, 6].map((id) => [120, id]),
      [
        [120, 1],
        [120, 1],
        [121, 2],
        [122, 3],
      ],
    ],
    "strike coverage",
  );
}

function checkDeck(p: Packet) {
  const { support } = p.input;
  const { ref, binding, tick, offsetMs, transform, anchors, reach, acquire, release, paints } =
    support;
  assert.deepEqual(
    [ref, binding, tick, offsetMs, transform],
    [[1, 7, 2], 9, 200, 100, [0, 1, -1, 0, 2048, 1024]],
    "shared deck sample",
  );
  assert.deepEqual(
    anchors.map(([name]) => name),
    ["rider", "hand", "foot", "tool", "load", "grip", "rope", "socket"],
  );
  assert.deepEqual(
    anchors.map(([, x, y]) => [x, y]),
    [
      [0, 1024],
      [512, 1024],
      [0, 0],
      [512, 1024],
      [1024, 0],
      [512, 1024],
      [1024, 0],
      [1024, 0],
    ],
  );
  assert.deepEqual(
    p.expected.attached,
    anchors.map(([name, x, y]) => [name, 2048 - y, 1024 + x]),
    "split attachment",
  );
  assert.deepEqual([reach, acquire, release, paints], [198, 199, 201, [198, 200, 202]]);
  assert.deepEqual(p.expected.trace, [acquire, release], "detachment");
  assert.equal(p.expected.hitArea, false, "stale hit");
  assert.deepEqual(
    p.expected.missedGrip,
    { paints: [198, 202], trace: [acquire, release], active: false, targets: [] },
    "missed release",
  );
}

// Validate the two ordinary decisions independently of the literal stop table.
// A closure asserts the proof for these inputs. It cannot extend visibility.
function checkSteering(p: Packet) {
  const { warning, stop } = p.input;
  const { closure } = p.expected;
  const { order } = closure;
  const last = stop.D + 1;
  assert.equal(warning.last, last, "missing steering requirement");
  assert.deepEqual(warning.controls, ["jump", "steer"]);
  assert.equal(closure.warning, warning.revision);
  assert.equal(closure.coverage, warning.coverage);
  assert.equal(closure.display, warning.visible[0]);
  assert(closure.display + 30 <= stop.D, "late warning");
  assert(warning.visible[1] >= last, "warning ends before steering closure");
  assert(warning.lossAt === undefined || warning.lossAt > last, "revoked by steering closure");
  const closeD = order.indexOf("close D");
  const steer = order.indexOf("steer");
  const closed = order.indexOf("close D+1");
  assert(order.indexOf("jump") >= 0 && closeD > order.indexOf("jump"), "missing jump closure");
  assert(steer > closeD && closed > steer && closure.through === last, "missing steering closure");
  assert.equal(closure.deadline, last + 1 + 12, "moved steering cutoff");
  assert(closure.ingress < closure.deadline, "late steering closure");
  const check = order.indexOf("check");
  assert(check > closed && order.indexOf("force") > check, "force before revalidation");
  assert.equal(closure.force, stop.F, "rescheduled force");
}

test("C4 Mechanic r1 packet proves steering before force", () => {
  checkSteering(read());
});

test("C4 Mechanic r1 through 301 permits the choice, loss through closure blocks force", () => {
  const p = read();
  p.input.warning.visible = [240, 301];
  checkSteering(p);
  const committed = structuredClone(p.expected.closure);
  for (const lost of [300, 301]) {
    p.input.warning.lossAt = lost;
    assert.throws(() => checkSteering(p), /revoked by steering closure/);
    assert.deepEqual(p.expected.closure, committed);
  }
  p.input.warning.lossAt = 302;
  checkSteering(p);
});

function checkStop(p: Packet) {
  const { warning, stop, gates } = p.input;
  const { D, F, L, K, H, R } = stop;
  assert.deepEqual(
    warning,
    {
      incident: 85,
      seat: 6,
      generation: 9,
      control: 3,
      support: p.input.support.ref,
      revision: 4,
      coverage: 5,
      pulses: [
        [221, 1],
        [222, 2],
      ],
      visible: [240, 301],
      controls: ["jump", "steer"],
      last: 301,
    },
    "joint coverage",
  );
  assert.deepEqual([D, F, L, K, H, R], [300, 312, 12, 327, 313, 433]);
  assert.equal(D, F - L);
  assert.equal(H, D + 1 + 12);
  assert.equal(K, H + 15 - 1);
  assert.equal(R - H, 120);
  assert.deepEqual(
    [stop.timingEpoch, stop.frozen, stop.mask, stop.seal, stop.prefix],
    [4, 299, 63, digest(stop.prefix), [1, 2, 3, 4, 5, 6].map((s) => [s, s + 3, 327, 100 + s])],
    "unsealed K",
  );
  // All emergency timings are wall ticks relative to H. Each row is a fresh
  // history. A tie revokes usability but leaves the committed action intact.
  assert.deepEqual(
    gates,
    [
      ["common jump", "jump", "steer", true, 0, 0, 0, [], 0],
      ["blocked admission", "opposed", "conflict", true, 0, 0, 0, [], 0],
      ["overlap canceled", "jump", "opposed", true, 0, 0, 0, [], 0],
      ["gap after D", "jump", "gap", true, 15, 45, 90, [54], 60],
      ["tie", "held", "revoked", true, 15, 45, 90, [54], 60],
      ["fresh", "vacant", "neutral", true, 15, 45, 90, [44, 54], 60],
      ["late fresh", "vacant", "neutral", true, 15, 45, 90, [81], 88],
      ["short", "vacant", "neutral", true, 32, 62, 90, [], 0],
      ["cutoff", "vacant", "neutral", true, 15, 45, 90, [90], 105],
      ["unsealed", "vacant", "neutral", false, 15, 45, 90, [54], 60],
      ["miss", "neutral", "neutral", true, 0, 0, 0, [], 0],
      ["paused grip", "held", "lost", true, 15, 45, 90, [54], 60],
    ],
    "choice history",
  );
  assert.deepEqual(
    p.expected.outcomes,
    [
      ["common jump", D, "guest", null, "evaded", null],
      ["blocked admission", null, "none", null, "refused free", null],
      ["overlap canceled", D, "guest", null, "suppress child", null],
      ["gap after D", D + 1, "none", null, "suppress", null],
      ["tie", D, "guest", null, "suppress", null],
      ["fresh", D, "guest", 54, "evaded", R],
      ["late fresh", D, "guest", 81, "evaded", R],
      ["short", D, "cpu", null, "handover", R],
      ["cutoff", D, "none", null, "suppress", null],
      ["unsealed", null, "none", null, "interrupt", null],
      ["miss", D, "guest", null, "applied", null],
      ["paused grip", D + 1, "none", null, "suppress", null],
    ],
    "decision or restart",
  );
  assert.deepEqual(
    p.expected.handback,
    {
      seat: warning.seat,
      prior: 9,
      generation: 10,
      settled: F,
      sync: F + 1,
      explicit: true,
      ordinary: F + 2,
    },
    "handback",
  );
  assert.deepEqual(
    p.expected.closure,
    {
      order: ["display", "jump", "close D", "steer", "close D+1", "check", "force"],
      display: 240,
      warning: warning.revision,
      coverage: warning.coverage,
      through: D + 1,
      lastEdge: 105,
      ingress: D + 12,
      deadline: D + 14,
      force: F,
      cost: 1,
    },
    "closure",
  );
}

function checkRestore(p: Packet) {
  const { frame, ledger, restore } = p.expected;
  const { events, recovery, commands } = p.input;
  const { field, page, sections, history, branch } = recovery;
  assert.deepEqual(
    frame,
    {
      tick: 200,
      phase: "Run",
      deadline: 2400,
      presentationRevision: 10,
      ack: commands.at(-1)?.sequence,
      bindings: [1, 2, 3, 4, 5, 6].map((s) => [s, s + 3]),
      poses: [
        [7, 2, 2048, 1024],
        [8, 1, 1024, 1024],
      ],
      supports: [[1, 7, 2]],
      windows: [[199, 201]],
      conditions: ["gripping", "awake"],
      budgets: [2, 3, 2, 3, 2, 2],
      finishMask: 2,
      scores: [0, 0, 0, 0, 0, 0],
    },
    "frame evidence",
  );
  assert.deepEqual(
    ledger,
    {
      boardDigest: digest([42, 1, "start"]),
      maker: 2,
      travel: [1, 2, 3, 4, 5, 6],
      opening: 5,
      gauge: "open",
      outcomes: [0, 1, 0, 1, 0, 1],
      delta: 3,
      totals: [0, 3, 0, 0, 0, 0],
      compositionDigest: digest(p.input.opening),
      observed: events.slice(0, 7).map((e) => e.id),
    },
    "settled score",
  );
  assert.equal(ledger.delta, ledger.outcomes.filter((finish) => !finish).length);
  assert.deepEqual(field, [
    [72, 56],
    [64, 12],
    [24, 40],
    [6, 96],
    [64, 8],
    [72, 16],
    [1, 192],
  ]);
  assert.deepEqual(page, [
    [1, 128],
    [6, 64],
    [24, 40],
    [1, 192],
    [24, 16],
  ]);
  assert.deepEqual(history, [
    [2160, 48],
    [2400, 112],
    [1, 16384],
  ]);
  const size = (rows: number[][]) => rows.reduce((sum, [n, bytes]) => sum + n * bytes, 0);
  assert.deepEqual(sections, [4096, 4096, size(field), 24 * size(page)], "section overflow");
  assert.deepEqual(
    branch,
    [digest(ledger), digest([digest(ledger), "CPU", 6, 9])],
    "branch continuity",
  );
  assert.deepEqual(
    restore,
    {
      snapshot: sections.reduce((a, b) => a + b),
      archive: size(history),
      long: 24 * 384 * 1024,
      actor: "CPU",
      replayCues: 0,
      replayDelta: 0,
      parent: branch[0],
    },
    "replay ownership",
  );
  assert.deepEqual([restore.snapshot, restore.archive, restore.long], [65536, 388864, 9437184]);
}

const probes: [string, string, (p: Packet) => void, (p: Packet) => void][] = [
  [
    "skipped grip",
    "missed release",
    checkDeck,
    (p) => {
      p.expected.missedGrip.active = true;
    },
  ],
  [
    "early return",
    "handback",
    checkStop,
    (p) => {
      p.expected.handback.ordinary = 311;
    },
  ],
  [
    "truncated",
    "closure",
    checkStop,
    (p) => {
      p.expected.closure.through = 300;
    },
  ],
  [
    "reuse",
    "stale grip",
    checkCommand,
    (p) => {
      p.expected.aim.anchor = true;
    },
  ],
  [
    "spoof",
    "binding or epoch",
    checkCommand,
    (p) => {
      p.input.commands[0].bindingGeneration++;
    },
  ],
  [
    "custody",
    "custody",
    checkCommand,
    (p) => {
      p.input.custody.ingress = 76;
    },
  ],
  [
    "repeat",
    "double debit",
    checkCommand,
    (p) => {
      p.expected.deltas[3] = -1;
    },
  ],
  [
    "lost edge",
    "missing transfer",
    checkAncestry,
    (p) => {
      p.input.events[6].parents = [];
    },
  ],
  [
    "rival cause",
    "missing transfer",
    checkAncestry,
    (p) => {
      p.input.events[4].parents.pop();
    },
  ],
  [
    "owner",
    "false attribution",
    checkAncestry,
    (p) => {
      p.input.events[2].actor = 3;
    },
  ],
  [
    "unknown",
    "false attribution",
    checkAncestry,
    (p) => {
      p.input.events[3].actor = 4;
    },
  ],
  [
    "chatter",
    "lost or invented attack",
    checkStrikes,
    (p) => {
      p.expected.cues[4].attacks.push(2);
    },
  ],
  [
    "score",
    "lost or invented attack",
    checkStrikes,
    (p) => {
      p.expected.cues[0].attacks.pop();
    },
  ],
  [
    "learned",
    "lost or invented attack",
    checkStrikes,
    (p) => {
      p.expected.cues[3].attacks.pop();
    },
  ],
  [
    "six voices",
    "lost or invented attack",
    checkStrikes,
    (p) => {
      p.expected.cues[7].attacks.pop();
    },
  ],
  [
    "bounce",
    "false bounce",
    checkStrikes,
    (p) => {
      p.expected.cues[8].responses.push(2);
    },
  ],
  [
    "missed paint",
    "lost contact",
    checkStrikes,
    (p) => {
      p.expected.cues[8].marks.splice(1, 1);
    },
  ],
  [
    "offset",
    "split attachment",
    checkDeck,
    (p) => {
      p.expected.attached[5][1] += 102;
    },
  ],
  [
    "release",
    "stale hit",
    checkDeck,
    (p) => {
      p.expected.hitArea = true;
    },
  ],
  [
    "vacancy",
    "decision or restart",
    checkStop,
    (p) => {
      p.expected.outcomes[3][1] = 300;
    },
  ],
  [
    "early",
    "decision or restart",
    checkStop,
    (p) => {
      p.expected.outcomes[5][3] = 44;
    },
  ],
  [
    "seal",
    "unsealed K",
    checkStop,
    (p) => {
      p.input.stop.prefix[0][2]--;
    },
  ],
  [
    "motion",
    "decision or restart",
    checkStop,
    (p) => {
      p.expected.outcomes[5][5] = 432;
    },
  ],
  [
    "substitution",
    "decision or restart",
    checkStop,
    (p) => {
      p.expected.outcomes[7][2] = "guest";
    },
  ],
  [
    "score replay",
    "settled score",
    checkRestore,
    (p) => {
      p.expected.ledger.delta *= 2;
    },
  ],
  [
    "overflow",
    "section overflow",
    checkRestore,
    (p) => {
      p.input.recovery.sections[2]++;
    },
  ],
  [
    "orphan",
    "branch continuity",
    checkRestore,
    (p) => {
      p.input.recovery.branch.shift();
    },
  ],
  [
    "actor replay",
    "replay ownership",
    checkRestore,
    (p) => {
      p.expected.restore.actor = 6;
    },
  ],
  [
    "short warning",
    "warning ends before steering closure",
    checkSteering,
    (p) => {
      p.input.warning.visible[1] = 300;
    },
  ],
  [
    "loss tied with steering",
    "revoked by steering closure",
    checkSteering,
    (p) => {
      p.input.warning.lossAt = 301;
    },
  ],
  [
    "steering gap",
    "missing steering closure",
    checkSteering,
    (p) => {
      p.expected.closure.order.splice(4, 1);
    },
  ],
  [
    "steering cutoff",
    "late steering closure",
    checkSteering,
    (p) => {
      p.expected.closure.ingress = p.expected.closure.deadline;
    },
  ],
  [
    "premature force",
    "force before revalidation",
    checkSteering,
    (p) => {
      p.expected.closure.order.splice(5, 2, "force", "check");
    },
  ],
];

test("C4 Mechanic portable records and exact refusals", () => {
  const p = read();
  assert.deepEqual(Object.keys(p), ["packet", "owner", "input", "expected", "refusals"]);
  assert.deepEqual([p.packet, p.owner], ["C4.v1", "Mechanic"]);
  assert.deepEqual(
    p.refusals,
    probes.map(([name, reason]) => ({ case: name, reason })),
  );
  for (const check of [
    checkCommand,
    checkAncestry,
    checkStrikes,
    checkDeck,
    checkStop,
    checkRestore,
  ])
    check(p);
});

for (const [name, reason, check, mutate] of probes) {
  test(`C4 Mechanic rejects ${name}`, () => {
    const copy = read();
    check(copy);
    mutate(copy);
    assert.throws(() => check(copy), new RegExp(reason));
  });
}
