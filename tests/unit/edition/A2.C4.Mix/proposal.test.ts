import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const packet = new URL("proposal.json", import.meta.url);
type Kind = "incidental" | "taught" | "scored";
type Pitch = "low" | "middle" | "high";
const pitches: Pitch[] = ["low", "middle", "high"];
function strike(signal: number, tick: number, kind: Kind, emitter = 1, channel = "goal") {
  return {
    signal,
    contributors: [signal],
    tick,
    ordinal: signal,
    kind,
    channel,
    emitter,
    receiver: 7,
    striker: emitter + 10,
    part: 1,
    point: [emitter, 0],
    pitch: pitches[(signal - 1) % 3],
    onset: tick,
    end: tick + 4,
    sustain: false,
    sent: 8,
    damping: 3,
    received: 5,
    threshold: 5,
    reason: "at threshold",
    accepted: true,
  };
}
type Strike = ReturnType<typeof strike>;
function repeat(kind: Kind, gap: number, otherPair = false, otherChannel = false) {
  const first = strike(1, 120, kind);
  const second = strike(2, 120 + gap, kind, otherPair ? 2 : 1, otherChannel ? "rim" : "goal");
  second.pitch = first.pitch;
  return [first, second];
}
const ids = [1, 2, 3, 4, 5, 6];
const trials = [
  repeat("incidental", 5),
  repeat("incidental", 6),
  repeat("incidental", 7),
  repeat("incidental", 5, true),
  repeat("incidental", 5, false, true),
  repeat("scored", 5),
  repeat("scored", 6),
  repeat("scored", 7),
  repeat("taught", 5),
  repeat("taught", 6),
  repeat("taught", 7),
  [strike(1, 120, "scored")],
  ids.map((id) => strike(id, 120, "taught", id)),
];
type Beat = [number, Pitch];
type Song = { beats: Beat[]; wake: number | null };
function melody(a: number, b: number, wake: number | null = null): Song {
  return {
    beats: [
      [120, "low"],
      [120 + a, "middle"],
      [120 + a + b, "high"],
    ],
    wake,
  };
}
const songs: Song[] = [
  melody(0, 2),
  melody(1, 1),
  melody(1, 1, 122),
  {
    beats: [
      [120, "low"],
      [120, "low"],
    ],
    wake: null,
  },
  {
    beats: [
      [120, "low"],
      [121, "high"],
      [122, "low"],
    ],
    wake: null,
  },
  melody(20, 34),
  melody(20, 35),
  melody(20, 36),
  melody(34, 20),
  melody(35, 20),
  melody(36, 20),
];
function result({ beats, wake }: Song) {
  const ticks = [...new Set(beats.map(([tick]) => tick))].sort((a, b) => a - b);
  let steps: number[] = [];
  const brackets: number[] = [];
  for (const tick of ticks) {
    const notes = new Set(beats.filter(([t]) => t === tick).map(([, pitch]) => pitch));
    if (notes.size > 1) {
      brackets.push(tick);
      steps = [];
    } else if (notes.has(pitches[steps.length])) steps.push(tick);
    else steps = notes.has("low") ? [tick] : [];
  }
  const [a, b, c] = steps;
  const won = steps.length === 3 && (wake === null || wake > c);
  return {
    contacts: beats.length,
    brackets,
    steps,
    won,
    mastery: won && Math.abs(c - b - (b - a)) <= 15,
  };
}
const input = {
  clockHz: 60,
  incident: "one-based trial index",
  event: { match: 1, epoch: 1, contest: 1, phaseRevision: 1, compositionRevision: 1 },
  trials,
  missedBounce: { trial: 12, tick: 125, contact: false },
  redelivery: { trial: 13, signals: [6, 5, 4, 3, 2, 1, 1] },
  roles: [
    { owner: 3, operator: 4, contributors: [2, 3] },
    { owner: 4, operator: 3, contributors: [2, 3] },
    { owner: 3, operator: null, contributors: [] },
  ],
  causes: [
    { id: 2, kind: "amend", seat: 6, tick: 40 },
    { id: 3, kind: "wake", seat: "operator", tick: 48 },
  ],
  command: { request: 8, action: "aim", contest: 1, slot: 2, generation: 3, currentGeneration: 4 },
  receipts: ["custody", "target changed", "custody", "target changed"],
  bell: { plate: "B5", songs, delayMs: [50, 10, 50], sameFrame: [1, 2] },
};
const refusals = [
  { case: "drop scored pulse at tick 125", reason: "required onset missing" },
  { case: "six tones share an unregistered attack", reason: "independent required sources" },
  { case: "claim pull from wake alone", reason: "missing amendment edge" },
  { case: "owner fills absent operator", reason: "unknown actor" },
  { case: "slot reused during aim sounds success", reason: "target changed" },
  { case: "late custody reopens final response", reason: "duplicate receipt" },
  { case: "120/120/122 counts as melody", reason: "chord" },
  { case: "middle heard first at 50/10/50 ms delays", reason: "reversed order" },
];
function control() {
  const audible = [
    [1],
    [1, 2],
    [1, 2],
    [1, 2],
    [1, 2],
    [1, 2],
    [1, 2],
    [1, 2],
    [1, 2],
    [1, 2],
    [1, 2],
    [1],
    [...ids],
  ];
  const lasting = trials.map((rows) =>
    rows.map((s) => ({
      id: s.signal,
      emitter: s.emitter,
      receiver: s.receiver,
      contributors: [...s.contributors],
      onset: s.onset,
      end: s.end,
      mark: `${s.pitch} notch`,
      caption: [s.signal, s.pitch, s.received].join(" "),
    })),
  );
  return {
    packet: "C4.v1",
    owner: "Mix",
    input: structuredClone(input),
    expected: {
      audible,
      lasting,
      muted: { attacks: [], lasting: structuredClone(lasting), bell: songs.map(result) },
      credit: [
        { seal: 3, actor: 4, parents: [2, 3] },
        { seal: 4, actor: 3, parents: [2, 3] },
        { seal: 3, actor: null, parents: [] },
      ],
      final: {
        request: 8,
        state: "refused",
        reason: "target changed",
        delta: 0,
        score: 0,
        attacks: [],
        corrections: 1,
      },
      bell: songs.map(result),
      heardOrder: [2, 1, 3],
      rejectPlayback: true,
    },
    refusals,
  };
}
type Vector = ReturnType<typeof control>;
function admit(rows: Strike[]) {
  const admitted: Strike[] = [];
  for (const s of rows) {
    if (admitted.some((a) => a.signal === s.signal)) continue;
    if (
      s.kind === "incidental" &&
      admitted.some(
        (a) =>
          a.kind === "incidental" &&
          a.striker === s.striker &&
          a.emitter === s.emitter &&
          a.channel === s.channel &&
          Math.abs(s.tick - a.tick) < 6,
      )
    )
      continue;
    admitted.push(s);
  }
  return admitted.map((s) => s.signal).sort((a, b) => a - b);
}
function check(v: Vector) {
  for (const [i, rows] of v.input.trials.entries()) {
    const delivered = i === 12 ? v.input.redelivery.signals.map((id) => rows[id - 1]) : rows;
    assert.deepEqual(v.expected.audible[i], admit(delivered), `attack IDs trial ${i + 1}`);
    for (const s of rows) assert.equal(s.received, s.sent - s.damping);
  }
  for (const [i, role] of v.input.roles.entries()) {
    const credit = v.expected.credit[i];
    assert.equal(credit.seal, role.owner);
    assert.equal(credit.actor, role.operator);
    assert.deepEqual(credit.parents, role.operator === null ? [] : [2, 3]);
    const contributors: number[] = role.contributors;
    for (const id of credit.parents)
      assert.ok(
        contributors.includes(id) && v.input.causes.some((c) => c.id === id),
        "missing transfer",
      );
  }
  assert.notEqual(v.input.command.currentGeneration, v.input.command.generation);
  assert.equal(v.expected.final.request, v.input.command.request);
  assert.equal(
    v.expected.final.reason,
    v.input.receipts.find((s) => s !== "custody"),
  );
  for (const [i, song] of v.input.bell.songs.entries()) {
    assert.deepEqual(v.expected.bell[i], result({ ...song, beats: [...song.beats].reverse() }));
  }
  const heard = songs[1].beats.map(([tick], i) => ({
    id: i + 1,
    at: (tick * 1000) / 60 + v.input.bell.delayMs[i],
  }));
  assert.deepEqual(
    v.expected.heardOrder,
    heard.sort((a, b) => a.at - b.at).map((h) => h.id),
  );
  assert.deepEqual(v, control());
}
function dropped() {
  const v = control();
  v.expected.audible[5].pop();
  return v;
}
test("Mix C4 | independent sources, attribution, repeated custody and Bell B5", () => {
  check(control());
  assert.throws(() => check(dropped()), /attack IDs trial 6/);
  assert.deepEqual(
    songs.map((s) => result(s).mastery),
    [false, true, false, false, false, true, true, false, true, true, false],
  );
  assert.deepEqual(
    songs.slice(0, 5).map((s) => result(s).steps),
    [[], [120, 121, 122], [120, 121, 122], [120], [122]],
  );
  const mutations: ((v: Vector) => void)[] = [
    (v) => v.expected.audible[1].pop(),
    (v) => v.expected.audible[11].push(2),
    (v) => (v.expected.audible[12] = [1]),
    (v) => v.input.roles[0].contributors.shift(),
    (v) => v.input.causes.pop(),
    (v) => v.expected.credit[0].parents.shift(),
    (v) => v.expected.lasting[12][5].contributors.pop(),
    (v) => (v.expected.credit[2].actor = 3),
    (v) => v.expected.final.score++,
    (v) => v.expected.final.corrections++,
    (v) => (v.expected.bell[0].won = true),
    (v) => (v.expected.rejectPlayback = false),
    (v) => v.expected.muted.lasting[12].pop(),
  ];
  for (const mutate of mutations) {
    const v = control();
    mutate(v);
    assert.throws(() => check(v), assert.AssertionError);
  }
});
test("Mix C4 | portable packet preserves both scores five ticks apart", () => {
  if (!existsSync(packet)) return check(dropped());
  const text = readFileSync(packet, "utf8");
  assert.ok(text.endsWith("\n") && !text.includes("\r"));
  check(JSON.parse(text));
});
