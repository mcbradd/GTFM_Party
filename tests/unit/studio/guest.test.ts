import assert from "node:assert/strict";
import { test } from "node:test";
import { guestSeat, heartbeatMs } from "../../../src/games/edition/online/guest.ts";

const token = "a".repeat(32);
const next = "b".repeat(32);
const ready = { round: 0, phase: "ready" } as const;
const race = { round: 0, phase: "race" } as const;
const result = { round: 0, phase: "result" } as const;
const cover = { seat: 2, membership: 0, clearInputs: true };
function admitted() {
  const guest = guestSeat(2, 4, token);
  assert(guest);
  return guest;
}

test("G05a loss covers once, keeps the seat, and requires a new binding and explicit informed Resume", () => {
  const guest = admitted();
  assert.equal(guest.controller, 4);
  assert.equal(guest.disconnect(3, 0), undefined);
  assert.deepEqual(guest.disconnect(4, 100), cover);
  assert.equal(guest.controller, 0);
  assert.equal(guest.disconnect(4, 101), undefined);
  assert.equal(guest.claim("ABCDEF", 5, 200), false);
  assert.equal(guest.claim(next, 5, 201), false);
  assert.equal(guest.claim(token, 4, 202), false);
  assert(guest.claim(token, 5, 203));
  assert(!guest.claim(token, 6, 204));
  assert(!guest.resume(5, race, race, next, 205));
  assert(!guest.caughtUp(4));
  assert(guest.caughtUp(5));
  assert(!guest.caughtUp(5));
  assert(!guest.resume(5, ready, race, next, 206));
  assert(!guest.resume(5, race, race, token, 207));
  assert(!guest.resume(5, race, race, "invite", 208));
  assert.equal(guest.controller, 0);
  assert.deepEqual(guest.resume(5, race, race, next, 209), {
    seat: 2,
    membership: 5,
    clearInputs: true,
  });
  assert.equal(guest.controller, 5);
  assert.equal(guest.resume(5, race, race, next, 210), undefined);
  assert.equal(guest.disconnect(4, 211), undefined);
  assert(!JSON.stringify(guest).includes(next));
  assert.deepEqual(guest.disconnect(5, 212), cover);
  assert(!guest.claim(token, 6, 213));
  assert(guest.claim(next, 6, 214));
});

test("G05a silence expires at 2000 ms even if an old packet or late heartbeat arrives", () => {
  const guest = admitted();
  assert.equal(heartbeatMs, 500);
  guest.sample(race, 0);
  guest.sample(race, 500, 4);
  guest.sample(race, 2400, 3);
  assert(!guest.sample(race, 2499.99));
  assert.deepEqual(guest.sample(race, 2500, 4), cover);
  assert(!guest.sample(race, 9000, 4));
  assert.equal(guest.controller, 0);
  assert(guest.claim(token, 6, 17499));
  assert(guest.caughtUp(6));
  assert.deepEqual(guest.resume(6, race, race, next, 19000), {
    seat: 2,
    membership: 6,
    clearInputs: true,
  });
  assert(!guest.sample(race, 20999));
  assert.deepEqual(guest.sample(race, 21000), cover);
});

test("G05a healthy idle players, Ready and results do not time out, and a new round has a fresh clock", () => {
  const guest = admitted();
  guest.sample(ready, 0);
  assert(!guest.sample(ready, 9000));
  guest.sample(race, 10000);
  for (let t = 10500; t <= 15000; t += heartbeatMs) assert(!guest.sample(race, t, 4));
  assert(!guest.sample(result, 15001));
  assert(!guest.sample(result, 65000));
  assert(!guest.sample({ ...race, round: 1 }, 66000));
  assert(!guest.sample({ ...race, round: 1 }, 67999));
  assert.deepEqual(guest.sample({ ...race, round: 1 }, 68000), cover);
});

test("G05a exit forfeits the credential, and loss during recovery cannot extend it", () => {
  const left = admitted();
  assert.deepEqual(left.disconnect(4, 1, true), cover);
  assert(!left.claim(token, 5, 2));
  const expired = admitted();
  expired.disconnect(4, 10);
  assert(!expired.claim(token, 5, 15010));
  assert(!expired.claim(token, 5, 15009));
  const interrupted = admitted();
  interrupted.disconnect(4, 0);
  assert(interrupted.claim(token, 5, 2));
  assert(!interrupted.disconnect(5, 1000));
  assert(!interrupted.claim(token, 5, 1001));
  assert(interrupted.claim(token, 6, 1002));
  assert(!interrupted.disconnect(6, 14999));
  assert(!interrupted.claim(token, 7, 15000));
  const leaving = admitted();
  leaving.disconnect(4, 0);
  assert(leaving.claim(token, 5, 1));
  leaving.disconnect(5, 2, true);
  assert(!leaving.claim(token, 6, 3));
});

test("G05a one six-seat roster tolerates divergent controllers at the same result boundary", () => {
  const roster = [1, 2, 3, 4, 5].map((i) => guestSeat(i, i, token));
  assert(roster.every(Boolean));
  const [a, b, c, d, e] = roster;
  assert(a && b && c && d && e);
  for (const g of roster) g?.sample(race, 0);
  a.disconnect(1, 900, true);
  b.disconnect(2, 900);
  c.disconnect(3, 900);
  assert(c.claim(token, 6, 1000));
  assert(c.caughtUp(6));
  d.sample(race, 1000, 4);
  for (const g of roster) g?.sample(race, 2000);
  assert.deepEqual([1, ...roster.map((g) => g?.controller)], [1, 0, 0, 0, 4, 0]);
  assert(!c.resume(6, race, result, next, 2001));
  assert(!c.resume(6, result, { ...ready, round: 1 }, next, 2002));
  assert.deepEqual(c.resume(6, result, result, next, 2003), {
    seat: 3,
    membership: 6,
    clearInputs: true,
  });
  assert.deepEqual([1, ...roster.map((g) => g?.controller)], [1, 0, 0, 6, 4, 0]);
});

test("G05a only guest seats and real membership generations can own a controller", () => {
  for (const seat of [0, -1, 6, 1.1, NaN]) assert(!guestSeat(seat, 1, token));
  for (const member of [0, -1, 1.1, 2 ** 32, NaN]) assert(!guestSeat(2, member, token));
  const guest = guestSeat(2, 5, undefined);
  assert(guest);
  assert.deepEqual(guest.disconnect(5, 0), cover);
  assert(!guest.claim(token, 6, 0));
});
