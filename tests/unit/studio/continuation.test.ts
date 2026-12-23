import assert from "node:assert/strict";
import { test } from "node:test";
import { raceCheckpoint } from "../../../src/games/edition/online/checkpoint.ts";
import { raceContinuation } from "../../../src/games/edition/online/continuation.ts";
import type { EventFrame } from "../../../src/games/edition/online/events.ts";
import { leaseMs } from "../../../src/games/edition/online/lease.ts";

const members = [1, 7, 9, 4, 3, 11];
const start = (round = 0) => ["start", round, "#race=11.%5B36%2Cnull%2C%5B%5D%2Cfalse%2C0%5D"];
const step = (round = 0) => ["step", round, 6, ...members.map(() => [0, 0, 0])];
const finish = (round = 0) => ["finish", round, [1, 6, null, null, 6, 4]];
const ids = [1, 2, 3, 4, 5];
type Message = { from: number; to: number; raw: unknown[] };
type Link = NonNullable<ReturnType<typeof raceContinuation>>;

function group(state: "race" | "ready" | "pending" | "settled" = "race", authority = 1) {
  let now = 100;
  const queue: Message[] = [];
  const fail: number[] = [],
    covered: number[] = [],
    settled: number[] = [];
  const calls: Message[] = [];
  const peers = ids.map((seat) => {
    const journal = raceCheckpoint({
      game: "ABCDEF",
      epoch: 8,
      build: "test",
      shareItems: false,
      policy: "Locked",
      roomSeed: 7,
      seed: 36,
      members,
    });
    assert(journal);
    assert(journal.append(start()));
    if (state !== "ready") {
      assert(journal.append(["go", 0]));
      assert(journal.append(step()));
    }
    if (state === "pending" || state === "settled") {
      assert(journal.append(finish()));
      for (const id of state === "pending" ? [0, 2, 3, 4] : [0, ...ids])
        journal.acknowledge(id, members[id], journal.cursor);
    }
    const old = journal.cursor;
    assert(journal.transfer({ authority, epoch: 9, seats: ids }, old));
    let link: Link;
    const frame: EventFrame = {
      round: 0,
      phase: state === "pending" || state === "settled" ? "result" : state,
      tick: old.tick,
      seed: 36,
      bounds: { left: 0, right: 1280, ceiling: -100, riverbed: 900 },
    };
    const live = raceContinuation({
      seat,
      authority,
      journal,
      game: "ABCDEF",
      shareItems: false,
      now: () => now,
      eventFrame: () => ({ ...frame, round: journal.cursor.round, tick: journal.cursor.tick }),
      fail: () => fail.push(seat),
      onSettled: () => settled.push(seat),
      onController: (id, cpu) => {
        assert(cpu);
        covered.push(id);
      },
      sendTo: (to, raw) => {
        queue.push({ from: seat, to, raw: structuredClone(raw) });
      },
      receive: (from, raw) => {
        calls.push({ from, to: seat, raw });
        if (seat === authority && raw[0] === "buildCrossing") return link.send([...raw, from]);
        if (raw[0] === "sync") return link.send(["echo", 0, raw[2], 19, 20]);
        if (raw[0] === "next") assert(!link.send(start(journal.cursor.round + 1)));
        return true;
      },
    });
    assert(live);
    link = live;
    return { link, seat, journal, old, frame };
  });
  const get = (seat: number) => peers[seat - 1];
  const host = get(authority);
  const dispatch = (m: Message) => get(m.to).link.receive(m.from, m.raw);
  const flush = () => {
    let limit = 500;
    while (queue.length) {
      assert(limit-- > 0);
      const next = queue.shift();
      assert(next);
      dispatch(next);
    }
  };
  const tick = (time: number) => {
    now = time;
    for (const peer of peers) peer.link.tick(now);
  };
  return {
    host,
    peers,
    get,
    queue,
    calls,
    fail,
    settled,
    covered,
    flush,
    tick,
    dispatch,
    at: (time: number) => {
      now = time;
    },
  };
}

test("G06d3b bind keys, builds and private refusals to current racer, new epoch and sequence", () => {
  const g = group("race", 2),
    guest = g.get(4);
  g.tick(100);
  g.flush();
  assert(guest.link.send(["keys", 0, 1, 6, 6, 10]));
  const input = g.queue.shift();
  assert(input);
  assert.deepEqual(input.raw.slice(0, 8), ["event", 1, "ABCDEF", "Race", false, 9, 3, 4]);
  for (const bad of [
    input.raw.with(5, 8),
    input.raw.with(6, 1),
    input.raw.with(7, 3),
    input.raw[13],
    step(),
  ])
    g.host.link.receive(4, bad);
  for (const from of [0, 1, 2, 3, 5, 6]) g.host.link.receive(from, input.raw);
  assert.equal(g.calls.length, 0);
  g.dispatch(input);
  g.dispatch(input);
  assert.equal(g.calls.length, 1);
  assert(guest.link.send(["buildCrossing", 0, "ladder"]));
  g.flush();
  assert.equal(g.calls.filter((m) => m.raw[0] === "buildCrossing").length, 5);
  assert(g.calls.slice(2).every((m) => m.from === 2 && m.raw[3] === 4));
  assert(!guest.link.send(step()));
  assert(!guest.link.sendTo(1, ["rejectCrossing", 0, 1]));
  assert(!g.host.link.sendTo(1, ["rejectCrossing", 0, 4]));
  assert(g.host.link.sendTo(4, ["rejectCrossing", 0, 4]));
  g.flush();
  assert.equal(g.calls.at(-1)?.to, 4);
  assert(g.host.link.send(step()));
  const diff = g.queue[0];
  g.get(diff.to).link.receive(0, diff.raw);
  g.get(diff.to).link.receive(4, diff.raw);
  g.flush();
  assert(g.peers.every((p) => p.journal.cursor.tick === 12));
  assert.deepEqual(g.fail, []);
});

test("G06d3b a provisional transfer needs all fresh receipts then a separate quorum", () => {
  const g = group("pending");
  assert.equal(g.queue.length, 0);
  g.tick(100);
  const initial = g.queue.splice(0);
  for (const id of ids) g.host.link.receive(id, ["finishAck", g.host.old]);
  const acks = initial.filter((m) => m.raw[0] === "finishAck");
  assert.equal(acks.length, 4);
  for (const m of acks) g.dispatch(m);
  const probes = g.queue.splice(0);
  assert.equal(probes.length, 4);
  for (const m of initial) if (m.raw[0] === "presence") g.dispatch(m);
  g.flush();
  assert(g.host.journal.provisional);
  for (const m of probes) g.dispatch(m);
  const replies = g.queue.splice(0);
  for (const m of replies.slice(0, 2)) g.dispatch(m);
  assert(g.host.journal.provisional);
  for (const m of replies.slice(2)) g.dispatch(m);
  g.flush();
  assert.deepEqual(g.settled.sort(), ids);
  assert(g.peers.every((p) => p.journal.settled && p.journal.matches(g.host.journal.cursor)));
  assert.deepEqual(g.fail, []);
});

test("G06d3b settled players advance six rounds and rematch under the new host", () => {
  const g = group("settled");
  g.tick(100);
  g.flush();
  assert.deepEqual(g.settled, []);
  for (let round = 1; round <= 6; round++) {
    for (const packet of [
      ["next", round - 1, 36],
      start(round),
      ["go", round],
      step(round),
      finish(round),
    ]) {
      assert(g.host.link.send(packet));
      g.flush();
    }
    assert(g.peers.every((p) => p.journal.settled && p.journal.cursor.round === round));
  }
  assert.equal(g.settled.length, 30);
  assert.deepEqual(g.fail, []);
});

test("G06d3b Ready sync is bound, a missing racer gets one substitute, a second split stops", () => {
  const g = group("ready");
  g.tick(100);
  g.flush();
  assert(g.host.link.send(["sync", 0, 15]));
  g.flush();
  assert.equal(g.calls.filter((m) => m.raw[0] === "echo").length, 4);
  g.host.link.lost(5);
  g.host.link.lost(5);
  g.flush();
  assert.deepEqual(g.covered, [5]);
  assert(g.peers.slice(0, 4).every((p) => p.journal.controllers[5] === 0));
  g.tick(600);
  g.flush();
  assert(g.host.link.send(["go", 0]));
  g.flush();
  g.host.link.lost(4);
  assert.deepEqual(g.fail, [1]);
  assert(!g.host.link.send(step()));
  g.get(2).link.lost(1);
  assert(!g.get(2).link.tick(600));
  assert.deepEqual(g.fail, [1, 2]);
});

test("G06d3b expire before accepting delayed data and never revive a stopped stream", () => {
  const g = group("pending");
  g.tick(100);
  const queued = g.queue.splice(0);
  g.at(100 + leaseMs);
  for (const m of queued) g.dispatch(m);
  assert(!g.host.link.tick(100 + leaseMs));
  assert.deepEqual(g.fail.sort(), ids);
  assert.deepEqual(g.settled, []);
  assert.equal(g.queue.length, 0);
  const s = group();
  for (const p of s.peers) p.link.stop();
  s.tick(500);
  assert(!s.host.link.send(step()));
  assert.deepEqual(s.queue, []);
  assert.deepEqual(s.fail, []);
});

test("G06d3b presence cannot mask a silent controller, stale membership or withheld receipt", () => {
  const g = group();
  assert(!g.host.link.receive(3, ["present", 8, 1, 4]));
  assert(!g.host.link.receive(3, ["present", 9, 1, 99]));
  for (let time = 100; time <= 8100; time += 500) {
    g.tick(time);
    for (const seat of [2, 3, 4]) assert(g.get(seat).link.send(["keys", 0, 0, 6, 6, time]));
    g.flush();
  }
  assert.deepEqual(g.covered, [5]);
  assert.deepEqual(g.fail, [5]);
  assert(g.host.link.send(step()));
  g.flush();
  assert(g.peers.slice(0, 4).every((p) => p.journal.cursor.tick === 12));

  const p = group("pending");
  p.tick(100);
  const missing = p.queue.find((m) => m.raw[0] === "finishAck" && m.from === 5);
  assert(missing);
  p.queue.splice(p.queue.indexOf(missing), 1);
  p.flush();
  for (let time = 600; time <= 5100; time += 500) {
    p.tick(time);
    p.flush();
  }
  assert.deepEqual(p.covered, [5]);
  assert.deepEqual(p.settled.sort(), [1, 2, 3, 4]);
  assert(!p.dispatch(missing));
  assert.deepEqual(p.fail, []);
});

test("G06d3b cover at a settled result cannot confirm that result again", () => {
  const g = group("settled");
  g.host.link.lost(3);
  g.flush();
  assert.deepEqual(g.settled, []);
  assert(g.get(4).journal.settled);
  assert.deepEqual(g.covered, [3]);
});

test("G06d3b corrupted host diff stops the guest and no late receipt revives it", () => {
  const g = group();
  assert(g.host.link.send(step()));
  const msg = g.queue[0];
  const raw = msg.raw.with(1, g.host.old);
  assert(!g.get(msg.to).link.receive(1, raw));
  assert(!g.dispatch(msg));
  assert.deepEqual(g.fail, [msg.to]);
  assert(!g.get(msg.to).link.send(["keys", 0, 0, 6, 6, 0]));
});
