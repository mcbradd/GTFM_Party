import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

type Stroke = {
  id: number;
  tick: number;
  ordinal: number;
  emitter: number;
  striker: number;
  receiver: number;
  pitch: string;
  signal: number;
  response: string;
  contributors: number[];
  onset: number;
  end: number;
};

type Trial = {
  name: string;
  score: [number, string][];
  wake: number | null;
  sources: Stroke[];
  delivery: number[];
};

type Outcome = {
  name: string;
  progress: number[];
  brackets: number[];
  result: string;
  sleeper: string;
  page: boolean;
  mastery: boolean;
  gaps: number[];
  difference: number | null;
  next: string;
  captions: number[];
  attacks: number[];
  marks: number[];
};

// Independent of identity, timing of playback and arrival. Collapse retransmissions
// by physical source first. Each tick then has one set of qualified pitches.
function checkTrial(t: Trial, out: Outcome) {
  assert.equal(out.name, t.name);
  const seen = new Set<number>();
  const groups = new Map<number, Set<string>>();
  const signals: number[] = [];
  for (const id of t.delivery) {
    if (seen.has(id)) continue;
    seen.add(id);
    const s = t.sources.find((source) => source.id === id);
    assert(s, "unknown report");
    assert.equal(s.receiver, 20, "wrong receiver");
    assert.equal(s.contributors.length, 2, "missing contributor");
    assert.equal(s.onset, s.tick, "shifted attack");
    assert.equal(s.end, s.tick + 1);
    const pitches = groups.get(s.tick) ?? new Set<string>();
    if (s.response === "goal") pitches.add(s.pitch);
    groups.set(s.tick, pitches);
    signals.push(s.signal);
  }
  assert.equal(seen.size, t.sources.length, "missing strike");
  signals.sort((a, b) => a - b);
  for (const channel of [out.marks, out.captions, out.attacks]) {
    assert.deepEqual(channel, signals, "lost or doubled strike");
  }

  let steps: number[] = [];
  const progress: number[] = [];
  const brackets: number[] = [];
  for (const [tick, notes] of [...groups].sort(([a], [b]) => a - b)) {
    if (notes.size > 1) {
      brackets.push(tick);
      steps = [];
    } else if (notes.has("L")) {
      steps = [tick];
    } else if (notes.size === 1) {
      if (notes.has("LMH"[steps.length])) steps.push(tick);
      else steps = [];
    }
    progress.push(steps.length);
  }
  assert.deepEqual(out.brackets, brackets, "lost chord");
  assert.deepEqual(out.progress, progress, "false step");
  assert.equal(out.next, "LMH"[steps.length] ?? "done");
  const [low, middle, high] = steps;
  const complete = low < middle && middle < high;
  const gaps = complete ? [middle - low, high - middle] : [];
  const difference = complete ? Math.abs(gaps[0] - gaps[1]) : null;
  assert.deepEqual(out.gaps, gaps, "wrong spans");
  assert.equal(out.difference, difference, "wrong difference");
  const awake = t.wake !== null && t.wake <= (high ?? Math.max(...groups.keys()));
  const page = complete && !awake;
  const mastery = page && difference !== null && difference <= 15;
  assert.equal(out.sleeper, awake ? "awake" : "asleep", "ignored wake");
  assert.equal(out.page, page, "unearned or missing page");
  assert.equal(out.mastery, mastery, "wrong mastery");
  assert.equal(out.result, awake ? "wake" : mastery ? "mastery" : page ? "page" : "retry");
}

function checkBoundary(ticks: number[], wake: number | null, page: boolean, mastery: boolean) {
  const [a, b, c] = ticks;
  const signals = [101, 102, 103];
  checkTrial(
    {
      name: "control",
      wake,
      delivery: [3, 2, 1, 1],
      score: ticks.map((tick, i) => [tick, "LMH"[i]]),
      sources: ticks.map((tick, i) => ({
        id: i + 1,
        tick,
        ordinal: 80 - i,
        emitter: 51 + i,
        striker: 61 + i,
        receiver: 20,
        pitch: "LMH"[i],
        signal: signals[i],
        response: "goal",
        contributors: [201 + i, 301 + i],
        onset: tick,
        end: tick + 1,
      })),
    },
    {
      name: "control",
      progress: [1, 2, 3],
      brackets: [],
      next: "done",
      gaps: [b - a, c - b],
      difference: Math.abs(a + c - 2 * b),
      page,
      mastery,
      sleeper: wake === null ? "asleep" : "awake",
      result: wake !== null ? "wake" : mastery ? "mastery" : "page",
      captions: signals,
      attacks: signals,
      marks: signals,
    },
  );
}

test("Dispatch-B | both directions, asleep and waking on the last strike", () => {
  for (const [end, seal] of [
    [194, true],
    [195, true],
    [196, false],
  ] as const) {
    for (const mid of [150, end - 30]) {
      checkBoundary([120, mid, end], null, true, seal);
      checkBoundary([120, mid, end], end, false, false);
    }
  }
  assert.throws(() => checkBoundary([120, 165, 195], 195, true, true), /unearned or missing page/);
  assert.throws(() => checkBoundary([120, 166, 196], null, true, true), /wrong mastery/);
  assert.throws(() => checkBoundary([120, 150, 195], null, true, false), /wrong mastery/);
});

type Fault = [string, string, number, (t: Trial, o: Outcome) => void];
const faults: Fault[] = [
  [
    "wake awards page",
    "unearned or missing page",
    19,
    (_, o) => {
      o.page = true;
    },
  ],
  [
    "reverse 16 earns seal",
    "wrong mastery",
    22,
    (_, o) => {
      o.mastery = true;
    },
  ],
  [
    "15 misses seal",
    "wrong mastery",
    16,
    (_, o) => {
      o.mastery = false;
    },
  ],
  [
    "chord sorted into melody",
    "false step",
    0,
    (_, o) => {
      o.progress = [1, 2, 3];
    },
  ],
  [
    "tie unmarked",
    "lost chord",
    2,
    (_, o) => {
      o.brackets = [];
    },
  ],
  [
    "two lows score twice",
    "false step",
    5,
    (_, o) => {
      o.progress[0] = 2;
    },
  ],
  [
    "other instrument wake lost",
    "ignored wake",
    11,
    (_, o) => {
      o.sleeper = "asleep";
    },
  ],
  [
    "damped high scores",
    "false step",
    9,
    (_, o) => {
      o.progress[2] = 3;
    },
  ],
  [
    "receiver split",
    "wrong receiver",
    0,
    (t) => {
      t.sources[5].receiver++;
    },
  ],
  [
    "merged contact",
    "lost or doubled strike",
    0,
    (_, o) => {
      o.marks.pop();
    },
  ],
  [
    "missing transfer",
    "missing contributor",
    0,
    (t) => {
      t.sources[1].contributors.pop();
    },
  ],
  [
    "lost delivery",
    "missing strike",
    0,
    (t) => {
      t.delivery.shift();
    },
  ],
  [
    "late attack",
    "shifted attack",
    1,
    (t) => {
      t.sources[1].onset++;
    },
  ],
];

function fingerprint(rows: unknown[]) {
  return createHash("sha256").update(JSON.stringify(rows)).digest("hex");
}

test("Dispatch-B | signed Matter take order, source identity, awards and refusals", () => {
  const file = new URL("proposal.json", import.meta.url);
  if (!existsSync(file)) return checkBoundary([120, 165, 195], 195, true, true);
  const bytes = readFileSync(file, "utf8");
  assert(bytes.endsWith("\n") && !bytes.includes("\r"));
  const { packet, owner, input, expected, refusals } = JSON.parse(bytes);
  assert.equal(packet, "C4.v1");
  assert.equal(owner, "Dispatch-B");
  assert.equal(input.bell.plate, "B5");
  assert.equal(input.bell.commission, "Three Shells");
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
  const takes: Trial[] = input.bell.trials;
  const outcomes: Outcome[] = expected.bell.trials;
  assert.equal(takes.length, 24);
  assert.equal(outcomes.length, 24);
  assert.equal(
    fingerprint(takes),
    "4a3872626de6f811882d64d929ec2b7a9e25ee775eb791262c2675f2279cb224",
    "Matter source drift",
  );
  for (const [i, t] of takes.entries()) {
    const out = outcomes[i];
    checkTrial(t, out);
    for (let offset = 1; offset <= t.sources.length; offset++) {
      const shifted = structuredClone(t);
      const size = t.sources.length;
      for (const [j, s] of shifted.sources.entries()) {
        const k = (j + offset) % size;
        s.id = 1000 + k;
        s.ordinal = 10 + k;
        s.emitter = 400 + size - k;
        s.striker = 500 + k;
      }
      shifted.delivery = shifted.sources.map((s) => s.id).sort((a, b) => a - b);
      shifted.delivery.push(shifted.delivery[0]);
      checkTrial(shifted, out);
    }
  }
  assert.equal(
    fingerprint(outcomes),
    "f84a2629479723fce4901cff9ecba18a6e309f913cec06b2ba1f376c3fa3203a",
    "Matter expected drift",
  );

  // Playback is a separate observation of the ordered frame. The events
  // remain ordered even if the first two audible attacks arrive reversed.
  const ordered = takes[1];
  assert.equal(ordered.name, "ordered frame");
  const { picture, delayMs, ticks } = input.bell.audio;
  assert.deepEqual(
    ticks,
    ordered.sources.map((s) => s.tick),
  );
  assert.deepEqual(picture, [0, 0, 100]);
  assert.deepEqual(delayMs, [50, 10, 50]);
  const heard = ordered.sources.map((_, i) => picture[i] + delayMs[i] * 3);
  assert(heard[1] < heard[0] && heard[0] < heard[2]);
  const playback = expected.bell.playback;
  for (const [mode, attacks, proof] of [
    ["mute", [], "facts only"],
    ["masked", [101, 103], "reject loss"],
    ["delayed", [102, 101, 103], "reject order"],
  ] as const) {
    assert.deepEqual(playback[mode], {
      attacks,
      proof,
      result: outcomes[1].result,
      marks: outcomes[1].marks,
    });
  }
  assert.deepEqual(
    refusals,
    faults.map(([label, reason]) => ({ case: label, reason })),
  );
  for (const [label, reason, i, plant] of faults) {
    const t = structuredClone(takes[i]);
    const o = structuredClone(outcomes[i]);
    plant(t, o);
    assert.throws(() => checkTrial(t, o), new RegExp(reason), label);
  }
});
