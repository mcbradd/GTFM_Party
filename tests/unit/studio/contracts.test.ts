import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { raceScores } from "../../../src/core/raceScores.ts";
import { roundClock } from "../../../src/core/roundClock.ts";
import { validateExample } from "./validateExample.ts";

const corpus = JSON.parse(
  readFileSync(new URL("../../../docs/studio/fixtures/v1.json", import.meta.url), "utf8"),
);

test("C01 all shared examples give the declared independent decision", () => {
  assert.equal(corpus.version, 1);
  const ids = new Set();
  const kinds = new Set();
  for (const { id, example, decision } of corpus.cases) {
    assert.ok(id && !ids.has(id), id);
    ids.add(id);
    kinds.add(example.kind);
    assert.equal(validateExample(example), decision, id);
  }
  assert.deepEqual(kinds, new Set(["route", "settings", "session", "event", "receipt", "content"]));
  for (const kind of kinds) {
    const cases = corpus.cases.filter(
      (row: { example: { kind: string } }) => row.example.kind === kind,
    );
    assert.ok(
      cases.some((row: { decision: string }) => row.decision === "accept"),
      String(kind),
    );
    assert.ok(
      cases.some((row: { decision: string }) => row.decision !== "accept"),
      String(kind),
    );
  }
});

function exampleFor(id: string) {
  return corpus.cases.find((row: { id: string }) => row.id === id).example;
}

test("C01 replay and forged settings cannot become accepted edits", () => {
  const claim = exampleFor("new-claim");
  assert.equal(validateExample({ ...claim, seq: claim.last }), "duplicate");
  assert.equal(validateExample({ ...claim, seat: 6 }), "seat");
  assert.equal(validateExample({ ...claim, epoch: claim.currentEpoch - 1 }), "stale");
  const host = exampleFor("host-settings");
  assert.equal(validateExample({ ...host, seat: 1 }), "forbidden");
  assert.equal(validateExample({ ...host, phase: "run" }), "forbidden");
});

test("C01 maker and generated receipts agree with separate production rules", () => {
  const quick = exampleFor("quick-tie");
  assert.deepEqual(quick.points, [5, 4, 3, 2, 0, 0]);
  assert.deepEqual(raceScores(quick.maker, quick.ticks), quick.points);
  const wipeout = exampleFor("quick-wipeout");
  assert.deepEqual(raceScores(wipeout.maker, wipeout.ticks), wipeout.points);
  assert.equal(validateExample({ ...quick, mode: "race" }), "wrong-mode");
  assert.equal(validateExample({ ...quick, ticks: [0, 1, 2, 3, 4, 2400] }), "tick");
  const generated = exampleFor("race-tie");
  const clock = roundClock();
  assert.equal(clock.remaining(45), Infinity);
  for (const tick of generated.ticks
    .filter((tick: number | null) => tick !== null)
    .sort((a: number, b: number) => a - b)) {
    clock.finish(tick);
  }
  assert.equal(clock.remaining(0), generated.deadline);
  assert.equal(validateExample({ ...generated, points: quick.points }), "wrong-mode");
});

import { withinWindow } from "../../../scripts/studio/raceDrive.ts";

test("Race displayed ties remain eligible through 2T and never 2T+1", () => {
  const display = (tick: number) => Number((tick / 120).toFixed(3));
  const clock = roundClock();
  for (const tick of [2401, 2401, 3000, 4802, 4802]) {
    assert.ok(withinWindow(display(2401), display(tick)));
    clock.finish(tick);
  }
  assert.equal(clock.remaining(4802), 0);
  for (let t = 1; t <= 7200; t++) {
    assert.ok(withinWindow(display(t), display(t * 2)));
    assert.ok(!withinWindow(display(t), display(t * 2 + 1)));
  }
});
