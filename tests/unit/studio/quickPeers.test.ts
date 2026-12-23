import assert from "node:assert/strict";
import test from "node:test";
import {
  quickLobby,
  quickPacket,
  quickRoster,
} from "../../../src/games/edition/online/quickLobby.ts";

const build = "a".repeat(40);
const key = (n: number) => n.toString(16).padStart(32, "0");
const hello = (n: number) => ["hello", 1, "quick", "ABCDEF", build, 17, "join", key(n)];
const watch = ["hello", 1, "quick", "ABCDEF", build, 17, "watch", null];
const create = () => quickLobby("ABCDEF", build, 17);
const seats = [1, 2, 3, 4, 5];

test("G27d1 host starts only with agreed ready humans; watchers have no seat, vote, or controller", () => {
  const lobby = create();
  for (const [offset, value] of [
    [1, 2],
    [2, "Race"],
    [3, "ABCDEG"],
    [4, "wrong"],
    [5, 16],
    [6, "host"],
    [7, "bad"],
  ] as const)
    assert.equal(typeof lobby.join(hello(1).with(offset, value), 0), "string");
  assert.equal(lobby.ready(1), true);
  for (const seat of seats) {
    const member = lobby.join(hello(seat), 0);
    assert.deepEqual(member, { seat, membership: seat + 1, review: false });
    assert.equal(lobby.start(), false);
    assert.equal(lobby.ready(seat + 1), true);
  }
  assert.equal(typeof lobby.join(hello(1), 0), "string");
  assert.equal(typeof lobby.join(hello(6), 0), "string");
  for (let i = 0; i < 6; i++) {
    const viewer = lobby.join(watch, 0);
    assert.deepEqual(viewer, { seat: null, membership: 7 + i, review: false });
    assert.equal(lobby.ready(7 + i), false);
    assert.equal(lobby.controller(7 + i), undefined);
  }
  assert.equal(typeof lobby.join(watch, 0), "string");
  assert(lobby.start());
  assert(!lobby.start());
  const view = lobby.read();
  assert.deepEqual(view.members, [1, 2, 3, 4, 5, 6]);
  assert(quickRoster(view));
  assert(!JSON.stringify(view).includes(key(1)));
  assert.equal(quickRoster({ ...view, members: [1, 2, 3, 4, 5, 2] }), false);
  view.controllers[1] = 0;
  assert.equal(lobby.controller(2), 1);
});

test("G27d1 disconnected CPU cover freezes the voting seats; review cannot command, replay or extend the key", () => {
  const lobby = create();
  lobby.join(hello(1), 0);
  lobby.ready(1);
  lobby.ready(2);
  assert(lobby.start());
  assert(lobby.drop(2, 200));
  assert.equal(lobby.controller(2), undefined);
  assert.deepEqual(lobby.read().controllers, [1, 0, 0, 0, 0, 0]);
  assert.deepEqual(lobby.read().members, [1, 2, 0, 0, 0, 0]);
  assert.equal(typeof lobby.join(hello(2), 300), "string");
  assert.deepEqual(lobby.join(hello(1), 300), { seat: 1, membership: 3, review: true });
  assert.equal(lobby.controller(3), undefined);
  assert(!lobby.ready(3, key(2)));
  assert(!lobby.admit(2));
  assert(lobby.admit(3));
  assert(!lobby.ready(3, key(1)));
  assert(lobby.ready(3, key(2)));
  assert.equal(lobby.controller(3), 1);
  assert(!lobby.drop(2, 350));
  assert(lobby.drop(3, 400));
  assert.equal(typeof lobby.join(hello(1), 401), "string");
  assert.deepEqual(lobby.join(hello(2), 401), { seat: 1, membership: 4, review: true });
  lobby.drop(4, 450);
  assert.equal(typeof lobby.join(hello(2), 15400), "string");
  assert.deepEqual(lobby.join(watch, 15401), { seat: null, membership: 5, review: false });
});

test("G27d1 lobby replacement clears Ready, explicit departure clears capability, bounded JSON never queues blindly", () => {
  const lobby = create();
  lobby.join(hello(1), 0);
  lobby.ready(2);
  lobby.drop(2, 100, true);
  assert.deepEqual(lobby.join(hello(2), 101), { seat: 1, membership: 3, review: false });
  assert.equal(lobby.read().ready[1], false);
  lobby.ready(1);
  lobby.ready(3);
  lobby.start();
  lobby.drop(3, 200, true);
  assert.equal(typeof lobby.join(hello(2), 201), "string");
  assert(quickPacket(["data", "a".repeat(12288)], 0));
  assert(!quickPacket(["data", "💧".repeat(5000)], 0));
  assert(!quickPacket(["data", {}], 1_000_000));
  assert(!quickPacket(["data", 1n], 0));
});
