import assert from "node:assert/strict";
import { test } from "node:test";
import { authorityLease, leaseMs, presenceReply } from "../../../src/games/edition/online/lease.ts";

const members = [1, 1, 2, 3, 4, 5];
const finish = {
  version: 1 as const,
  round: 3,
  seed: 864,
  tick: 530,
  sequence: 2025,
  digest: 73481,
};
function open(roster = members) {
  const lease = authorityLease(77, roster, 0);
  assert(lease);
  return lease;
}
function receipt(pulse: unknown, member: number) {
  const ack = presenceReply(pulse, 77, member, 0);
  assert(ack);
  return ack;
}
test("G06c2 all 64 partitions require a majority of the original seats on one fresh pulse", () => {
  for (let mask = 0; mask < 64; mask++)
    for (const order of [
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
    ]) {
      const lease = open();
      const pulse = lease.pulse(100, finish);
      let seals = 0;
      const survivors = order.filter((i) => mask & (1 << i));
      for (const seat of survivors) {
        const confirmed = lease.confirm(seat, seat, receipt(pulse, seat), 120);
        if (confirmed) {
          assert.deepEqual(confirmed, finish);
          seals++;
        }
      }
      assert.equal(seals, survivors.length >= 3 ? 1 : 0);
      assert.equal(lease.live(leaseMs), survivors.length >= 3);
    }
});

test("G06c2 duplicate and delayed historical confirmations cannot grant another term or settle", () => {
  const lease = open();
  const before = lease.pulse(50);
  const current = lease.pulse(100, finish);
  for (const seat of [1, 2, 3]) {
    assert(!lease.confirm(seat, seat, receipt(before, seat), 120));
    assert(!lease.confirm(seat, seat, receipt(before, seat), 120));
  }
  assert.equal(lease.lastQuorum, 50);
  for (const seat of [1, 2]) assert(!lease.confirm(seat, seat, receipt(current, seat), 122));
  for (const bad of [
    ["present", 76, 2, 3],
    ["present", 77, 1, 3],
    ["present", 77, 3, 3],
    ["present", 77, 2, 99],
    ["present", 77, 2, 3, finish],
    ["finishAck", finish],
    [],
    null,
    {},
    ["present", 77, NaN, 3],
  ])
    assert(!lease.confirm(3, 3, bad, 123));
  assert(!lease.confirm(3, 4, receipt(current, 3), 124));
  assert(!lease.confirm(0, 1, receipt(current, 1), 124));
  assert(!lease.confirm(6, 6, receipt(current, 6), 124));
  assert(!lease.confirm(3, 3, receipt(current, 3), 80));
  assert.deepEqual(lease.confirm(3, 3, receipt(current, 3), 400), finish);
  assert.equal(lease.lastQuorum, 100);
  assert(!lease.confirm(3, 3, receipt(current, 3), 401));
  assert(!lease.confirm(4, 4, receipt(current, 4), 401));
  assert(lease.live(100 + leaseMs - 0.01));
  assert(!lease.live(100 + leaseMs));
  assert(!lease.pulse(100 + leaseMs + 1));
  assert(!lease.live(101));
});

test("G06c2 retiring three wires cannot shrink quorum and authenticated review restores liveness only", () => {
  const roster = members.slice();
  const lease = open(roster);
  roster.fill(0, 3);
  const prior = lease.pulse(100, finish);
  for (const seat of [3, 4, 5]) assert(lease.retire(seat, seat));
  assert(!lease.retire(3, 3));
  const pulse = lease.pulse(200, finish);
  for (const seat of [1, 2, 3, 4, 5]) assert(!lease.confirm(seat, seat, receipt(pulse, seat), 220));
  assert.equal(lease.lastQuorum, 0);
  assert(!lease.review(3, 3));
  assert(!lease.review(0, 6));
  assert(!lease.review(1, 6));
  assert(lease.review(3, 6));
  assert(!lease.retire(3, 3));
  assert(!lease.confirm(3, 6, receipt(prior, 6), 240));
  assert(!lease.confirm(3, 6, receipt(pulse, 6), 240));
  const fresh = lease.pulse(300);
  for (const [seat, member] of [
    [1, 1],
    [2, 2],
    [3, 6],
  ])
    assert(!lease.confirm(seat, member, receipt(fresh, member), 320));
  assert.equal(lease.lastQuorum, 300);
  assert(lease.live(leaseMs));
  assert(!lease.live(leaseMs + 300));
});

test("G06c2 mixed CPU rooms never gain voters from standby, Watch or reassigned connections", () => {
  const lease = open([1, 0, 2, 0, 0, 0]);
  assert.equal(lease.majority, 2);
  assert(!lease.review(1, 8));
  const pulse = lease.pulse(500, finish);
  assert(!lease.confirm(1, 8, receipt(pulse, 8), 550));
  assert.deepEqual(lease.confirm(2, 2, receipt(pulse, 2), 560), finish);
  const solo = open([1, 0, 0, 0, 0, 0]);
  assert.equal(solo.majority, 1);
  assert(solo.live(1000000));
});

test("G06c2 an expired or inconsistent host clock cannot be revived by a queued majority", () => {
  const lease = open();
  const old = lease.pulse(2000, finish);
  for (const seat of [1, 2, 3, 4, 5])
    assert(!lease.confirm(seat, seat, receipt(old, seat), leaseMs));
  assert.equal(lease.lastQuorum, 0);
  assert(!lease.live(leaseMs + 1));
  assert(!lease.live(1));
  assert(!lease.live(NaN));
  assert(!lease.review(1, 8));
  assert(leaseMs + 5000 + 500 < 13000);
});
test("G06c2 replies require a monotonic host pulse on the existing epoch and membership", () => {
  const valid = ["presence", 77, 3];
  assert.deepEqual(presenceReply(valid, 77, 9, 2), ["present", 77, 3, 9]);
  for (const bad of [
    [],
    null,
    ["presence", 77, 0],
    ["presence", 76, 3],
    ["presence", 77, 2],
    ["presence", 77, 4, 1],
    ["presence", 77, Infinity],
    ["presence", 77, "4"],
  ])
    assert(!presenceReply(bad, 77, 9, 2));
  assert(!presenceReply(valid, 77, 0, 2));
  assert(!authorityLease(0, members, 0));
  assert(!authorityLease(77, [0, 1, 2, 3, 4, 5], 0));
  assert(!authorityLease(77, [1, 1], 0));
  assert(!authorityLease(77, members, NaN));
});

test("G06c2 partial pulses cannot be pooled across a partition or revived after host suspension", () => {
  const lease = open();
  const left = lease.pulse(500, finish);
  const right = lease.pulse(1000, finish);
  for (const seat of [1, 2]) assert(!lease.confirm(seat, seat, receipt(left, seat), 1200));
  for (const seat of [3, 4]) assert(!lease.confirm(seat, seat, receipt(right, seat), 1200));
  assert.equal(lease.lastQuorum, 0);
  assert(!lease.confirm(3, 3, receipt(left, 3), 2500));
  assert.equal(lease.lastQuorum, 0);
  const queued = lease.pulse(leaseMs - 1, finish);
  for (const seat of [1, 2]) assert(!lease.confirm(seat, seat, receipt(queued, seat), leaseMs - 1));
  // The first task run by an inactive host on wake may be the queued
  // deciding response. Expiry must win before any timer gets to run.
  assert(!lease.confirm(3, 3, receipt(queued, 3), leaseMs));
  assert(!lease.pulse(leaseMs + 1));
  assert(!lease.live(leaseMs - 1));
});

test("G06c2 slow consecutive confirmations use the actual send time even with earlier pulses in flight", () => {
  const lease = open();
  const earlier = lease.pulse(500, finish);
  const later = lease.pulse(1000, finish);
  for (const seat of [1, 2]) {
    assert(!lease.confirm(seat, seat, receipt(earlier, seat), 1010));
    assert(!lease.confirm(seat, seat, receipt(later, seat), 1010));
  }
  assert.deepEqual(lease.confirm(3, 3, receipt(later, 3), 1770), finish);
  assert(!lease.confirm(3, 3, receipt(earlier, 3), 1800));
  assert.equal(lease.lastQuorum, 1000);
  assert(!lease.live(leaseMs + 1000));
});

test("G06d3b only the installed authority and its live peers can renew the original majority", () => {
  const controllers = [0, 1, 2, 3, 4, 0];
  const lease = authorityLease(77, members, 0, 2, controllers);
  assert(lease);
  assert.equal(lease.majority, 4);
  const pulse = lease.pulse(500, finish);
  assert(!lease.retire(2, 2));
  for (const id of [0, 2, 5, 1, 3])
    assert(!lease.confirm(id, members[id], receipt(pulse, members[id]), 600));
  assert.equal(lease.lastQuorum, 0);
  assert.equal(lease.confirm(4, 4, receipt(pulse, 4), 600), finish);
  assert.equal(lease.lastQuorum, 500);
  assert(lease.retire(4, 4));
  assert(!lease.live(500 + leaseMs));
  for (const id of [0, 5, 6, -1, 1.5]) assert(!authorityLease(77, members, 0, id, controllers));
  assert(!authorityLease(77, members, 0, 2, controllers.with(1, 7)));
  assert(!authorityLease(77, members, 0, 2, controllers.with(0, 1)));
});
