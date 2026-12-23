import assert from "node:assert/strict";
import test from "node:test";
import { type QuickReceipt, quickFinish } from "../../../src/games/edition/maker/finish.ts";
import { quickResult } from "../../../src/games/edition/online/quickResult.ts";

const members = [1, 4, 5, 2, 3, 12];
function view(seat: number | null) {
  return {
    game: "ABCDEF",
    build: "release",
    seed: 0,
    epoch: 1,
    seat,
    host: seat === 0,
    started: true,
    connected: true,
    review: false,
    membership: seat === null ? 13 : members[seat],
    members: [...members],
    controllers: [...members],
  };
}
function receipt(maker = 0): QuickReceipt {
  const finish = quickFinish(maker);
  const last = [false, true, false, true, false, true];
  for (let t = 0; t < 2399; t++) finish.capture(t, last);
  const outcome = finish.capture(
    2399,
    last.map(() => true),
  );
  assert(outcome);
  return outcome;
}
const seats = [0, 1, 2, 3, 4, 5];
function room() {
  const clients = seats.map((i) => quickResult(view(i), 0));
  const host = clients[0];
  function pulse(t: number) {
    const packet = host.pulse(t);
    assert(packet);
    const replies = clients.map((c) => c.receive(0, structuredClone(packet), t));
    return {
      packet,
      replies,
      deliver: (i: number, now = t) => host.receive(i, structuredClone(replies[i]), now),
    };
  }
  return { clients, host, pulse };
}

test("G27d4 every active seat confirms, then four original humans must answer a fresh probe", () => {
  const { clients, host, pulse } = room();
  const outcome = receipt();
  for (const c of clients) assert(c.offer(1, outcome, 0));
  const proposal = pulse(10);
  const overlap = pulse(11);
  for (const i of [5, 3, 2, 4, 4]) proposal.deliver(i, 12);
  assert(!host.settled(1, 0));
  proposal.deliver(1, 13);
  for (const i of [1, 2, 3, 4, 5]) overlap.deliver(i, 14);
  assert(!host.settled(1, 0), "no probe sent before the final receipt can settle");
  const check = pulse(15);
  check.deliver(1);
  check.deliver(2);
  check.deliver(2);
  assert.equal(host.read().majority, 4);
  assert.deepEqual(host.read().pending, outcome);
  assert.deepEqual(host.read().recap.receipts, []);
  check.deliver(3);
  assert(host.settled(1, 0));
  assert(!clients[5].settled(1, 0));
  pulse(16);
  for (const c of clients) {
    assert(c.settled(1, 0));
    assert(!c.offer(1, outcome, 17));
    const { pending, recap } = c.read();
    assert.equal(pending, null);
    assert.deepEqual(recap, { match: 1, receipts: [outcome] });
    assert(Object.isFrozen(recap.receipts) && Object.isFrozen(recap.receipts[0].ticks));
  }
});

test("G27d4 partition, silence and a single missing result never add credit", () => {
  const { clients, host, pulse } = room();
  const outcome = receipt();
  for (const c of clients) assert(c.offer(1, outcome, 0));
  for (let t = 50; t < 6500; t += 500) {
    const { deliver } = pulse(t);
    for (const i of [1, 2, 3, 4]) deliver(i);
  }
  assert(!host.tick(view(0), 6500));
  assert(!host.pulse(6501));
  assert(!host.settled(1, 0));
  assert.deepEqual(host.read().recap.receipts, []);
  const split = room();
  const opening = split.pulse(100);
  for (const i of [1, 2]) opening.deliver(i);
  opening.deliver(3, 2100);
  assert(!split.host.tick(view(0), 6500));
  const guest = split.clients[2];
  guest.receive(0, opening.packet, 4800);
  assert(!guest.tick(view(2), 5100));
  assert(!guest.receive(0, { ...opening.packet, serial: 100 }, 5101));
  assert(guest.read().stopped);
  assert(!quickResult(view(0), 10).tick(view(0), 9));
});

test("G27d4 from six to four, replacement requires new membership and all new acknowledgments", () => {
  const { clients, host, pulse } = room();
  for (const c of clients) assert(c.offer(1, receipt(), 0));
  const old = pulse(10);
  for (const i of [1, 2, 3, 4, 5]) old.deliver(i);
  const held = view(0);
  held.controllers[4] = held.controllers[5] = 0;
  assert(host.tick(held, 11));
  const smaller = pulse(12);
  for (const i of [1, 2, 3]) smaller.deliver(i);
  assert(!host.settled(1, 0));
  const returning = { ...held, seat: 5, host: false, membership: 14, review: true };
  const replacement = quickResult(returning, 13);
  assert(replacement.offer(1, receipt(), 13));
  assert(!replacement.receive(0, smaller.packet, 13));
  held.controllers[5] = 14;
  assert(host.tick(held, 14));
  assert(replacement.tick({ ...returning, review: false }, 14));
  for (const t of [15, 16]) {
    const round = pulse(t);
    for (const i of [1, 2, 3, 5]) round.deliver(i);
    host.receive(5, old.replies[5], t);
    host.receive(null, round.replies[5], t);
    host.receive(
      5,
      { ...round.replies[5], membership: 14, receipt: { ...receipt(), points: [99] } },
      t,
    );
    if (t === 16) host.receive(5, replacement.receive(0, round.packet, t), t);
    assert(!host.settled(1, 0));
  }
  const last = pulse(17);
  for (const i of [1, 2, 3]) last.deliver(i);
  assert(host.settled(1, 0));
  const final = pulse(18);
  replacement.receive(0, final.packet, 18);
  assert(replacement.settled(1, 0));
  held.controllers[3] = held.controllers[5] = 0;
  assert(!host.tick(held, 19));
  assert(!replacement.tick({ ...returning, connected: false }, 19));
  assert.deepEqual(host.read().recap, replacement.read().recap);
  assert.deepEqual(host.read().recap.receipts, [receipt()]);
});

test("G27d4 reject invented humans and stale generation reuse without re-opening a stopped game", () => {
  for (const change of [
    { game: "B" },
    { epoch: 2 },
    { seed: 44 },
    { build: "stale" },
    { members: [1, 0, 0, 0, 0, 0] },
    { controllers: [1, 4, 4, 2, 3, 12] },
    { connected: false },
  ]) {
    const h = quickResult(view(0), 0);
    assert(!h.tick({ ...view(0), ...change }, 1));
    assert(!h.tick(view(0), 2));
  }
  const h = quickResult(view(0), 0);
  const held = view(0);
  held.controllers[1] = 0;
  assert(h.tick(held, 1));
  assert(!h.tick(view(0), 2));
});

test("G27d4 one human, five CPUs and late Watch rejoin retain only locally verified scores across rematch", () => {
  const sparse = [1, 0, 0, 0, 0, 0];
  const host = quickResult({ ...view(0), members: sparse, controllers: sparse }, 0);
  assert.equal(host.read().majority, 1);
  const outcomes = seats.map(receipt);
  for (const r of outcomes) {
    assert(!host.rematch(2, 1));
    assert(host.offer(1, r, 1));
    assert(host.settled(1, r.maker));
  }
  const full = host.pulse(2);
  assert(full && JSON.stringify(full).length < 12000);
  const late = () => quickResult({ ...view(null), members: sparse, controllers: sparse }, 1);
  const before = late(),
    after = late();
  assert.equal(before.receive(0, full, 2), undefined);
  assert.equal(before.read().recap.receipts.length, 0);
  for (const r of outcomes) {
    assert(before.offer(1, r, 3));
    assert(after.offer(1, r, 3));
    assert(before.settled(1, r.maker));
    assert(!after.settled(1, r.maker));
  }
  assert.equal(after.receive(0, full, 4), undefined);
  for (const c of [host, before, after]) {
    assert.deepEqual(c.read().recap.receipts, outcomes);
    assert(!c.rematch(3, 5));
    assert(c.rematch(2, 5));
    assert(!c.settled(1, 5));
    assert(!c.offer(1, outcomes[0], 6));
    assert(c.offer(2, outcomes[0], 6));
  }
  after.receive(0, full, 6);
  assert(!after.settled(2, 0));
  const next = host.pulse(7);
  after.receive(0, next, 7);
  assert(after.settled(2, 0));
  assert.equal(after.read().recap.receipts.length, 1);
  const lateRematch = quickResult({ ...view(null), members: sparse, controllers: sparse }, 7, 2);
  lateRematch.receive(0, next, 8);
  assert(lateRematch.offer(2, outcomes[0], 8));
  assert.deepEqual(lateRematch.read().recap, host.read().recap);
});

test("G27d4 host disappears on the second result, every peer retains the first and only the first", () => {
  const { host, clients, pulse } = room();
  for (const c of clients) assert(c.offer(1, receipt(), 0));
  for (const t of [10, 20, 30]) {
    const p = pulse(t);
    for (const seat of [1, 2, 3, 4, 5]) p.deliver(seat);
  }
  for (const c of clients) assert(c.offer(1, receipt(1), 40));
  const early = pulse(50);
  for (const seat of [1, 2, 3, 4]) early.deliver(seat);
  host.stop();
  for (const i of [1, 2, 3, 4, 5]) {
    const guest = clients[i];
    assert(!guest.tick(view(i), 5050));
    assert(!guest.settled(1, 1));
    assert(guest.settled(1, 0));
    assert.deepEqual(guest.read().recap, { match: 1, receipts: [receipt()] });
  }
});

test("G27d4 stale sessions, forged paid totals, missing replay, and valid but divergent outcomes cannot confirm", () => {
  const { host, clients, pulse } = room();
  const agreed = receipt();
  assert(!host.offer(1, { ...agreed, points: [99, 0, 0, 0, 0, 0] }, 0));
  assert(host.offer(1, agreed, 0));
  const other = quickFinish(0).capture(
    0,
    seats.map(() => true),
  );
  assert(other && clients[1].offer(1, other, 0));
  const first = pulse(1);
  assert(!clients[1].read().live);
  assert(!first.replies[1]);
  assert.equal(first.replies[2]?.receipt, null);
  const peer = quickResult(view(1), 0);
  assert(peer.offer(1, agreed, 0));
  for (const bad of [
    { epoch: 5 },
    { match: 2 },
    { seed: 1 },
    { build: "x" },
    { game: "old" },
    { protocol: 0 },
    { confirmed: 2 },
    { extra: 1 },
    { receipts: [{ ...agreed, points: [3] }] },
  ]) {
    assert.equal(peer.receive(0, { ...first.packet, ...bad }, 1), undefined);
  }
  const valid = peer.receive(0, first.packet, 2);
  assert.deepEqual(valid?.receipt, agreed);
  assert(!peer.receive(0, first.packet, 3));
  for (const i of [2, 3, 4, 5]) assert(clients[i].offer(1, agreed, 3));
  for (const t of [5, 6, 7]) {
    const p = pulse(t);
    for (const i of [2, 3, 4, 5]) p.deliver(i);
    host.receive(1, valid, t);
    host.receive(1, { ...valid, serial: p.packet.serial, receipt: other }, t);
    host.receive(1, { ...valid, serial: p.packet.serial, match: 2 }, t);
    host.receive(1, { ...valid, serial: p.packet.serial, seat: 2 }, t);
    assert(!host.settled(1, 0));
  }
});
