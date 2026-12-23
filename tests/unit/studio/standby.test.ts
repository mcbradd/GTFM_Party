import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { standbyLinks, standbyRoster } from "../../../src/games/edition/online/standby.ts";

const guests = [1, 2, 3, 4, 5];
const players = guests.map((seat) => ({ seat, membership: seat + 10, peer: `player-${seat}` }));
const binding = (seat: number) => ({
  seat,
  membership: seat + 10,
  mode: "Race" as const,
  game: "ABCDEF",
  epoch: 42,
  shareItems: true,
});
const roster = standbyRoster(42, 1, players);
assert(roster);

class Wire extends EventEmitter {
  sent: unknown[] = [];
  send(raw: unknown) {
    this.sent.push(raw);
  }
  open = false;
  closed = false;
  peer: string;
  metadata: unknown;
  constructor(peer: string, metadata: unknown) {
    super();
    this.peer = peer;
    this.metadata = metadata;
  }
  ready() {
    this.open = true;
    this.emit("open");
  }
  close() {
    if (this.closed) return;
    this.open = false;
    this.closed = true;
    this.emit("close");
  }
}
function guest(seat: number) {
  const outgoing: Wire[] = [];
  const mesh = standbyLinks(binding(seat), `player-${seat}`, (peer, metadata) => {
    const wire = new Wire(peer, metadata);
    outgoing.push(wire);
    return wire;
  });
  assert(mesh);
  return { mesh, outgoing };
}

test("G06c1 ten direct standby links bind the five guests in both directions without granting actions", () => {
  const clients = guests.map(guest);
  try {
    for (const { mesh } of clients) assert(mesh.approve(structuredClone(roster)));
    assert.equal(clients.flatMap((c) => c.outgoing).length, 10);
    for (const [index, { mesh, outgoing }] of clients.entries()) {
      for (const wire of outgoing) {
        const target = players.findIndex((p) => p.peer === wire.peer);
        assert(target > index);
        const remote = clients[target].mesh;
        const incoming = new Wire(players[index].peer, structuredClone(wire.metadata));
        assert(remote.accept(incoming));
        assert(!mesh.binding(wire));
        assert(!remote.binding(incoming));
        wire.ready();
        incoming.ready();
        assert.deepEqual(mesh.binding(wire), { ...binding(target + 1), controller: target + 11 });
        assert.deepEqual(remote.binding(incoming), {
          ...binding(index + 1),
          controller: index + 11,
        });
        assert.equal(incoming.listenerCount("data"), 0);
        assert.equal(wire.listenerCount("data"), 0);
      }
    }
    assert.deepEqual(
      clients.map((c) => c.mesh.connected),
      [4, 4, 4, 4, 4],
    );
  } finally {
    for (const { mesh, outgoing } of clients) {
      mesh.close();
      mesh.close();
      assert(outgoing.every((w) => w.closed));
      assert.equal(mesh.connected, 0);
      assert(!mesh.approve(roster));
    }
  }
});

test("G06c1 private roster copies only guest identities and refuses duplicate IDs and invalid roles", () => {
  const privateToken = "c".repeat(32);
  const withKeys = players.map((p) => ({
    ...p,
    token: privateToken,
    metadata: { token: privateToken },
  }));
  assert.deepEqual(standbyRoster(42, 1, withKeys), roster);
  assert(!JSON.stringify(roster).includes(privateToken));
  for (const entry of [
    { ...players[0], peer: players[1].peer },
    { ...players[0], seat: 2 },
    { ...players[0], membership: 0 },
    { ...players[0], peer: privateToken },
    { ...players[0], peer: "gtfm-river-ABCDEF" },
    { ...players[0], peer: "" },
    { ...players[0], seat: 0 },
    { ...players[0], seat: 6 },
  ])
    assert(!standbyRoster(42, 2, [entry, ...players.slice(1)]));
  for (const local of [
    binding(0),
    binding(-1),
    binding(6),
    { ...binding(1), mode: "Sandbox" as const },
    { ...binding(1), membership: 0 },
  ])
    assert(!standbyLinks(local, "player-1", () => undefined));
  const { mesh } = guest(5);
  try {
    assert(!mesh.approve(standbyRoster(41, 1, players)));
    assert(!mesh.approve(standbyRoster(42, 1, players.slice(0, -1))));
    assert(
      !mesh.approve(
        standbyRoster(42, 1, [...players.slice(0, -1), { ...players[4], peer: "unknown" }]),
      ),
    );
    for (const invalid of [
      null,
      [],
      [...roster, privateToken],
      ["standby", 1, 42, 1, [[5, 15, "player-5", privateToken]]],
    ])
      assert(!mesh.approve(invalid));
    assert(mesh.approve(roster));
    assert(!mesh.approve(roster));
  } finally {
    mesh.close();
  }
});

test("G06c1 a claimed seat cannot substitute for a host-approved peer or a current generation", () => {
  const source = guest(1),
    target = guest(2);
  try {
    assert(source.mesh.approve(roster));
    const outgoing = source.outgoing[0];
    const metadata = outgoing.metadata;
    assert(typeof metadata === "string");
    const header = JSON.parse(metadata);
    assert.deepEqual(header, ["standby-link", 1, 42, 1, 11, 2, 12]);
    const early = new Wire("player-1", metadata);
    assert(!target.mesh.accept(early));
    assert(early.closed);
    assert(target.mesh.approve(roster));
    for (const wire of [
      new Wire("watch", metadata),
      new Wire("player-3", metadata),
      new Wire("player-1", null),
      ...[1, 2, 3, 4, 5, 6].map((i) => new Wire("player-1", JSON.stringify(header.with(i, 77)))),
      new Wire("player-1", JSON.stringify([...header, "token"])),
      new Wire("player-3", JSON.stringify(["standby-link", 1, 42, 3, 13, 2, 12])),
    ]) {
      assert(!target.mesh.accept(wire));
      assert(wire.closed);
      assert(!target.mesh.binding(wire));
    }
    const first = new Wire("player-1", metadata);
    assert(target.mesh.accept(first));
    const duplicate = new Wire("player-1", metadata);
    assert(!target.mesh.accept(duplicate));
    assert(duplicate.closed);
    first.ready();
    assert(target.mesh.binding(first));
    assert(!target.mesh.binding(new Wire("player-1", metadata)));
    first.emit("error", new Error("transport failed"));
    assert(!target.mesh.binding(first));
    assert(first.closed);
  } finally {
    source.mesh.close();
    target.mesh.close();
  }
});

test("G06c1 CPU cover and handback retire old links without disturbing the other players", () => {
  const { mesh, outgoing } = guest(1);
  try {
    assert(mesh.approve(roster));
    for (const w of outgoing) w.ready();
    const [old, other] = outgoing;
    const without = players.filter((p) => p.seat !== 2);
    assert(mesh.approve(standbyRoster(42, 2, without)));
    assert(old.closed);
    assert(!mesh.binding(old));
    assert(mesh.binding(other));
    assert(!mesh.approve(standbyRoster(42, 3, players)));
    const replacement = { ...players[1], membership: 22, peer: "fresh" };
    assert(mesh.approve(standbyRoster(42, 4, [...without, replacement])));
    assert(!mesh.approve(standbyRoster(42, 3, without)));
    assert(
      !mesh.approve(standbyRoster(42, 5, [...without, { ...replacement, peer: "different" }])),
    );
    const latest = outgoing.at(-1);
    assert(latest);
    assert.equal(latest.peer, "fresh");
    latest.ready();
    assert.equal(mesh.binding(latest)?.controller, 22);
    old.emit("close");
    assert.equal(mesh.connected, 4);
  } finally {
    mesh.close();
  }
});

test("G06c1 an early rejection retries within bounds and closing stops every pending attempt", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { mesh, outgoing } = guest(1);
  assert(mesh.approve(standbyRoster(42, 1, players.slice(0, 2))));
  assert.equal(outgoing.length, 1);
  outgoing[0].close();
  t.mock.timers.tick(1000);
  assert.equal(outgoing.length, 2);
  for (let i = 0; i < 24; i++) t.mock.timers.tick(5000);
  assert(outgoing.length <= 4);
  assert(outgoing.every((w) => w.closed));
  const count = outgoing.length;
  mesh.close();
  t.mock.timers.tick(20000);
  assert.equal(outgoing.length, count);
  const late = new Wire("player-1", null);
  assert(!mesh.accept(late));
  assert(late.closed);
});

test("G06d3a standby uses a stable binding per open wire and detaches replaced listeners", () => {
  const source = guest(1);
  const seen: unknown[] = [],
    retired: unknown[] = [];
  const mesh = standbyLinks(binding(2), "player-2", () => undefined, {
    data(peer, raw) {
      seen.push(peer, raw);
    },
    lost(peer) {
      retired.push(peer);
    },
  });
  assert(mesh);
  try {
    assert(source.mesh.approve(roster));
    assert(mesh.approve(roster));
    const first = new Wire("player-1", source.outgoing[0].metadata);
    assert(mesh.accept(first));
    assert.deepEqual(mesh.peers(), []);
    first.emit("data", "early");
    assert(!mesh.send(1, "early"));
    first.ready();
    const [peer] = mesh.peers();
    assert(peer);
    assert.equal(peer, mesh.binding(first));
    assert(Object.isFrozen(peer));
    assert(!mesh.send(3, "wrong"));
    assert(mesh.send(1, "direct"));
    assert.deepEqual(first.sent, ["direct"]);
    first.emit("data", "vote");
    assert.equal(seen[0], peer);
    first.close();
    assert.equal(first.listenerCount("data"), 0);
    assert.equal(retired[0], peer);
    const replacement = new Wire("player-1", first.metadata);
    assert(mesh.accept(replacement));
    replacement.ready();
    assert.notEqual(mesh.binding(replacement), peer);
    first.emit("data", "old");
    mesh.close();
    replacement.emit("data", "late");
    assert.equal(replacement.listenerCount("data"), 0);
    assert.deepEqual(seen, [peer, "vote"]);
    assert.deepEqual(retired, [peer]);
    assert(!mesh.send(1, "late"));
  } finally {
    source.mesh.close();
    mesh.close();
  }
});
