import assert from "node:assert/strict";
import test from "node:test";
import { quickWindow } from "../../../src/games/edition/online/admission.ts";
import { type FieldClaim, resolveClaims } from "../../../src/games/edition/online/claims.ts";

const seats = [0, 1, 2, 3, 4, 5];
const claim = (seat: number, reach = 2, resources = ["grip"], seq = 1) => ({
  seat,
  seq,
  reach,
  resources,
});
const eligible = () => undefined;

test("G09 72 grip decisions rotate by contest and phase tick independently of host and packet order", () => {
  const wins = seats.map(() => 0);
  let cases = 0;
  for (const contest of seats) {
    for (const phase of seats) {
      const tick = 120 + phase;
      const lead = (contest + phase) % 6;
      const batch = seats.map((id) => claim(id));
      for (const reverse of [false, true]) {
        const host = (contest + 2 * phase + Number(reverse)) % 6;
        const order = reverse ? batch.toReversed() : batch;
        const room = quickWindow("run", 0);
        assert(room);
        const timely = order.filter(
          (c) =>
            room.admit(c.seat, tick, (tick * 1000) / 60 + (c.seat === host ? 0 : 150)) === "admit",
        );
        assert.equal(timely.length, 6);
        assert(room.seal(tick, ((tick + 13) * 1000) / 60));
        const result = resolveClaims(contest, tick, timely, eligible);
        assert(result);
        assert.deepEqual(result.accepted, [batch[lead]]);
        wins[result.accepted[0].seat]++;
        const losers = seats
          .slice(1)
          .map((n) => ({
            seat: (lead + n) % 6,
            seq: 1,
            reason: "claimed",
            winner: { seat: lead, seq: 1 },
          }));
        assert.deepEqual(result.refused, losers);
        cases++;
      }
    }
  }
  assert.equal(cases, 72);
  assert.deepEqual(wins, [12, 12, 12, 12, 12, 12]);
});

test("G09 a closer guest outranks the lead, then sequence resolves a seat's equal reaches", () => {
  const batch = [claim(0), claim(5, 1, ["grip"], 4), claim(5, 1, ["grip"], 3), claim(1, 1.01)];
  const win = resolveClaims(0, 0, batch, eligible);
  assert(win);
  assert.deepEqual(win.accepted, [batch[2]]);
  assert.deepEqual(resolveClaims(0, 0, batch.toReversed(), eligible), win);
  assert.deepEqual(resolveClaims(0, 45, [claim(0), claim(3)], eligible)?.accepted, [claim(3)]);
});

test("G09 losing any reservation loses the whole claim and leaves the private phrase and stamp available", () => {
  const state = seats.map((id) => ({ stamps: 3, phrase: `private ${id}` }));
  const batch = [
    claim(5, 0, ["socket-A", "hull"]),
    claim(0, 1, ["socket-B", "hull", "budget"]),
    claim(1, 2, ["socket-B"]),
    claim(2, 2, ["budget"]),
    claim(3, 1, ["target"]),
    claim(4, 1, ["socket-A", "target"]),
  ];
  const result = resolveClaims(0, 0, batch, eligible);
  assert(result);
  assert.deepEqual(
    result.accepted.map((c) => c.seat),
    [5, 3, 1, 2],
  );
  for (const picked of result.accepted) {
    state[picked.seat].stamps--;
    state[picked.seat].phrase = "";
  }
  for (const lost of result.refused) {
    assert.deepEqual(lost.winner, { seat: 5, seq: 1 });
    assert.deepEqual(state[lost.seat], { stamps: 3, phrase: `private ${lost.seat}` });
  }
  assert.equal(result.refused.length, 2);
  assert(!JSON.stringify(result).includes("private"));
  assert.deepEqual(resolveClaims(0, 1, [claim(0, 1, ["spare"], 2)], eligible)?.accepted, [
    claim(0, 1, ["spare"], 2),
  ]);
});

test("G09 recheck dependencies after earlier winners and never promote an initially illegal action", () => {
  const batch = [
    claim(0, 0, ["rail"]),
    claim(1, 1),
    claim(2, 2),
    claim(3, 3),
    claim(4, 4, ["lamp"]),
  ];
  const check = (c: FieldClaim, prior: readonly FieldClaim[]) => {
    if (c.seat === 1 && !prior.length) return "unreachable";
    if (c.seat === 2 && prior.some((p) => p.seat === 0)) return "support moved";
  };
  const result = resolveClaims(5, 2399, batch, check);
  assert(result);
  assert.deepEqual(result.accepted, [batch[0], batch[3], batch[4]]);
  assert.deepEqual(result.refused, [
    { seat: 1, seq: 1, reason: "unreachable" },
    { seat: 2, seq: 1, reason: "support moved" },
  ]);
  assert.deepEqual(resolveClaims(5, 2399, batch.toReversed(), check), result);
});

test("G09 invalid distances and duplicate request identities cannot reserve or bias another seat", () => {
  const bad = [
    claim(0, -1),
    claim(1, Infinity),
    claim(2, NaN),
    claim(3, 0),
    claim(3, 1, ["lamp"]),
    claim(4, 1, [""]),
    claim(5, 2),
  ];
  const result = resolveClaims(0, 0, bad, eligible);
  assert(result);
  assert.deepEqual(result.accepted, [bad[6]]);
  assert.deepEqual(resolveClaims(0, 0, bad.toReversed(), eligible), result);
  assert.equal(result.refused.length, 5);
  for (const value of [-1, 1.5, NaN, Infinity]) {
    assert(!resolveClaims(value, 0, bad, eligible));
    assert(!resolveClaims(0, value, bad, eligible));
  }
  assert(!resolveClaims(0, 2400, bad, eligible));
  for (const invalid of [claim(6), claim(-1), claim(0, 0, ["drum"], 0)])
    assert(!resolveClaims(0, 0, [invalid], eligible));
});
