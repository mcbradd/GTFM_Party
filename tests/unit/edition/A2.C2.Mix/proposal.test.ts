import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const packet = new URL("proposal.json", import.meta.url);
const consumers = ["rules", "Workshop", "Index", "presentation"] as const;
const operations = [1, 2, 3, 4];
const parts = ["belly", "spout", "wing hinge", "pole"];
const probes = [
  { omit: 0, wood: false, full: false },
  ...operations.map((omit) => ({ omit, wood: false, full: false })),
  { omit: 0, wood: true, full: false },
  { omit: 0, wood: false, full: true },
];
type Probe = (typeof probes)[number];
const input = {
  recipe: {
    version: 1,
    sense: 1,
    noun: "tea kettle",
    operations: operations.map((id) => [id, 1]),
    costStamps: 1,
  },
  traits: ["tiny", "hungry", "winged", "magnetic"].map((trait, i) => ({
    id: i + 1,
    trait,
    part: i + 1,
    anchor: parts[i],
    cue: i + 1,
  })),
  probes,
  profile: {
    id: 1,
    effect: "F17",
    channel: "goal",
    tickHz: 60,
    marks: ["low notch", "middle notch", "high notch"],
    caption: "pulse number, pitch and received strength",
    drop: "incidental same pair and channel only",
  },
  // Independent trials start at tick 120, both pulses in the named class.
  repeats: ["incidental", "scored", "taught"].flatMap((kind) =>
    [5, 6, 7].map((gap) => ({ kind, gap, pair: [1, 2], channel: "shell" })),
  ),
  strike: {
    incident: 1,
    signal: 1,
    emitter: 1,
    receiver: 7,
    pitch: "low",
    contributors: [2, 3],
    owner: 3,
    operator: 4,
    onset: 120,
    end: 124,
    sustain: false,
  },
  energy: { sent: 8, damping: 3, received: 5, threshold: 5 },
};
const refusals = [
  { case: "Workshop sings the pole cue without magnetism", reason: "preview-only capability" },
  { case: "debounce second taught pulse at five ticks", reason: "required onset lost" },
  { case: "drop second incidental at six ticks", reason: "outside 100 ms window" },
  { case: "mute removes pulse caption", reason: "lasting fact lost" },
];
function observe({ omit, wood, full }: Probe, ids: number[]) {
  const has = (id: number) => ids.includes(id) && id !== omit;
  const cues = operations.filter((id) => has(id) && !(id === 4 && wood));
  const still = [
    has(1) ? "through grate" : "blocked",
    has(2) ? "faces crumb" : "ignores crumb",
    has(3) ? (full ? "strains" : "clears ledge") : "grounded",
    has(4) && !wood ? "iron pulled" : "spoon stays",
  ];
  return { cues, still, retains: ["heat", "pour"] };
}
function control() {
  const views = probes.map((probe) =>
    Object.fromEntries(consumers.map((name) => [name, observe(probe, operations)])),
  );
  return {
    packet: "C2.v1",
    owner: "Mix",
    input,
    expected: {
      views,
      secondAttack: [false, true, true, true, true, true, true, true, true],
      strike: {
        attack: 1,
        caption: "1 low 5",
        mark: "low notch",
        muted: { attack: null, caption: "1 low 5", mark: "low notch" },
        response: "at threshold",
      },
    },
    refusals,
  };
}
type Vector = ReturnType<typeof control>;
function orders(ids: number[]): number[][] {
  return ids.length
    ? ids.flatMap((id) => orders(ids.filter((n) => n !== id)).map((rest) => [id, ...rest]))
    : [[]];
}
function check(v: Vector) {
  for (const order of orders(operations)) {
    for (const [i, probe] of probes.entries()) {
      for (const name of consumers)
        assert.deepEqual(v.expected.views[i][name], observe(probe, order), `${name} probe ${i}`);
    }
  }
  for (const [i, row] of input.repeats.entries())
    assert.equal(
      v.expected.secondAttack[i],
      row.kind !== "incidental" || row.gap >= 6,
      `pulse ${i}`,
    );
  assert.deepEqual(v, control());
}
function ghost() {
  const v = control();
  v.expected.views[4].Workshop.cues.push(4);
  return v;
}
test("Mix C2 | all removals, captions and repeat boundaries", () => {
  check(control());
  assert.equal(orders(operations).length, 24);
  assert.throws(() => check(ghost()), /Workshop probe 4/);
  for (const [i] of input.repeats.entries()) {
    const v = control();
    v.expected.secondAttack[i] = !v.expected.secondAttack[i];
    assert.throws(() => check(v), /pulse/);
  }
  const v = control();
  v.expected.strike.muted.caption = "";
  assert.throws(() => check(v), assert.AssertionError);
});
test("Mix C2 | portable packet excludes a preview-only pole cue", () => {
  if (!existsSync(packet)) return check(ghost());
  const text = readFileSync(packet, "utf8");
  assert.ok(text.endsWith("\n") && !text.includes("\r"));
  check(JSON.parse(text));
});
