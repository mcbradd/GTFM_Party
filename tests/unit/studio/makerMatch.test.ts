import assert from "node:assert/strict";
import test from "node:test";
import { buildPair, scoreTurn, standings } from "../../../scripts/studio/makerMatch.ts";

const prior = [1, -1, 0, 1, -1, 0];
const turn = {
  verdict: "Agreed",
  title: "Turn 6 · P6 made Pin Ferry",
  rows: [
    { seat: "0", tick: "0", place: "0.02s", detail: "Beat 4", sum: "1 +4 = 5" },
    { seat: "1", tick: "0", place: "0.02s", detail: "Beat 4", sum: "−1 +4 = 3" },
    { seat: "2", tick: "1", place: "0.03s", detail: "Beat 3", sum: "0 +3 = 3" },
    { seat: "3", tick: "2399", place: "40.00s", detail: "Beat 2", sum: "1 +2 = 3" },
    { seat: "4", tick: "miss", place: "Missed", detail: "Beat 0", sum: "−1 +0 = −1" },
    { seat: "5", tick: "miss", place: "Missed", detail: "Beat 0 · Maker −5", sum: "0 −5 = −5" },
  ],
};
const six = () => Array.from({ length: 6 }, () => structuredClone(turn));

test("G27f every screen must show all six signed results, with ties, misses and a last-tick finish", () => {
  assert.deepEqual(scoreTurn(5, prior, six()), {
    ticks: [0, 0, 1, 2399, null, null],
    points: [4, 4, 3, 2, 0, -5],
    totals: [5, 3, 3, 3, -1, -5],
    first: 0,
    last: 2399,
  });
  for (const patch of [
    { seat: "0" },
    { tick: "2398" },
    { place: "39.99s" },
    { tick: "2400" },
    { tick: "" },
    { sum: "1 +3 = 4" },
    { detail: "Beat 3" },
  ]) {
    const copies = six();
    Object.assign(copies[5].rows[3], patch);
    assert.throws(() => scoreTurn(5, prior, copies));
  }
  const copies = six();
  for (const page of copies) page.rows[5].sum = "0 +0 = 0";
  assert.throws(() => scoreTurn(5, prior, copies), "even unanimously corrupted totals must fail");
  assert.throws(() => scoreTurn(4, prior, six()));
  assert.throws(() => scoreTurn(5, prior, six().slice(1)));
  const pending = six();
  pending[4].verdict = "Provisional";
  assert.throws(() => scoreTurn(5, prior, pending));
});

test("G27f tied first-place players retain every maker bonus and all six signed contributions", () => {
  const seats = [0, 1, 2, 3, 4, 5];
  const rounds = seats.map((m) => seats.map((s) => Number(s === m)));
  const final = seats.map(() => ({
    verdict: "Agreed",
    title: "Final standings",
    leaders: "P1, P2, P3, P4, P5, P6 share first",
    rows: seats.map((i) => ({
      seat: String(i),
      place: "#1",
      detail: rounds[i].map((n) => `+${n}`).join(" "),
      sum: "1 pts",
    })),
  }));
  assert.deepEqual(standings(rounds, final), [1, 1, 1, 1, 1, 1]);
  final[2].rows[5].place = "#2";
  assert.throws(() => standings(rounds, final));
  final[2].rows[5].place = "#1";
  for (const p of final) p.rows[0].detail = "+0 +0 +0 +0 +0 +1";
  assert.throws(() => standings(rounds, final));
});

test("G27f reject a wrong release or alternate product built on a different game", () => {
  const sha = "a".repeat(40);
  const base = { sha, product: "GTFM_Party" };
  const extension = { sha: "b".repeat(40), upstream: sha, product: "Chibinauts" };
  assert.equal(buildPair(base, extension), sha);
  assert.equal(buildPair(extension, base), sha);
  assert.throws(() => buildPair(base, base));
  assert.throws(() => buildPair(base, { ...extension, upstream: extension.sha }));
  assert.throws(() => buildPair({ ...base, sha: "stale" }));
  assert.throws(() => buildPair({ ...extension, upstream: undefined }));
});
