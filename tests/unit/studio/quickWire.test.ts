import assert from "node:assert/strict";
import test from "node:test";
import { makeTurn } from "../../../src/games/edition/maker/edit.ts";
import { stampBank } from "../../../src/games/edition/maker/stampBank.ts";
import {
  type QuickBinding,
  type QuickFrame,
  quickReceiver,
  quickSample,
  quickSender,
} from "../../../src/games/edition/online/quickWire.ts";

const grant: QuickBinding = {
  game: "ABCDEF",
  build: "release-1",
  epoch: 2,
  membership: 4,
  seat: 2,
};
const frame: QuickFrame = { match: 1, contest: 2, phase: "run", seed: 0, startMs: 7231.75 };
const make: QuickFrame = { ...frame, phase: "make" };
const count: QuickFrame = { ...frame, phase: "count" };
const zero = { axis: 0, jump: false };
const held = { axis: -0.5, jump: true, grip: true };
const stamp = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
const lift = { lift: 12, generation: 1 };
const at = (tick: number) => frame.startMs + (tick * 1000) / 60;
const fail = () => assert.fail("refused input reached authority");
function wire(tick = 0) {
  const event = quickSender(grant)(frame, tick, held, stamp);
  assert.ok(event);
  return event;
}

test("G27c host and five members drive separate streams into one G21 bank, never Watch", () => {
  const bank = stampBank();
  const bindings = Array.from({ length: 6 }, (_, seat) => ({ ...grant, seat }));
  const packets = bindings.map((binding, seat) =>
    quickSender(binding)(frame, 2399, { axis: seat / 5, jump: !seat }, stamp),
  );
  const jitter = [0.1, 2, 50, 114, 190, 216.65];
  for (const seat of [5, 2, 1, 0, 4, 3]) {
    const receive = quickReceiver<string>(bindings[seat]);
    for (const [i, packet] of packets.entries())
      if (i !== seat) assert.equal(receive(frame, packet, at(2399), fail), undefined);
    const receipt = receive(
      frame,
      JSON.parse(JSON.stringify(packets[seat])),
      at(2399) + jitter[seat],
      (command) => {
        assert.equal(command.seat, seat);
        assert.deepEqual(command.input, { axis: seat / 5, jump: !seat });
        const { action, seq, tick } = command;
        assert.ok(action && typeof action === "object");
        return bank.request(seat, seq, tick, action);
      },
    );
    assert.deepEqual(receipt, { status: "admit", decision: "pending", seq: 1, duplicate: false });
  }
  assert.ok(bank.read().every((row) => row.pending));
  const watch = { ...grant, seat: null };
  assert.equal(quickSender(watch)(frame, 0, zero), undefined);
  assert.equal(quickReceiver(watch)(frame, packets[2], at(2399), fail), undefined);
});

test("G27c common deadlines include exactly ticks 2159, 89 and 2399 with no retiming", () => {
  for (const [page, last] of [
    [make, 2159],
    [count, 89],
    [frame, 2399],
  ] as const) {
    assert.equal(quickSample(page, at(0) - 0.001), undefined);
    assert.equal(quickSample(page, at(0)), 0);
    assert.equal(quickSample(page, at(last)), last);
    assert.equal(quickSample(page, at(last + 1) - 0.001), last);
    assert.equal(quickSample(page, at(last + 1)), undefined);
    const encode = quickSender(grant);
    assert.equal(encode(page, last + 1, zero), undefined);
    const packet = encode(page, last, zero);
    assert.ok(packet);
    for (const [time, status] of [
      [at(last) - 0.001, "early"],
      [at(last + 13), "late"],
    ] as const) {
      const receive = quickReceiver(grant);
      assert.equal(receive(page, packet, time, fail)?.status, status);
      const duplicate = receive(page, packet, at(last + 15), fail);
      assert.ok(duplicate?.duplicate && duplicate.status === status);
    }
    const receive = quickReceiver<number>(grant);
    assert.equal(receive(page, packet, at(last + 13) - 0.001, (c) => c.tick)?.decision, last);
    assert.equal(
      quickReceiver(grant)({ ...page, through: last }, packet, at(last + 13), fail)?.status,
      "closed",
    );
  }
});

test("G27c private Make drafts never reach maker. Count samples held keys but no stamp", () => {
  const other = quickSender({ ...grant, seat: 0 });
  assert.ok(other(make, 0, zero));
  assert.equal(other(make, 0, zero, "go"), undefined);
  assert.equal(other(make, 0, zero, stamp), undefined);
  const encode = quickSender(grant);
  assert.equal(encode(make, 0, held, stamp), undefined);
  assert.equal(encode(make, 0, zero, lift), undefined);
  assert.equal(encode(count, 0, zero, stamp), undefined);
  assert.equal(encode(frame, 0, held, "proof"), undefined);
  const packet = encode(make, 2159, zero, stamp);
  const turn = makeTurn(2, make.startMs, (s) => ({ word: s.phrase }));
  const receive = quickReceiver<string>(grant);
  const now = at(2172) - 0.01;
  assert.equal(
    receive(make, packet, now, (c) => {
      const action = c.action;
      assert.ok(action && typeof action === "object" && "phrase" in action);
      return turn.request(c.seat, c.tick, now, action);
    })?.decision,
    "pending",
  );
  assert.equal(turn.advance(at(2172)), "accepted");
  assert.equal(turn.read().edits.length, 1);
  for (const op of ["undo", "go", "proof", "aim"] as const)
    assert.ok(quickSender(grant)(make, 0, zero, op));
  assert.ok(encode(count, 0, held));
  assert.ok(encode(frame, 0, held, lift));
});

test("G27c foreign context and lookalike fields cannot spend a sequence or supply arrival", () => {
  const first = wire();
  const receive = quickReceiver<number>(grant);
  const patches = [
    { game: "ABCDEF2" },
    { build: "release-2" },
    { membership: 5 },
    { epoch: 1 },
    { seat: 0 },
    { seat: null },
    { mode: "Race" },
    { kind: "claim" },
    { protocol: 2 },
    { match: 2 },
    { contest: 3 },
    { phase: "orders" },
    { seed: 1 },
    { tick: -1 },
    { tick: 2400 },
    { tick: 0.5 },
    { seq: 0 },
    { seq: 2 ** 32 },
    { seq: 3.5 },
    { receivedMs: at(0) },
    { input: null },
    { input: [0, true] },
    { input: { ...held, axis: 1.01 } },
    { input: { ...held, axis: NaN } },
    { input: { ...held, jump: 1 } },
    { input: { ...held, grip: "true" } },
    { input: { ...held, draft: "secret" } },
    { action: "proof" },
    { action: { ...lift, generation: 0 } },
    { action: { ...lift, owner: 1 } },
    { action: { ...stamp, phrase: " " } },
    { action: { ...stamp, phrase: "x".repeat(129) } },
    { action: { ...stamp, turn: 65536 } },
    { action: { ...stamp, y: 0.1 } },
    { action: { ...stamp, x: 2 ** 31 } },
    { action: { ...stamp, seat: 2 } },
    { action: Object.create(stamp) },
    { action: undefined },
  ];
  for (const patch of patches)
    assert.equal(
      receive(frame, { ...first, ...patch }, at(0), fail),
      undefined,
      JSON.stringify(patch),
    );
  for (const value of [null, false, [], Object.create(first)])
    assert.equal(receive(frame, value, at(0), fail), undefined);
  assert.equal(receive(frame, first, NaN, fail), undefined);
  assert.equal(receive(frame, first, at(0), (c) => c.seq)?.decision, 1);
  for (const patch of [
    { game: "" },
    { build: " " },
    { seat: 6 },
    { seat: -1 },
    { membership: 0 },
    { epoch: 0 },
  ]) {
    assert.equal(quickSender({ ...grant, ...patch })(frame, 0, zero), undefined);
  }
  assert.equal(quickSender(grant, 0xffffffff)(frame, 0, zero), undefined);
});

test("G27c authenticated expired slots do not strand live input. Unknown gaps require resync", () => {
  const send = quickSender(grant),
    receive = quickReceiver<number>(grant);
  const a = send(make, 2159, zero, "go"),
    b = send(count, 89, held),
    c = send(frame, 0, zero);
  assert.equal(receive(frame, c, at(0), fail), undefined);
  assert.equal(receive(frame, a, at(0), fail)?.status, "closed");
  assert.equal(receive(frame, b, at(0), fail)?.status, "closed");
  assert.equal(receive(frame, c, at(0), (p) => p.seq)?.decision, 3);
  const expired = send(frame, 1, held);
  assert.equal(receive(frame, expired, at(14), fail)?.status, "late");
  assert.equal(receive(frame, send(frame, 14, zero), at(14), (p) => p.tick)?.decision, 14);
  assert.equal(receive(frame, { ...wire(13), seq: 6 }, at(14), fail)?.status, "closed");
  const fresh = { ...frame, contest: 3, phase: "make" as const, seed: 36 };
  assert.equal(receive(fresh, { ...wire(15), seq: 7 }, at(16), fail)?.status, "closed");
  assert.equal(
    receive(fresh, quickSender(grant, 7)(fresh, 0, zero), at(0), (p) => p.seq)?.decision,
    8,
  );
});

test("G27c a personal receipt replays only identical content and expires after 64 outcomes", () => {
  const send = quickSender(grant, 10);
  const receive = quickReceiver<{ moves: number[] }>(grant, 10);
  const mutable = { ...held };
  const first = send(frame, 2, mutable, stamp);
  assert.ok(first);
  mutable.axis = 0;
  const receipt = receive(frame, first, at(3), (c) => ({ moves: [c.input.axis] }));
  assert.deepEqual(receipt?.decision, { moves: [-0.5] });
  receipt?.decision?.moves.push(9);
  const repeat = receive(frame, structuredClone(first), at(99), fail);
  assert.ok(repeat?.duplicate);
  assert.deepEqual(repeat.decision, { moves: [-0.5] });
  assert.equal(receive(frame, { ...first, input: mutable }, at(99), fail), undefined);
  assert.equal(receive(frame, { ...first, action: lift }, at(99), fail), undefined);
  for (let tick = 3; tick < 67; tick++)
    assert.equal(
      receive(frame, send(frame, tick, zero), at(tick), () => ({ moves: [] }))?.status,
      "admit",
    );
  assert.equal(receive(frame, first, at(99), fail), undefined);
});

test("G27c a delayed callback cannot unseal the prefix and a new phase clears that prefix", () => {
  const receive = quickReceiver<number>(grant);
  const send = quickSender(grant);
  const old = send(frame, 2, zero),
    delayed = send(frame, 3, held);
  const gaps: number[] = [];
  assert.equal(
    receive(frame, delayed, at(3), fail, (n) => gaps.push(n)),
    undefined,
  );
  assert.deepEqual(gaps, [1]);
  assert.equal(receive({ ...frame, through: 4 }, old, at(17), fail)?.status, "closed");
  assert.equal(receive(frame, delayed, at(4), fail)?.status, "closed");
  const fresh = { ...make, match: 2, contest: 0, seed: 36, startMs: at(9000) };
  const now = send(fresh, 0, zero);
  assert.equal(receive(fresh, now, fresh.startMs, (c) => c.seq)?.decision, 3);
  assert.equal(receive(frame, wire(), at(0), fail), undefined);
  assert.equal(send(frame, 25, held), undefined);
});

test("G27c membership rotates without exporting private adapter state or reusing a prior sequence", () => {
  const privateGrant = { ...grant, token: "held by adapter" };
  const send = quickSender(privateGrant);
  const original = send(frame, 0, held, stamp);
  assert.ok(original && !("token" in original));
  privateGrant.membership++;
  assert.equal(send(frame, 1, zero)?.membership, grant.membership);
  const renewed = quickReceiver<number>(privateGrant, 1);
  assert.equal(renewed(frame, original, at(1), fail), undefined);
  assert.equal(renewed(frame, quickSender(privateGrant)(frame, 1, zero), at(1), fail), undefined);
  const next = quickSender(privateGrant, 1)(frame, 1, zero);
  assert.equal(renewed(frame, next, at(1), (c) => c.seq)?.decision, 2);
});
