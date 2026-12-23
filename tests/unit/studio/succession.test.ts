import assert from "node:assert/strict";
import { test } from "node:test";
import { directBallot } from "../../../src/games/edition/online/ballot.ts";
import type { ElectionRecord, ElectionVoter } from "../../../src/games/edition/online/election.ts";
import {
  type SuccessionDecision,
  succession,
} from "../../../src/games/edition/online/succession.ts";

const record: ElectionRecord = {
  epoch: 9,
  game: "AABCDE",
  shareItems: true,
  authority: 0,
  members: [1, 4, 5, 7, 10, 21],
  checkpoint: { version: 1, tick: 126, seed: 1008, sequence: 131, round: 1, digest: 233 },
};
const seats = [1, 2, 3, 4, 5];
const wires: ElectionVoter[] = record.members.map((membership, seat) =>
  Object.freeze({
    seat,
    mode: "Race",
    game: record.game,
    epoch: record.epoch,
    membership,
    controller: membership,
    shareItems: true,
  }),
);
const others = (seat: number) => wires.filter((w) => w.seat && w.seat !== seat);
const packet = (payload: unknown) => ["continuation", 10, payload];
type Frame = { from: number; to: number; raw: unknown };

test("G06d3a five clocks agree despite staggered fencing and a late final confirmation", () => {
  const frames: Frame[] = [],
    held: Frame[] = [];
  const peers = seats.map((seat) => {
    const last = 50_000 * seat;
    const events: unknown[] = [];
    const box = succession({
      send(to, raw) {
        frames.push({ from: seat, to, raw: structuredClone(raw) });
        return true;
      },
      install(decision) {
        events.push(decision);
        if (seat === 1) for (const tick of [127, 128]) assert(box.send(5, ["step", tick]));
        return true;
      },
      data(id, raw) {
        events.push([id, raw]);
      },
      stop() {
        assert.fail("unexpected stop");
      },
    });
    return { last, box, seat, events };
  });
  function deliver(frame: Frame, time: number) {
    const { box, last, seat } = peers[frame.to - 1];
    box.receive(wires[frame.from], frame.raw, last + time - seat * 400);
  }
  for (let time = 6000; time <= 9400; time += 100) {
    for (const { box, last, seat } of peers) {
      const elapsed = time - seat * 400;
      if (elapsed === 5900) assert(box.begin(record, wires[seat], others(seat), last));
      box.tick(last + elapsed);
    }
    while (frames.length) {
      const frame = frames.shift();
      assert(frame);
      assert(time - frame.from * 400 >= 7000);
      if (
        frame.from === 4 &&
        frame.to === 5 &&
        Array.isArray(frame.raw) &&
        frame.raw[0] === "ready"
      )
        held.push(frame);
      else deliver(frame, time);
    }
  }
  const decision = { authority: 1, epoch: 10, seats };
  for (const p of peers.slice(0, 4)) assert.deepEqual(p.events, [decision]);
  const tail = peers[4];
  assert.deepEqual(tail.events, []);
  assert.equal(held.length, 1);
  for (const f of held) deliver(f, 9500);
  const expected = [decision, [1, ["step", 127]], [1, ["step", 128]]];
  assert.deepEqual(tail.events, expected);
  for (const f of held) deliver(f, 9600);
  assert(!tail.box.send(2, ["relay"]));
  assert(tail.box.send(1, ["input"]));
  assert.deepEqual(frames, [{ from: 5, to: 1, raw: packet(["input"]) }]);
  deliver(frames[0], 20000);
  assert.deepEqual(peers[0].events, [decision, [5, ["input"]]]);
  tail.box.lost(wires[1]);
  assert(!tail.box.send(1, ["input"]));
  deliver({ from: 1, to: 5, raw: packet(["late"]) }, 20100);
  assert.deepEqual(tail.events, expected);
  for (const p of peers) p.box.close();
});

function follower(canInstall = true, canSend = true) {
  const events: unknown[] = [];
  const frames: unknown[] = [];
  const box = succession({
    send(_, raw) {
      frames.push(raw);
      return canSend;
    },
    install(d: SuccessionDecision) {
      events.push(d);
      return canInstall;
    },
    data(id, raw) {
      events.push([id, raw]);
    },
    stop() {
      events.push("stop");
    },
  });
  const votes = wires.map(({ seat }) => directBallot(record, wires[seat], others(seat), 0, 7000));
  const ready = votes.map((vote, id) => {
    if (!vote) return undefined;
    for (const [i, v] of votes.entries())
      if (i !== id && v) assert(vote.receive(wires[i], v.vote, 7000));
    return vote.ready(7000);
  });
  function start() {
    assert(box.begin(record, wires[5], others(5), 0));
    box.tick(7000);
  }
  function almost() {
    start();
    for (const w of others(5)) box.receive(w, votes[w.seat]?.vote, 7000);
    for (const w of others(5).slice(0, -1)) box.receive(w, ready[w.seat], 7000);
  }
  return { box, events, frames, start, almost, votes, ready };
}

test("G06d3a discard unauthenticated, stale and premature frames including votes before local fencing", () => {
  const { box, events, frames, votes, ready } = follower();
  const leader = wires[1];
  box.receive(leader, votes[1]?.vote, 5000);
  assert(box.begin(record, wires[5], others(5), 0));
  box.receive(leader, votes[1]?.vote, 6999);
  assert(!frames.length);
  box.tick(7000);
  box.receive({ ...leader }, votes[1]?.vote, 7000);
  box.receive(wires[2], votes[1]?.vote, 7000);
  box.receive(leader, votes[1]?.vote, 6999);
  box.receive(leader, packet(["before"]), 7000);
  for (const w of others(5).slice(1)) {
    box.receive(w, votes[w.seat]?.vote, 7000);
    box.receive(w, ready[w.seat], 7000);
  }
  assert(!frames.some((r) => Array.isArray(r) && r[0] === "ready"));
  box.receive(leader, votes[1]?.vote, 7001);
  box.receive(leader, packet(["before ready"]), 7001);
  box.receive(leader, ready[1], 7001);
  for (const raw of [
    null,
    [],
    ["continuation", 10],
    ["continuation", 9, "old"],
    ["continuation", 10, [], 1],
    ["continuation", 11, []],
  ])
    box.receive(leader, raw, 7001);
  for (const w of [wires[0], wires[2], { ...leader }]) box.receive(w, packet(["wrong"]), 7001);
  box.receive(leader, packet(["OK"]), 7001);
  assert.deepEqual(events, [{ authority: 1, epoch: 10, seats }, [1, ["OK"]]]);
  box.close();
  box.receive(leader, packet(["late"]), 7002);
  assert.equal(events.length, 2);
});

test("G06d3a leave, expiry, failed installs and queue exhaustion cannot deliver a prefix or retry", () => {
  for (const why of ["count", "size", "leave", "late", "timeout", "restore", "send", "cancel"]) {
    const { box, events, almost, ready } = follower(why !== "restore", why !== "send");
    almost();
    const raw = packet(["step", 127]);
    box.receive(wires[1], raw, 7100);
    if (why === "count") for (let i = 0; i < 2048; i++) box.receive(wires[1], raw, 7100);
    if (why === "size") box.receive(wires[1], packet(["x".repeat(1024 * 1024)]), 7100);
    if (why === "leave") box.lost(wires[3]);
    if (why === "timeout") box.tick(13000);
    if (why === "cancel") box.close();
    box.receive(wires[4], ready[4], why === "late" ? 13000 : 7200);
    box.tick(17000);
    assert(!box.begin(record, wires[5], others(5), 17000));
    assert(!box.send(1, ["input"]));
    assert.deepEqual(
      events,
      why === "cancel"
        ? []
        : why === "restore"
          ? [{ authority: 1, epoch: 10, seats }, "stop"]
          : ["stop"],
      why,
    );
    box.close();
  }
});

test("G06d3a a continuation too deeply nested to retain stops before install", () => {
  const { box, events, almost } = follower();
  almost();
  const nested = JSON.parse(
    "[".repeat(20000) + JSON.stringify("x".repeat(524288)) + "]".repeat(20000),
  );
  box.receive(wires[1], packet(nested), 7100);
  assert.deepEqual(events, ["stop"]);
});

test("G06d3a wrong term and repeated peer votes never release or amplify a split", () => {
  const { box, events, frames, start, votes, ready } = follower();
  const past = { ...record, epoch: 8 };
  const other = directBallot(
    past,
    { ...wires[1], epoch: 8 },
    others(1).map((w) => ({ ...w, epoch: 8 })),
    0,
    7000,
  );
  assert(other);
  start();
  for (let i = 0; i < 1000; i++) {
    box.receive(wires[1], other.vote, 7001);
    for (const w of others(5).slice(1)) {
      box.receive(w, votes[w.seat]?.vote, 7001);
      box.receive(w, ready[w.seat], 7001);
    }
  }
  assert.equal(frames.length, 7);
  assert.deepEqual(events, []);
  box.tick(13000);
  assert.deepEqual(events, ["stop"]);
});

test("G06d3 reserve one second for scheduling, teardown and the visible 13-second recap", () => {
  const { box, events, almost, ready } = follower();
  almost();
  box.tick(11999);
  assert.deepEqual(events, []);
  box.tick(12000);
  box.receive(wires[4], ready[4], 12001);
  assert.deepEqual(events, ["stop"]);
});
