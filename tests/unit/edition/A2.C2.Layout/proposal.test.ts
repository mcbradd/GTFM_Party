import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { example } from "../../../../scripts/edition/cases/A2.C2.Layout/example.ts";

type Proposal = typeof example;
function verify(p: Proposal) {
  assert.equal(p.expected.plates.length, 5);
  for (const v of p.expected.plates) {
    const live = p.input.recipe.effects.filter((x) => x.operation !== v.removed);
    assert.equal(live.length, v.removed === 0 ? 4 : 3);
    assert.deepEqual(
      v.consumers.map((c) => c.surface),
      ["rules", "Workshop", "Index", "presentation"],
    );
    for (const c of v.consumers) {
      assert.deepEqual(
        c.verbs,
        live.map((e) => e.action),
        "no preview-only verb",
      );
      assert.deepEqual(
        c.parts,
        live.map((e) => e.part),
      );
      assert.deepEqual(
        c.cues,
        live.map((e) => e.cue),
      );
      assert.deepEqual(
        c.facts,
        live.map((e) => e.visible),
      );
    }
  }
  const h = p.expected.hiddenProse;
  assert.equal(h.railsCss[0] + h.railsCss[1] + h.quoteCss + h.fieldCss, h.heightCss);

  const { bell } = p.input;
  const { simultaneous: s, proof } = bell;
  assert.equal(proof.onsetThirdMs[1] - proof.onsetThirdMs[0], -120);
  const [a, m, z] = proof.uncertaintyMs;
  const bound = a + 2 * m + z + proof.driftMs;
  for (const g of proof.gapComparisonsMs) {
    assert.equal(g.result, Math.abs(g.heard - 250) <= bound ? "remeasure" : "reject");
    if (g.result === "reject") assert.notEqual(g.authority <= 250, g.heard <= 250);
  }
  assert(proof.overload.every((o) => o.required + o.phase + o.risk > o.slots));
  assert.deepEqual([...new Set(s.delivery)].sort(), s.visible);
  assert.equal(s.attacks, 6);
  assert.equal(s.steps, 0);
  assert.deepEqual(bell.muted.visible, s.visible);
  assert.equal(bell.contacts.find((c) => c.id === 43)?.operator, null);
  assert.deepEqual(bell.contacts[0].causes, [7, 8]);
  for (const b of bell.bounce) {
    assert.deepEqual(b.scores, [120, 120 + b.gap], "preserve separate scored bounce");
    assert.equal(b.material.length, b.gap === 5 ? 1 : 2);
  }
  for (const r of bell.runs) {
    const [a, b, c] = r.ticks;
    assert.equal(
      r.mastery,
      r.steps === 3 && !("wake" in r) && a < b && b < c && Math.abs(2 * b - a - c) <= 15,
    );
  }
  assert.deepEqual(
    bell.runs.slice(0, 6).map((r) => r.steps),
    [3, 0, 0, 1, 1, 3],
  );
  assert.deepEqual(
    bell.runs.slice(6).map((r) => r.mastery),
    [true, true, true, true, false, false],
  );

  assert.deepEqual(p, example);
}

function corrupt(p: Proposal) {
  p.expected.plates[2].consumers[2].verbs.push("Pull");
}

test("A2.C2.Layout clean control", () => verify(structuredClone(example)));
test("A2.C2.Layout hostile control", () => {
  const broken = structuredClone(example);
  corrupt(broken);
  assert.throws(() => verify(broken), /no preview-only verb/);
});
test("A2.C2.Layout portable handoff", () => {
  const proposal = JSON.parse(readFileSync(new URL("./proposal.json", import.meta.url), "utf8"));
  verify(proposal);
});
