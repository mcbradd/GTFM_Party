import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { example } from "../../../../scripts/edition/cases/A2.C4.Layout/example.ts";

type Proposal = typeof example;
function verify(p: Proposal) {
  const { input: i, expected: e } = p;
  assert.notEqual(i.command.intent.target.generation, i.current.generation);
  assert.equal(e.correction.casts + e.correction.sounds + e.correction.scoreDelta, 0);
  assert.equal(e.correction.notices, new Set(i.receipts.map((r) => r.request)).size);
  assert.equal(e.missingSupport.connectors.length, 0, "no invented cause");
  assert.deepEqual(
    i.chain.flatMap((c) => c.parents.map(([tick]) => [tick, c.tick])),
    e.proved.connectors,
  );
  assert(
    i.frame.samples.every((v) => v.tick === i.frame.tick && v.generation === i.current.generation),
  );
  assert.deepEqual(e.deck.strip, [i.attachment.acquire, i.attachment.release]);
  assert.equal(
    (i.attachment.speedMmPerSec * i.attachment.cssPxPerMetre) / 10000,
    e.deck.stale100msCssError,
  );
  for (const sample of e.interruption.proofs) {
    assert.equal(sample.emergency, !sample.sampled && !sample.carried && !sample.available);
  }
  const times = e.interruption.timings;
  assert(times.early < times.O && times.repress >= times.O && times.repress <= times.S);
  assert.equal((times.release * 1000) / 60, i.stop.releaseMs);
  assert.equal(e.interruption.motionAtR, i.warning.D);
  assert.deepEqual(e.interruption.RoffsetTicks, [0, 14, 15, i.warning.K - i.warning.D]);
  assert.equal(e.interruption.forceTick, i.warning.F);
  assert.equal(e.reconstructed.parent, i.recovery.branches[1].parent);
  assert.equal(e.reconstructed.active, i.recovery.active);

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
  p.expected.missingSupport.connectors = [[111, 113]];
}

test("A2.C4.Layout clean control", () => verify(structuredClone(example)));
test("A2.C4.Layout hostile control", () => {
  const broken = structuredClone(example);
  corrupt(broken);
  assert.throws(() => verify(broken), /no invented cause/);
});
test("A2.C4.Layout portable handoff", () => {
  const proposal = JSON.parse(readFileSync(new URL("./proposal.json", import.meta.url), "utf8"));
  verify(proposal);
});
