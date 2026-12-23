import assert from "node:assert/strict";
import test from "node:test";
import { type QuickReceipt, quickFinish } from "../../../src/games/edition/maker/finish.ts";
import { quickResult } from "../../../src/games/edition/online/quickResult.ts";

const members = [7, 4, 5, 2, 3, 12];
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
    membership: seat === null ? 0 : members[seat],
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
