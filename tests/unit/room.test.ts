import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import type Peer from "peerjs";
import { create } from "../../src/games/gtfm_party/match.ts";
import { host, join } from "../../src/games/gtfm_party/room.ts";
import type { State } from "../../src/games/gtfm_party/types.ts";

class Wire extends EventEmitter {
  sent: unknown[] = [];
  open = true;
  send(data: unknown) {
    this.sent.push(data);
  }
  close() {
    this.open = false;
    this.emit("close");
  }
}
class Broker extends EventEmitter {
  wire = new Wire();
  dead = false;
  connect() {
    return this.wire;
  }
  destroy() {
    this.dead = true;
    this.emit("close");
  }
  create = () => this as unknown as Peer;
  accept() {
    const wire = new Wire();
    this.emit("connection", wire);
    wire.emit("open");
    return wire;
  }
}
const noop = () => {};
test("six seats, ownership, stale and malformed actions, late joins and CPU takeover", async () => {
  const peer = new Broker();
  let seats: boolean[] = [];
  const inputs: unknown[] = [];
  const pending = host(
    (s) => {
      seats = s;
    },
    (...args) => inputs.push(args),
    assert.fail,
    peer.create,
  );
  peer.emit("open");
  const room = await pending;
  assert.match(room.code, /^[A-Z]{4}$/);
  const first = peer.accept();
  for (let i = 0; i < 4; i++) peer.accept();
  assert.deepEqual(seats, Array(6).fill(true));
  assert.deepEqual(peer.accept().sent, [{ reject: "full" }]);
  room.start();
  const state: State = {
    humans: seats,
    turn: 1,
    phase: "build",
    left: 70,
    scores: Array(6).fill(0),
    stamps: [],
    start: -1,
    end: -1,
    delta: 0,
    runners: [],
  };
  room.publish(state);
  const cmd = { turn: 1, phase: "build", action: { kind: "place", cell: 1, word: "rock" } };
  for (const bad of [
    null,
    {},
    { ...cmd, turn: 2 },
    { ...cmd, phase: "race" },
    { ...cmd, action: { ...cmd.action, word: "text" } },
    { ...cmd, action: { kind: "move", dir: 2 } },
  ])
    first.emit("data", bad);
  first.emit("data", { ...cmd, seat: 3 });
  assert.deepEqual(inputs, [[1, cmd.action, 1, "build"]]);
  first.close();
  first.emit("data", cmd);
  assert.equal(inputs.length, 1);
  assert.equal(seats[1], false);
  assert.deepEqual(peer.accept().sent, [{ reject: "started" }]);
  room.close();
  assert.ok(peer.dead);
});
test("both setup paths expire before 20 seconds and tear down", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const a = new Broker(),
    b = new Broker();
  const pending = [host(noop, noop, noop, a.create), join("ABCD", noop, noop, b.create)];
  b.emit("open");
  t.mock.timers.tick(19000);
  await Promise.all(pending.map((p) => assert.rejects(p, /time/i)));
  assert.ok(a.dead && b.dead);
});
test("guest reports host loss once and drops malformed states", async () => {
  const peer = new Broker();
  const lost: string[] = [];
  const pending = join(
    "QWER",
    () => assert.fail(),
    (s) => lost.push(s),
    peer.create,
  );
  peer.emit("open");
  peer.wire.emit("data", { seat: 2 });
  const guest = await pending;
  assert.equal(guest.seat, 2);
  peer.wire.emit("data", { state: { phase: "race" } });
  peer.wire.close();
  guest.close();
  assert.equal(lost.length, 1);
  assert.ok(peer.dead);
});
test("guests accept only valid class locks and distinct available stamp classes", async () => {
  const peer = new Broker();
  const states: State[] = [];
  const pending = join(
    "QWER",
    (s) => states.push(s),
    () => {},
    peer.create,
  );
  peer.emit("open");
  peer.wire.emit("data", { seat: 2 });
  const guest = await pending;
  const state = { ...create(Array(6).fill(true)), phase: "build", usedClasses: ["jump"] };
  try {
    for (const usedClasses of [undefined, "jump", ["clear"], ["jump", "jump"], ["bogus"]])
      peer.wire.emit("data", { state: { ...state, usedClasses } });
    for (const stamps of [
      [{ cell: 2, word: "star" }],
      [
        { cell: 2, word: "rock" },
        { cell: 3, word: "frozen crate" },
      ],
    ])
      peer.wire.emit("data", { state: { ...state, stamps } });
    peer.wire.emit("data", { state });
    assert.deepEqual(states, [state]);
  } finally {
    guest.close();
  }
});
