import assert from "node:assert/strict";
import test from "node:test";
import vectors from "../../../../scripts/edition/cases/A2/vectors.json" with { type: "json" };
import fixture from "./observations.json" with { type: "json" };

const { C1 } = vectors;
const { valid, duplicateTie } = fixture;
const { rivals, studio } = valid;
const lostTie = rivals.with(1, duplicateTie);

test("Q02 witness uses the live C1 senses and approved synonym", () => {
  const active = C1.registry.entries.filter((entry) => entry.space === "sense" && !entry.retired);
  assert.deepEqual(
    valid.source,
    active.map(({ id }) => id),
  );
  assert.deepEqual(
    valid.forms,
    Object.fromEntries([
      ...active.map(({ key, id }) => [key, id]),
      ...C1.registry.aliases.map(({ name, sense }) => [name, sense]),
    ]),
  );
  assert.deepEqual(
    [valid.packet, valid.evidence, valid.catalog, valid.notice],
    [C1.packet, C1.evidence, C1.release.catalog, C1.release.rights],
  );
});

test("Q02 witness keeps both equally close semantic rivals of reed", () => {
  const rows = process.env.Q02_PLANT === "duplicate-tie" ? lostTie : rivals;
  assert.equal(rows.length, 6);
  const tied = rows.filter(({ from, reasons }) => from === 17 && reasons.includes("semantic"));
  assert.deepEqual(
    tied.map(({ to }) => to).sort((a, b) => a - b),
    [2048, 65535],
    "Q02 reed lost a directed semantic tie despite six recorded edges",
  );
});

async function inspect(observation: unknown) {
  const { inspectQ02Observation } = await import(
    "../../../../scripts/edition/cases/Q02.red/oracle.ts"
  );
  return inspectQ02Observation(observation);
}

test("Q02 accepts the synthetic census independently of evidence arrival order", async () => {
  assert.deepEqual(await inspect(valid), []);
  assert.deepEqual(
    await inspect({
      ...valid,
      compiled: valid.compiled.toReversed(),
      rivals: rivals.toReversed().map((row) => ({ ...row, reasons: row.reasons.toReversed() })),
      compatibility: valid.compatibility.toReversed(),
      operations: valid.operations.toReversed(),
      families: valid.families.toReversed(),
      studio: { ...studio, checkpoints: studio.checkpoints.toReversed() },
    }),
    [],
  );
});

for (const stage of ["source", "compiled", "rendered", "usable"] as const) {
  test(`Q02 reconciles every ${stage} identity even at unchanged count`, async () => {
    for (const ids of [[17, 2048, 2048], [17, 2048, 35], [17, 2048], [17, 2048, "65535"], []]) {
      assert.deepEqual(await inspect({ ...valid, [stage]: ids }), [stage]);
    }
  });
}

const changedBird = (change: Record<string, unknown>) => ({
  ...valid.assembly,
  2048: { ...valid.assembly[2048], ...change },
});
const adverse: [string, keyof typeof valid, unknown][] = [
  ["stale packet", "packet", "C1.v2"],
  ["old witness", "evidence", 3],
  ["changed export", "catalog", "press-v2"],
  ["missing credit", "notice", null],
  ["false synonym", "forms", { ...valid.forms, "crane-bird": 65535 }],
  ["swapped hull", "assembly", changedBird({ hull: "torso" })],
  ["disconnected socket", "assembly", changedBird({ socket: null })],
  ["lost verb", "assembly", changedBird({ verb: "" })],
  ["omitted tie hidden by a duplicate", "rivals", lostTie],
  ["missing nearest reason", "rivals", rivals.with(1, { ...rivals[1], reasons: ["silhouette"] })],
  ["missing reverse direction", "rivals", rivals.slice(0, -1)],
  ["carried old visual judgment", "rivals", rivals.with(0, { ...rivals[0], visual: "V1a" })],
  ["borrowed functional judgment", "rivals", rivals.with(3, { ...rivals[3], functional: "F2a" })],
  ["lost refusal", "compatibility", valid.compatibility.with(0, "17/lift:rise")],
  [
    "duplicate compatibility probe",
    "compatibility",
    valid.compatibility.with(0, valid.compatibility[1]),
  ],
  ["absent family reversal", "families", valid.families.with(2, "plant/animal")],
  ["absent operation repeat", "operations", valid.operations.slice(1)],
  ["lost operation reversal", "operations", valid.operations.with(2, "lift/tint")],
  ["same total wrong mix", "studio", { ...studio, mix: [30, 30, 19, 21] }],
  ["cut recording", "studio", { ...studio, takes: 2 }],
  ["Studio clock", "studio", { ...studio, clock: true }],
  ["blind credit", "studio", { ...studio, blindCredit: 1 }],
  ["false magnet cause", "studio", { ...studio, withoutMagnet: "draw spoon" }],
];
for (const [name, field, value] of adverse) {
  test(`Q02 refuses ${name}`, async () => {
    assert.deepEqual(await inspect({ ...valid, [field]: value }), [field]);
  });
}

for (const [i, row] of studio.checkpoints.entries()) {
  test(`Q02 requires six distinct matching opposing views at ${row.ordinal}`, async () => {
    for (const change of [
      { seats: [1, 2, 3, 4, 5, 5] },
      { seats: [1, 2, 3, 4, 5] },
      { cue: "wrong end" },
      { openingBodies: 25 },
    ]) {
      const checkpoints = studio.checkpoints.with(i, { ...row, ...change });
      assert.deepEqual(await inspect({ ...valid, studio: { ...studio, checkpoints } }), ["studio"]);
    }
  });
}

test("Q02 fails closed on malformed evidence and undeclared data", async () => {
  for (const value of [null, [], {}, { ...valid, privateDraft: "synthetic-canary" }]) {
    assert.deepEqual(await inspect(value), ["invalid-observation"]);
  }
  assert.deepEqual(await inspect({ ...valid, rivals: [null], forms: null }), ["forms", "rivals"]);
});
