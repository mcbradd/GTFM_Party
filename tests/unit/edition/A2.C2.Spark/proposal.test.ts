import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const file = new URL("proposal.json", import.meta.url);
function readProposal() {
  const bytes = readFileSync(file, "utf8");
  assert.ok(bytes.endsWith("\n") && !bytes.includes("\r"));
  const data = JSON.parse(bytes);
  assert.equal(data.packet, "C2.v1");
  assert.equal(data.owner, "Spark");
  return data;
}

const traits = [
  { op: 1, part: 1, trait: "tiny", mark: "clearance at grate", effect: null },
  { op: 2, part: 2, trait: "hungry", mark: "spout toward crumb", effect: "F20" },
  { op: 3, part: 3, trait: "winged", mark: "belly above ledge", effect: null },
  { op: 4, part: 4, trait: "magnetic", mark: "pole and iron edge", effect: "F15" },
];
const consumers = ["rules", "Workshop", "Index", "presentation"];
function checkViews(omit: number, views: Record<string, string[]>) {
  const marks = traits.filter((t) => t.op !== omit).map((t) => t.mark);
  for (const name of consumers)
    assert.deepEqual(views[name], marks, `${name} retained or lost a property`);
}
function previewOnly() {
  const clean = traits.slice(0, 3).map((t) => t.mark);
  const views = {
    rules: clean,
    Workshop: clean,
    Index: clean,
    presentation: [...clean, traits[3].mark],
  };
  checkViews(4, views);
}
test("kettle | remove the pole from all consumers together", () => {
  const marks = ["clearance at grate", "spout toward crumb", "belly above ledge"];
  checkViews(4, { rules: marks, Workshop: marks, Index: marks, presentation: marks });
  assert.throws(previewOnly, /presentation retained/);
});

const offsets = [[0, 5], [0, 6], [0, 7], [0, 0, 0, 0, 0, 0], [0]];
const strikes = offsets.map((group, i) =>
  group.map((delta, j) => ({
    id: j + 1,
    emitter: i === 3 ? j + 1 : 1,
    receiver: 7,
    signal: j + 1,
    incident: i + 1,
    pitch: ["low", "middle", "high"][j % 3],
    contributors: [j + 1],
    onset: 120 + delta,
    end: 124 + delta,
  })),
);
function checkSignals(heard: number[][], seen: number[][]) {
  const ids = strikes.map((group) => group.map((s) => s.signal));
  assert.deepEqual(heard, ids, "required attack lost");
  assert.deepEqual(seen, ids, "missing or invented pulse");
}
test("F17 | preserve pulse identity above incidental material chatter", () => {
  const ids = [[1, 2], [1, 2], [1, 2], [1, 2, 3, 4, 5, 6], [1]];
  checkSignals(ids, ids);
  for (const [i, row] of ids.entries()) {
    const broken = structuredClone(ids);
    if (row.length === 1) broken[i].push(2);
    else broken[i].pop();
    assert.throws(() => checkSignals(ids, broken), /missing or invented/);
    assert.throws(() => checkSignals(broken, ids), /required attack/);
  }
});

test("C2 Spark | portable removals, weak target, strikes and attribution", () => {
  if (!existsSync(file)) return previewOnly();
  const { input, expected, refusals } = readProposal();
  assert.deepEqual(input.recipe, {
    version: 1,
    sense: 1,
    noun: "tea kettle",
    operations: [
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
    ],
    costStamps: 1,
  });
  assert.deepEqual(input.traits, traits);
  assert.deepEqual(input.omit, [0, 1, 2, 3, 4]);
  assert.equal(expected.views.length, 5);
  for (const omit of input.omit) {
    checkViews(omit, expected.views[omit]);
    const bad = structuredClone(expected.views[omit]);
    bad.Index.push("phantom");
    assert.throws(() => checkViews(omit, bad), /Index retained/);
  }
  assert.deepEqual(input.targets, ["iron", "wood"]);
  assert.deepEqual(expected.pull, [["F15"], []]);
  assert.deepEqual(input.profile, {
    id: 1,
    effect: "F17",
    tickHz: 60,
    channel: "goal",
    energy: 10,
    damping: 2,
    threshold: 7,
  });
  assert.deepEqual(input.strikes, strikes);
  assert.deepEqual(input.missedBounce, { incident: 5, tick: 125, contact: false });
  checkSignals(expected.attacks, expected.muted);
  assert.deepEqual(
    expected.captions,
    strikes.map((group) => group.map((s) => [s.signal, s.pitch, s.receiver, 8])),
  );
  assert.deepEqual(input.roles, [
    [3, 4, [2, 3]],
    [4, 3, [2, 3]],
    [3, null, []],
  ]);
  assert.deepEqual(
    expected.marks,
    input.roles.map(([seal, actor, causes]: [number, number | null, number[]]) => ({
      seal,
      actor,
      causes,
    })),
  );
  assert.deepEqual(refusals, [
    { case: "F15 after omission 4", reason: "no magnetic pole" },
    { case: "fold incident 1", reason: "lost required attack" },
    { case: "credit owner on unknown strike", reason: "missing transfer" },
    { case: "second pulse incident 5", reason: "no contact" },
  ]);
});
