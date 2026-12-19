import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type Contact = {
  id: number;
  emitter: number;
  receiver: number;
  channel: "wood" | "rim";
  signal: "material" | "score" | "learned";
  pitch: "low" | "middle" | "high";
  incident: number;
  contributors: number[];
  onset: number;
  end: number;
  hit: boolean;
};
function strike(id: number, onset: number, patch: Partial<Contact> = {}): Contact {
  return {
    id,
    emitter: 21,
    receiver: 40,
    channel: "wood",
    signal: "material",
    pitch: "low",
    incident: 9,
    contributors: [81, 82],
    onset,
    end: onset + 2,
    hit: true,
    ...patch,
  };
}
const trials = {
  five: [strike(1, 100), strike(2, 105)],
  six: [strike(1, 100), strike(2, 106)],
  seven: [strike(1, 100), strike(2, 107)],
  otherPair: [strike(1, 100), strike(2, 105, { receiver: 41 })],
  otherEmitter: [strike(1, 100), strike(2, 105, { emitter: 22 })],
  otherChannel: [strike(1, 100), strike(2, 105, { channel: "rim" })],
  scored: [strike(1, 100, { signal: "score" }), strike(2, 105, { signal: "score" })],
  learned: [strike(1, 100), strike(2, 105, { signal: "learned", pitch: "middle" })],
  miss: [strike(1, 100, { signal: "score", hit: false })],
  crowd: [1, 2, 3, 4, 5, 6].map((id) =>
    strike(id, 120, { emitter: 20 + id, signal: "score", contributors: [80 + id] }),
  ),
};
const effects = [
  { operation: 1, value: 1, fact: "small hull" },
  { operation: 2, value: 1, fact: "wooden resonance" },
  { operation: 3, value: 1, fact: "rolling wheels" },
  { operation: 4, value: 1, fact: "loud attack" },
];
const input = {
  hz: 60,
  recipe: { version: 1, sense: 19, noun: "piano", effects },
  owner: 3,
  operator: 4,
  trials,
};
function evidence(contacts: Contact[]) {
  const hits = contacts.filter((c) => c.hit);
  const sound = hits.filter(
    (c, i) =>
      c.signal !== "material" ||
      !hits
        .slice(0, i)
        .some(
          (p) =>
            p.signal === "material" &&
            p.emitter === c.emitter &&
            p.receiver === c.receiver &&
            p.channel === c.channel &&
            (c.onset - p.onset) * 1000 < input.hz * 100,
        ),
  );
  return { audible: sound.map((c) => c.id), visible: hits.map((c) => c.id) };
}
const expected = {
  passes: [0, 1, 2, 3, 4].map((remove) => {
    const facts = effects.filter((e) => e.operation !== remove).map((e) => e.fact);
    return { remove, rules: facts, workshop: facts, index: facts, presentation: facts };
  }),
  evidence: Object.fromEntries(
    Object.entries(trials).map(([name, trial]) => [name, evidence(trial)]),
  ),
  credit: { owner: 3, actor: 4, parents: [81, 82] },
};
const refusals = [
  { case: "preview-only advance", reason: "recipe disagreement" },
  { case: "drop second score", reason: "required strike" },
  { case: "score missed bounce", reason: "no contact" },
  { case: "credit owner for operator", reason: "unproved actor" },
  { case: "erase competing transfer", reason: "incomplete ancestry" },
];
test("C2 control keeps both onsets at six ticks and both scores at five", () => {
  const pair = [1, 2];
  const { five, six, seven, otherPair, otherEmitter, otherChannel, scored, learned, crowd, miss } =
    expected.evidence;
  assert.deepEqual(five, { audible: [1], visible: pair });
  for (const entry of [six, seven, otherPair, otherEmitter, otherChannel, scored, learned]) {
    assert.deepEqual(entry, { audible: pair, visible: pair });
  }
  const ids = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(crowd, { audible: ids, visible: ids });
  assert.deepEqual(miss, { audible: [], visible: [] });
});
test("C2 control compares all removals and both transfer parents", () => {
  for (const row of expected.passes) {
    const facts = ["small hull", "wooden resonance", "rolling wheels", "loud attack"];
    if (row.remove) facts.splice(row.remove - 1, 1);
    for (const projection of [row.rules, row.workshop, row.index, row.presentation])
      assert.deepEqual(projection, facts);
  }
  assert.equal(expected.credit.actor, input.operator);
  assert.notEqual(expected.credit.actor, input.owner);
  assert.deepEqual(expected.credit.parents, trials.scored[1].contributors);
});

test("C2 Session portable example matches every case and refusal", () => {
  const data = readFileSync(new URL("proposal.json", import.meta.url), "utf8");
  assert(!data.includes("\r") && data.endsWith("\n"));
  assert.deepEqual(JSON.parse(data), {
    packet: "C2.v1",
    owner: "Session",
    input,
    expected,
    refusals,
  });
});
