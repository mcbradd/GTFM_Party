import assert from "node:assert/strict";
import test from "node:test";
import { type StampRequest, stampBank } from "../../../src/games/edition/maker/stampBank.ts";

const six = [0, 1, 2, 3, 4, 5];
const active = six.map(() => false);
const spring = { phrase: "spring", x: 49000, y: 25000, turn: 0 };
const spend = (accepted: StampRequest[]) => ({ accepted, refused: [] });

test("G21a each runner owns one outstanding request, three accepted slots and a 45-tick cooldown", () => {
  function play(order: number[]) {
    const bank = stampBank();
    const sheet = bank.read();
    sheet[2].spent = 99;
    for (const seat of order) {
      const draft = { ...spring };
      assert.equal(bank.request(seat, 1, 0, draft), "pending");
      draft.phrase = "private change";
      assert.equal(bank.request(seat, 1, 0, spring), "duplicate");
      assert.equal(bank.request(seat, 2, 0, spring), "busy");
    }
    assert.deepEqual(
      bank.read(),
      six.map(() => ({ spent: 0, remaining: 3, ready: 0, pending: true })),
    );
    const first = bank.advance(0, active, spend);
    assert.deepEqual(
      first.accepted,
      six.map((seat) => ({ seat, seq: 1, tick: 0, action: spring, slot: 0 })),
    );
    assert.equal(bank.request(0, 3, 44, spring), "cooldown");
    for (const seat of order) assert.equal(bank.request(seat, 4, 45, spring), "pending");
    assert.equal(bank.advance(45, active, spend).accepted.length, 6);
    for (const seat of order) assert.equal(bank.request(seat, 5, 90, spring), "pending");
    assert.equal(bank.advance(90, active, spend).accepted.length, 6);
    assert.equal(bank.request(1, 6, 135, spring), "exhausted");
    assert.deepEqual(
      bank.read(),
      six.map(() => ({ spent: 3, remaining: 0, ready: 135, pending: false })),
    );
    return bank.read();
  }
  assert.deepEqual(play(six), play(six.toReversed()));
});

test("G21a a denied guest retries immediately without exposing a phrase, stale or finished presses never spend", () => {
  const bank = stampBank();
  for (const seat of six) assert.equal(bank.request(seat, 1, 13, spring), "pending");
  const result = bank.advance(13, active.with(2, true), (requests) => ({
    accepted: requests.filter((r) => r.seat !== 5),
    refused: [{ seat: 5, seq: 1, reason: "claimed", winner: { seat: 0, seq: 1 } }],
  }));
  assert.equal(result.accepted.length, 4);
  assert.deepEqual(
    result.refused.find((r) => r.seat === 5),
    { seat: 5, seq: 1, reason: "claimed", winner: { seat: 0, seq: 1 } },
  );
  assert.equal(result.refused.find((r) => r.seat === 2)?.reason, "finished");
  assert.equal(bank.request(5, 1, 14, spring), "duplicate");
  assert.equal(bank.request(5, 2, 13, spring), "closed");
  assert.equal(bank.request(5, 3, 14, spring), "pending");
  assert.equal(bank.advance(14, active, spend).accepted[0].slot, 0);
  assert.deepEqual(bank.read()[5], { spent: 1, remaining: 2, ready: 59, pending: false });
  assert.equal(bank.request(0, 2, 2400, spring), "invalid");
  assert.equal(bank.request(0, 3, 2399, { ...spring, x: NaN }), "invalid");
  assert.equal(bank.request(0, 4, 2399, { ...spring, seat: 5 } as typeof spring), "invalid");
  assert.equal(bank.request(0, 5, 2399, spring), "pending");
  assert.equal(bank.advance(2399, active, spend).accepted.length, 1);
  assert.throws(() => bank.advance(2399, active, spend));
});
