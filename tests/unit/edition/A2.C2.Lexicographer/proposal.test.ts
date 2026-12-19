import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

type Operation = [number, string, number, number, string, string];
type Reading = [number, number, number, number, number[], number[]];
type Signal = [
  number,
  number,
  number,
  "score" | "chatter",
  "low" | "middle" | "high" | null,
  number,
  number[],
  number,
  number,
  number | null,
  number,
];
type Beat = [number, string];
type BellCase = [Beat[], number | null];
type Verdict = [number, number[], boolean, boolean];

const consumers = ["rules", "Workshop", "Index", "presentation"] as const;
const operations: Operation[] = [
  [11, "wide", 101, 201, "clear rim", "broader landing"],
  [12, "magnetic", 102, 202, "nearby iron", "pin draws in"],
  [13, "noisy", 103, 203, "strike", "wider wake radius"],
  [14, "floating", 104, 204, "water", "supports rider"],
];
const base = {
  version: 1,
  sense: 7,
  noun: "snare drum",
  alias: "snare",
  form: 9,
  part: 100,
  cue: 200,
  hull: "box",
  dimensionsMm: [800, 400],
  socket: "top center",
  massG: 4000,
  material: "spring membrane",
  channels: ["support", "sound"],
  actuator: "recoil",
  need: "downward strike",
  exclusion: "blocked head",
  action: "bounce",
  rig: "skin compresses",
  sound: "snare tap",
  visible: "rider rises",
  stamps: 1,
};
const removed = [0, 11, 12, 13, 14];
const keys = removed.map((id) => operations.filter(([op]) => op !== id).map(([op]) => [op, 1]));

export function reading(drop: number): Reading {
  const kept = operations.filter(([op]) => op !== drop);
  return [
    drop === 11 ? 800 : 1200,
    drop === 12 ? 0 : 150,
    drop === 13 ? 1200 : 3000,
    drop === 14 ? 0 : 2000,
    [100, ...kept.map((op) => op[2])],
    [200, ...kept.map((op) => op[3])],
  ];
}

export function checkReading(row: Reading, drop: number) {
  assert.deepEqual(row, reading(drop), `consumer disagrees after removing operation ${drop}`);
}

const signals: Signal[] = [
  [1, 21, 31, "score", "low", 41, [51, 52], 120, 122, 3, 4],
  [2, 22, 31, "score", "low", 41, [53], 120, 122, 4, 3],
  [3, 23, 32, "score", "middle", 42, [54], 120, 122, null, 2],
  [4, 24, 33, "score", "high", 43, [55], 120, 122, 1, 5],
  [5, 25, 34, "score", "middle", 44, [56], 120, 122, 2, 6],
  [6, 26, 35, "score", "low", 45, [57], 120, 122, 6, 1],
  [7, 21, 31, "score", "low", 41, [58], 125, 127, 3, 4],
  [8, 22, 31, "score", "low", 41, [59], 126, 128, 4, 3],
  [9, 23, 32, "score", "middle", 42, [60], 127, 129, null, 2],
  [10, 29, 39, "chatter", null, 46, [61], 120, 122, 5, 1],
  [11, 29, 39, "chatter", null, 46, [62], 125, 127, 5, 1],
];

const bells: BellCase[] = [];
const results: Verdict[] = [];
function bell(beats: Beat[], result: Verdict, wake: number | null = null) {
  bells.push([beats, wake]);
  results.push(result);
}
function trio(b: number, c: number): Beat[] {
  return [
    [120, "L"],
    [b, "M"],
    [c, "H"],
  ];
}
const success: Verdict = [0, [], true, true];
bell(trio(121, 122), success);
bell(
  [
    [120, "LM"],
    [122, "H"],
  ],
  [3, [120], false, false],
);
bell(
  [
    [120, "L"],
    [121, "HML"],
  ],
  [3, [121], false, false],
);
bell([[120, "LL"]], [2, [], false, false]);
bell(
  [
    [120, "L"],
    [121, "H"],
  ],
  [3, [], false, false],
);
bell(
  [
    [120, "L"],
    [121, "M"],
    [122, "L"],
  ],
  [2, [], false, false],
);
bell(trio(121, 122), [0, [], false, false], 122);
bell(trio(121, 122), [0, [], false, false], 119);
for (const delta of [14, 15, 16]) {
  for (const middle of [150, 150 + delta]) {
    bell(trio(middle, 180 + delta), [0, [], true, delta <= 15]);
  }
}

const marks = signals.map(([id]) => id);
const sound = marks.slice(0, -1);
const contributions = [
  [51, "print", 3],
  [52, "amend", 6],
];
const input = { base, operations, keys, signals, contributions, missedBounce: 128, bells };
const expected = {
  projections: Object.fromEntries(consumers.map((key) => [key, removed.map(reading)])),
  sound,
  marks,
  muted: { sound: [] as number[], marks },
  results,
};
type Example = { input: typeof input; expected: typeof expected };
const mutations: [string, string, (v: Example) => void][] = [
  [
    "preview-only",
    "projection",
    (v) => {
      v.expected.projections.Workshop[2][1] = 150;
    },
  ],
  [
    "stale cue",
    "projection",
    (v) => {
      v.expected.projections.Index[3][5].push(203);
    },
  ],
  [
    "fifth word",
    "key",
    (v) => {
      v.input.keys[0].push([15, 1]);
    },
  ],
  [
    "owner on recipe",
    "base",
    (v) => {
      Object.assign(v.input.base, { owner: 3 });
    },
  ],
  [
    "owner as operator",
    "signal",
    (v) => {
      v.input.signals[0][10] = 3;
    },
  ],
  [
    "lost cause",
    "signal",
    (v) => {
      v.input.signals[0][6].pop();
    },
  ],
  [
    "missing amendment",
    "transfer",
    (v) => {
      v.input.contributions.pop();
    },
  ],
  [
    "drop five-tick score",
    "attack",
    (v) => {
      v.expected.sound.splice(6, 1);
    },
  ],
  [
    "score a miss",
    "mark",
    (v) => {
      v.expected.marks.push(12);
    },
  ],
  [
    "mute erases contact",
    "mute",
    (v) => {
      v.expected.muted.marks = [];
    },
  ],
  [
    "chord as melody",
    "bell",
    (v) => {
      v.expected.results[1] = success;
    },
  ],
  [
    "wake on high",
    "bell",
    (v) => {
      v.expected.results[6] = success;
    },
  ],
  [
    "sixteen ticks",
    "bell",
    (v) => {
      v.expected.results[13] = success;
    },
  ],
];
const refusals = mutations.map(([name, reason]) => ({ case: name, reason }));
function verify(v: Example) {
  assert.deepEqual(v.input.base, base, "base");
  assert.deepEqual(v.input.operations, operations, "operation");
  assert.deepEqual(v.input.keys, keys, "key");
  assert.deepEqual(v.expected.projections, expected.projections, "projection");
  assert.deepEqual(v.input.signals, signals, "signal");
  assert.deepEqual(v.input.contributions, contributions, "transfer");
  assert.equal(v.input.missedBounce, 128, "miss");
  assert.deepEqual(v.expected.sound, sound, "attack");
  assert.deepEqual(v.expected.marks, marks, "mark");
  assert.deepEqual(v.expected.muted, expected.muted, "mute");
  assert.deepEqual(v.input.bells, bells, "pitch");
  assert.deepEqual(v.expected.results, results, "bell");
}

test("each consumer sees the same landing, magnet, wake and support probes", () => {
  for (const consumer of consumers) {
    for (const [i, drop] of removed.entries()) {
      const row = expected.projections[consumer][i];
      checkReading(row, drop);
      const [width, pull, reach, capacity] = row;
      assert.deepEqual(
        [width / 2 >= 500, pull >= 100, reach >= 2000, capacity >= 1000],
        operations.map(([op]) => op !== drop),
      );
      const stale = structuredClone(row);
      stale[4].push(999);
      assert.throws(() => checkReading(stale, drop), /consumer disagrees/);
    }
  }
});

test("clean control and one independent mutation per refusal", () => {
  const clean = JSON.parse(JSON.stringify({ input, expected }));
  verify(clean);
  for (const [name, reason, mutate] of mutations) {
    const v = structuredClone(clean);
    mutate(v);
    assert.throws(() => verify(v), { message: new RegExp(`^${reason}(?:\\n|$)`) }, name);
  }
  verify(clean);
});

test("portable C2.v1 word and cue proposal", () => {
  const bytes = readFileSync(new URL("proposal.json", import.meta.url));
  const raw = bytes.toString("utf8");
  assert(bytes.equals(Buffer.from(raw)) && raw.endsWith("\n") && !raw.includes("\r"));
  const proposal = JSON.parse(raw);
  verify(proposal);
  assert.deepEqual(proposal, {
    packet: "C2.v1",
    owner: "Lexicographer",
    input,
    expected,
    refusals,
  });
});
