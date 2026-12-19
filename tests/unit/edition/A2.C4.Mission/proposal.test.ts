import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

type Note = "L" | "M" | "H" | "D" | "X";
type Score = [number, Note][];
type Strike = {
  id: number;
  tick: number;
  ordinal: number;
  pitch: string;
  onset: number;
  end: number;
  receiver: number;
  emitter: number;
  operator: number;
  owner: number;
  signal: number;
  contributors: number[];
  response: string;
  energy: number;
  loss: number;
  damping: number;
  received: number;
  threshold: number;
};
type Take = {
  name: string;
  score: Score;
  wake: number | null;
  sources: Strike[];
  delivery: number[];
};
type Result = {
  name: string;
  progress: number[];
  brackets: number[];
  sleeper: "asleep" | "awake";
  page: boolean;
  mastery: boolean;
  gaps: number[];
  difference: number | null;
  result: "wake" | "mastery" | "page" | "retry";
  next: string;
  marks: number[];
  attacks: number[];
  captions: number[];
};

// Derive the expected rhythm from the score alone, before looking at source IDs.
function readScore(score: Score, wake: number | null) {
  const ticks = [...new Set(score.map(([t]) => t))].sort((a, b) => a - b);
  const brackets: number[] = [];
  let beats: number[] = [];
  const actions = ticks.map((tick) => {
    const pitches = new Set(
      score.filter(([t, n]) => t === tick && n !== "D" && n !== "X").map(([, n]) => n),
    );
    if (pitches.size > 1) {
      beats = [];
      brackets.push(tick);
    } else if (pitches.has("L")) beats = [tick];
    else if (pitches.has("M")) beats = beats.length === 1 ? [beats[0], tick] : [];
    else if (pitches.has("H")) beats = beats.length === 2 ? [...beats, tick] : [];
    return { tick, steps: beats.length, next: ["L", "M", "H", "done"][beats.length] };
  });
  const [a, b, c] = beats;
  const complete = a < b && b < c;
  const gaps = complete ? [b - a, c - b] : [];
  const difference = complete ? Math.abs(gaps[0] - gaps[1]) : null;
  const awake = wake !== null && wake <= (c ?? ticks[ticks.length - 1]);
  const page = complete && !awake;
  const mastery = page && difference !== null && difference <= 15;
  return { actions, brackets, gaps, difference, awake, page, mastery };
}

function checkSteps(score: Score, progress: number[]) {
  assert.deepEqual(
    progress,
    readScore(score, null).actions.map((a) => a.steps),
    "wrong ordered steps",
  );
}

const tied: Score = [
  [120, "L"],
  [120, "M"],
  [122, "H"],
];
test("Mission | adjacent frames preserve three beats, swapped and repeated pitches do not", () => {
  checkSteps(
    [
      [120, "L"],
      [121, "M"],
      [122, "H"],
    ],
    [1, 2, 3],
  );
  checkSteps(
    [
      [120, "L"],
      [121, "H"],
      [122, "M"],
    ],
    [1, 0, 0],
  );
  checkSteps(
    [
      [120, "L"],
      [120, "L"],
      [121, "M"],
    ],
    [1, 2],
  );
  checkSteps(tied, [0, 0]);
  assert.throws(() => checkSteps(tied, [1, 2, 3]), /wrong ordered steps/);
});

function checkTake(t: Take, o: Result) {
  assert.equal(t.name, o.name);
  assert.equal(t.score.length, t.sources.length);
  assert.deepEqual(new Set(t.delivery), new Set(t.sources.map((s) => s.id)), "missing strike");
  const signals = t.sources.map((s, i) => {
    const [tick, note] = t.score[i];
    assert.equal(s.receiver, 20);
    assert.deepEqual([s.tick, s.onset, s.end], [tick, tick, tick + 1]);
    assert.equal(s.pitch, note === "D" ? "H" : note, "wrong shell");
    assert.equal(s.received, s.energy - s.loss - s.damping, "bad energy");
    assert.equal(
      s.response,
      s.received < s.threshold ? "damped" : s.pitch === "X" ? "other" : "goal",
    );
    assert.equal(
      s.response,
      note === "D" ? "damped" : note === "X" ? "other" : "goal",
      "unqualified strike",
    );
    assert.deepEqual([s.owner, s.operator], [3, 4], "wrong actor");
    assert.deepEqual(s.contributors, [201 + i, 301 + i], "missing attribution");
    return s.signal;
  });
  assert.equal(new Set(signals).size, t.sources.length, "signal reused");
  for (const actual of [o.attacks, o.marks, o.captions])
    assert.deepEqual(actual, signals, "lost contact");
  const r = readScore(t.score, t.wake);
  checkSteps(t.score, o.progress);
  assert.deepEqual(o.brackets, r.brackets, "missing bracket");
  assert.equal(o.next, r.actions.at(-1)?.next, "wrong next pitch");
  assert.deepEqual(o.gaps, r.gaps);
  assert.equal(o.difference, r.difference);
  assert.equal(o.sleeper, r.awake ? "awake" : "asleep", "missed wake");
  assert.equal(o.page, r.page, "invalid page");
  assert.equal(o.mastery, r.mastery, "invalid mastery");
  assert.equal(o.result, r.awake ? "wake" : r.mastery ? "mastery" : r.page ? "page" : "retry");
  return r.actions;
}

type Fault = [string, string, number, (t: Take, o: Result) => void];
const faults: Fault[] = [
  [
    "chord as melody",
    "wrong ordered steps",
    2,
    (_, o) => {
      o.progress = [1, 2, 3];
    },
  ],
  [
    "credit swapped middle and high",
    "wrong ordered steps",
    7,
    (_, o) => {
      o.progress = [1, 2, 3];
    },
  ],
  [
    "second low advances",
    "wrong ordered steps",
    5,
    (_, o) => {
      o.progress[0] = 2;
    },
  ],
  [
    "one low erased",
    "lost contact",
    5,
    (_, o) => {
      o.marks.shift();
    },
  ],
  [
    "keep prefix across chord",
    "wrong ordered steps",
    6,
    (_, o) => {
      o.progress[1] = 1;
    },
  ],
  [
    "unmarked chord",
    "missing bracket",
    0,
    (_, o) => {
      o.brackets = [];
    },
  ],
  [
    "ask for high after restart",
    "wrong next pitch",
    6,
    (_, o) => {
      o.next = "H";
    },
  ],
  [
    "score damped high",
    "unqualified strike",
    9,
    (t) => {
      t.sources[2].threshold = 7;
      t.sources[2].response = "goal";
    },
  ],
  [
    "ignore earlier wake",
    "missed wake",
    11,
    (_, o) => {
      o.sleeper = "asleep";
    },
  ],
  [
    "resolve before wake",
    "invalid page",
    17,
    (_, o) => {
      o.page = true;
    },
  ],
  [
    "seal at 16",
    "invalid mastery",
    22,
    (_, o) => {
      o.mastery = true;
    },
  ],
  [
    "deny seal at 15",
    "invalid mastery",
    16,
    (_, o) => {
      o.mastery = false;
    },
  ],
  [
    "drop resolving edge",
    "missing attribution",
    1,
    (t) => {
      t.sources[2].contributors.pop();
    },
  ],
  [
    "owner as operator",
    "wrong actor",
    1,
    (t) => {
      t.sources[2].operator = 3;
    },
  ],
  [
    "missing report",
    "missing strike",
    1,
    (t) => {
      t.delivery.shift();
    },
  ],
];

function digest(rows: unknown) {
  return createHash("sha256").update(JSON.stringify(rows)).digest("hex");
}
test("Mission | signed Bell B5 puzzle, per-tick actions, attribution and refusals", () => {
  const file = new URL("proposal.json", import.meta.url);
  if (!existsSync(file)) return checkSteps(tied, [1, 2, 3]);
  const bytes = readFileSync(file, "utf8");
  assert(bytes.endsWith("\n") && !bytes.includes("\r"));
  const { packet, owner, input, expected, refusals } = JSON.parse(bytes);
  assert.deepEqual(
    [packet, owner, input.bell.plate, input.bell.commission],
    ["C4.v1", "Mission", "B5", "Three Shells"],
  );
  assert.deepEqual(input.header, {
    match: 1,
    epoch: 2,
    contest: 1,
    phase: "Run",
    phaseRevision: 2,
    compositionRevision: 7,
    rateHz: 60,
  });
  assert.equal(expected.bell.message, "Together. Start again on low.");
  const takes: Take[] = input.bell.trials;
  const outcomes: Result[] = expected.bell.trials;
  assert.equal(takes.length, 24);
  assert.equal(outcomes.length, 24);
  const actions = takes.map((t, i) => {
    const frames = checkTake(t, outcomes[i]);
    const alternate = structuredClone(t);
    alternate.delivery.reverse();
    for (const s of alternate.sources) {
      s.ordinal = 100 - s.ordinal;
      s.emitter = 200 - s.emitter;
    }
    checkTake(alternate, outcomes[i]);
    return { name: t.name, frames };
  });
  assert.deepEqual(expected.bell.actions, actions);
  assert.equal(digest(takes), "4a3872626de6f811882d64d929ec2b7a9e25ee775eb791262c2675f2279cb224");
  assert.equal(
    digest(outcomes),
    "f84a2629479723fce4901cff9ecba18a6e309f913cec06b2ba1f376c3fa3203a",
  );
  assert.deepEqual(
    refusals,
    faults.map(([label, reason]) => ({ case: label, reason })),
  );
  for (const [label, reason, i, plant] of faults) {
    const t = structuredClone(takes[i]),
      o = structuredClone(outcomes[i]);
    plant(t, o);
    assert.throws(() => checkTake(t, o), new RegExp(reason), label);
  }
  // A separate receiver trace preserves short-interval real strikes. No debounce.
  const hits: Strike[] = input.triggers.contacts;
  assert.deepEqual(
    hits.map((s) => s.tick),
    [120, 125, 160, 166, 200, 207],
  );
  assert.deepEqual(
    expected.triggers,
    hits.map((s) => ({ signal: s.signal, onset: s.tick, contributors: s.contributors })),
  );
  assert.deepEqual(input.triggers.miss, { tick: 245, contact: false });
  assert.deepEqual(
    expected.triggers.map((s: Strike) => s.signal),
    [101, 102, 103, 104, 105, 106],
  );
  const { picture, delayMs, ticks } = input.bell.audio;
  assert.deepEqual(
    ticks,
    takes[1].sources.map((s) => s.tick),
  );
  assert.deepEqual(
    [picture, delayMs],
    [
      [0, 0, 100],
      [50, 10, 50],
    ],
  );
  const heard = takes[1].sources.map((s, i) => ({
    signal: s.signal,
    onset: picture[i] + 3 * delayMs[i],
  }));
  assert(heard[0].onset > heard[1].onset);
  const delayed = heard.sort((a, b) => a.onset - b.onset).map((s) => s.signal);
  const facts = { marks: outcomes[1].marks, result: outcomes[1].result };
  assert.deepEqual(expected.bell.playback, {
    mute: { ...facts, attacks: [], proof: "facts only" },
    masked: { ...facts, attacks: [101, 103], proof: "reject loss" },
    delayed: { ...facts, attacks: delayed, proof: "reject order" },
  });
  for (const [i, s] of hits.entries()) {
    assert.deepEqual(
      [s.signal, s.onset, s.response, s.operator, s.owner, s.contributors],
      [101 + i, s.tick, "accepted", 4, 3, [201 + i, 301 + i]],
    );
  }
  const { command, current, receipts } = input.aim;
  assert.equal(command.intent.target.slot, current.slot);
  assert.equal(command.intent.target.generation + 1, current.generation);
  const refusal = {
    request: 77,
    authorityTick: 111,
    state: "refused",
    reason: "target changed",
    reservation: 0,
    delta: 0,
    affected: [current],
    revision: 8,
  };
  assert.equal(command.intent.request, refusal.request);
  assert.deepEqual(receipts, [refusal, refusal]);
  assert.deepEqual(expected.aim, { receipt: refusal, cost: 0, score: 0, cues: [], next: "re-aim" });
});
