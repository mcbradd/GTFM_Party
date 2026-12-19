import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { control } from "../../../../scripts/edition/cases/A2.C2.Matter/control.ts";

type Proposal = typeof control;
function material(gap: number, samePair: boolean, sameChannel: boolean) {
  return !(samePair && sameChannel && gap >= 0 && gap < 6);
}
function verify(p: Proposal) {
  const { recipe: r, pulses, distanceMetres, driverCut } = p.input;
  const out = p.expected;
  assert(!("stock" in r), "instance state");
  assert.deepEqual(
    r.effects.map((e) => [e.operation, e.value]),
    r.key,
  );
  assert.deepEqual(
    out.consumers.map((row) => row.removed),
    [0, 71, 72, 73, 74],
  );
  for (const row of out.consumers) {
    const live = r.effects.filter((e) => e.operation !== row.removed);
    const value = (id: number, base: number) => live.find((e) => e.operation === id)?.value ?? base;
    const energy = Math.max(
      0,
      value(72, r.bare.energy) -
        value(74, r.bare.damping) -
        distanceMetres * r.profile.lossPerMetre,
    );
    for (const surface of ["rules", "Workshop", "Index", "presentation"] as const) {
      assert.deepEqual(
        row[surface],
        [
          value(71, r.bare.frequencyHz),
          energy,
          value(73, r.bare.sustainTicks),
          energy >= r.profile.threshold,
          live.map((e) => e.part),
          live.map((e) => e.cue),
        ],
        "consumer disagreement",
      );
    }
  }
  assert.deepEqual(pulses, control.input.pulses, "wrong attribution");
  const signals = pulses.map((p) => p.signal);
  assert.equal(new Set(signals).size, 12);
  assert.equal(new Set(pulses.filter((p) => p.onset === 240).map((p) => p.emitter)).size, 6);
  assert.deepEqual(out.attacks, signals, "required attacks");
  assert.deepEqual(out.marks, signals);
  assert.deepEqual(out.captions, signals);
  assert.deepEqual(out.muted, { attacks: [], marks: signals });
  assert.deepEqual(out.miss, [], "no contact");
  assert.equal(out.interruptedEnd, Math.min(driverCut, pulses[0].end), "interrupt");
  for (const i of [0, 1, 2]) {
    const [a, b] = pulses.slice(2 * i);
    const gap = b.onset - a.onset;
    assert.equal(gap, 5 + i);
    const keep = material(
      gap,
      a.emitter === b.emitter && a.striker === b.striker,
      a.channel === b.channel,
    );
    assert.deepEqual(
      out.materialTicks[i],
      keep ? [a.onset, b.onset] : [a.onset],
      "material boundary",
    );
  }
  assert.deepEqual(p, control, "changed fixture");
}

const faults: ((p: Proposal) => void)[] = [
  (p) => {
    p.expected.attacks.splice(1, 1);
  },
  (p) => {
    p.expected.consumers[2].Workshop[3] = true;
  },
  (p) => {
    p.expected.materialTicks[1].pop();
  },
  (p) => {
    Object.assign(p.input.pulses[0], { owner: 4, operator: 3 });
  },
  (p) => {
    p.input.pulses[0].contributors.pop();
  },
  (p) => {
    Object.assign(p.expected, { miss: [245] });
  },
  (p) => {
    p.expected.interruptedEnd = 124;
  },
  (p) => {
    Object.assign(p.input.recipe, { stock: 4 });
  },
];
function mutant(i: number) {
  // The carrier JSON has independent consumer records.
  const p: Proposal = JSON.parse(JSON.stringify(control));
  faults[i](p);
  return p;
}
test("C2 Matter | four single removals, six emitters and continuous evidence", () => {
  verify(control);
  assert.equal(material(5, false, true), true);
  assert.equal(material(5, true, false), true);
  assert.equal(material(0, true, true), false);
});
for (const [i, r] of control.refusals.entries()) {
  test(`C2 Matter | reject ${r.case}`, () =>
    assert.throws(() => verify(mutant(i)), new RegExp(r.reason)));
}
test("C2 Matter | preserve every scored or taught pulse in portable packet", () => {
  const file = new URL("proposal.json", import.meta.url);
  if (!existsSync(file)) return verify(mutant(0));
  const bytes = readFileSync(file, "utf8");
  assert(bytes.endsWith("\n") && !bytes.includes("\r"));
  verify(JSON.parse(bytes));
});
