import assert from "node:assert/strict";
import { test } from "node:test";
import { directBallot, voteAfterMs } from "../../../src/games/edition/online/ballot.ts";
import { type RaceOrigin, raceCheckpoint } from "../../../src/games/edition/online/checkpoint.ts";

const origin: RaceOrigin = {
  game: "ABCDEF",
  epoch: 4,
  build: "a".repeat(40),
  shareItems: false,
  policy: "Draw",
  seed: 36,
  roomSeed: 87,
  members: [1, 1, 2, 3, 4, 5],
};
const start = ["start", 0, "#race=11.%5B36%2Cnull%2C%5B%5D%2Cfalse%2C0%5D"];
const go = ["go", 0];
const step = (n: number, mask = 0) => [
  "step",
  0,
  n,
  ...Array.from({ length: 6 }, (_, i) => [i === 1 ? mask : 0, 0, 0]),
];
const finish = ["finish", 0, [1, 6, null, null, 6, 4]];
const opening = [start, ["buildCrossing", 0, "equip boots", 1], go];
const commands = [...opening, step(2), step(3), step(1, 1), finish];

function run(packets = commands, session = origin) {
  const log = raceCheckpoint(session);
  assert(log);
  for (const packet of packets) assert(log.append(packet), JSON.stringify(packet));
  return log;
}

test("G04a live and compact replay reach one cursor without changing any seat's inputs", () => {
  const host = run([]);
  const guest = run([]);
  const late = run([]);
  const source: unknown[][] = structuredClone(commands);
  for (const packet of source) {
    const diff = host.append(packet);
    assert(diff);
    assert(
      guest.apply(diff, (received) => {
        assert.deepEqual(received, packet);
        return true;
      }),
    );
    assert(guest.matches(host.cursor));
    packet.fill(null);
  }
  const history = host.replay();
  assert(history);
  const applied: unknown[][] = [];
  for (const diff of history)
    assert(
      late.apply(diff, (packet) => {
        applied.push(packet);
        return true;
      }),
    );
  assert.deepEqual(late.replay(), history);
  assert.deepEqual(applied, [...opening, step(5), step(1, 1), finish]);
  assert.deepEqual(late.cursor, guest.cursor);
  assert.equal(host.cursor.tick, 6);
  assert.equal(host.cursor.sequence, 10);
  assert.equal(host.settled, false);
  assert(!late.matches(history.at(-2)?.[1]));
  // A previous read must not change the retained commands, even nested masks.
  history[3][2].fill(null);
  assert.deepEqual(host.replay()?.[3][2], step(5));
});

test("G04a a gap, duplicate, corruption or refused simulation cannot be followed by later commands", () => {
  const history = run().replay();
  assert(history);
  const broken = [
    history[2],
    ["diff", { ...history[1][1], version: 2 }, history[1][2]],
    ["diff", { ...history[1][1], sequence: 1 }, history[1][2]],
    ["diff", { ...history[1][1], tick: 1 }, history[1][2]],
    ["diff", { ...history[1][1], digest: -1 }, history[1][2]],
    ["diff", history[1][1], ["buildCrossing", 0, "equip fan", 1]],
    ["diff", history[1][1], history[1][2], "extra"],
    history[0],
    null,
  ];
  for (const diff of broken) {
    const guest = run([start]);
    const before = guest.cursor;
    assert(!guest.apply(diff, () => assert.fail("corrupt packet reached game")));
    assert(!guest.apply(history[1], () => assert.fail("stalled replay advanced")));
    assert.deepEqual(guest.cursor, before);
    assert(!guest.matches(before));
  }
  const guest = run([]);
  assert(!guest.apply(history[0], () => false));
  assert(!guest.apply(history[0], () => true));
});

test("G04a a different build, authority, seed, rule or membership cannot replay the stream", () => {
  const host = run([start]);
  for (const edit of [
    { build: "b".repeat(40) },
    { game: "FEDCBA" },
    { epoch: 2 },
    { seed: 37 },
    { roomSeed: 86 },
    { policy: "Locked" as const },
    { shareItems: true },
    { members: [1, 1, 3, 2, 4, 5] },
    { members: [1, 1, 2, 3, 0, 5] },
  ]) {
    const guest = run([], { ...origin, ...edit });
    assert(!guest.apply(host.replay()?.[0], () => assert.fail()));
  }
  for (const edit of [
    { members: [1, 2] },
    { members: [0, 1, 2, 3, 4, 5] },
    { members: [1, 1, 2, 3, 4, -1] },
    { game: "1234" },
    { epoch: 0 },
    { seed: -1 },
    { roomSeed: 65536 },
  ])
    assert.equal(raceCheckpoint({ ...origin, ...edit }), undefined);
});

test("G04a only public Race commands at the current phase and tick can enter history", () => {
  for (const packet of [
    start,
    go,
    ["sync", 0, 2],
    ["echo", 0, 1, 2, 3],
    ["presence", 0, 4, false],
    ["keys", 0, 1, 2, 3, 4],
    ["buildCrossing", 0, "draft", 1, [0, 0]],
    ["buildCrossing", 0, "x".repeat(65), 1],
    ["buildCrossing", 1, "raft", 2],
    step(0),
    step(17),
    step(1, 512),
    step(1).slice(0, -1),
    step(2).with(8, [0, 1, -1]),
    ["finish", 0, [null]],
    ["finish", 0, [null, null, null, null, null, 2]],
    ["next", 0, 1],
    ["settled", 0],
  ])
    assert(!run([...opening, step(1)]).append(packet), JSON.stringify(packet));
  assert(!run([]).append(go));
  assert(!run().append(["next", 0, 2]));
});

test("G04a all six bound seats must acknowledge the same finish exactly once", () => {
  const host = run();
  const provisional = host.cursor;
  for (const seat of [0, 2, 1, 3, 4]) {
    assert(!host.acknowledge(seat, origin.members[seat], provisional));
    assert(!host.acknowledge(seat, origin.members[seat], provisional));
  }
  assert(!host.acknowledge(5, 5, { ...provisional, digest: 0 }));
  assert(!host.acknowledge(6, 6, provisional));
  assert(host.rebind(5, 7));
  assert(!host.rebind(5, 5));
  assert(!host.acknowledge(5, 5, provisional));
  assert(!host.settled);
  assert(host.acknowledge(5, 7, provisional));
  assert(host.settled);
  assert(!host.acknowledge(5, 7, provisional));
  const late = run([]);
  const saved = host.replay();
  assert(saved);
  for (const diff of saved) assert(late.apply(diff, () => true));
  assert(late.settled);
  assert(late.matches(host.cursor));
  assert(host.append(["next", 0, 55]));
  assert(!host.settled);
  assert.equal(host.cursor.round, 1);
  assert.equal(host.cursor.seed, 55);
  assert.equal(host.cursor.tick, 0);
  assert(!host.acknowledge(5, 7, provisional));
});

test("G04a CPU seats and spectators never vote, locked seed cannot change", () => {
  const session = { ...origin, policy: "Locked" as const, members: [1, 0, 0, 0, 0, 5] };
  const host = run(commands, session);
  assert(!host.rebind(1, 7));
  assert(!host.acknowledge(-1, 1, host.cursor));
  assert(!host.acknowledge(1, 0, host.cursor));
  assert(!host.acknowledge(5, 5, host.cursor));
  assert(host.acknowledge(0, 1, host.cursor));
  assert(!host.append(["next", 0, 99]));
});

test("G04a retention fails closed at capacity without silencing valid live play", () => {
  const host = run(opening);
  for (let i = opening.length; i < 16000; i++) assert(host.append(step(16)));
  assert.equal(host.replay()?.length, 16000);
  assert(host.append(step(16)));
  assert.equal(host.replay(), undefined);
  assert(host.append(step(1)));
  assert.equal(host.replay(), undefined);
  const verbose = run(opening);
  for (let i = 0; i < 14000; i++)
    assert(verbose.append(["buildCrossing", 0, `x${"\u0001".repeat(63)}`, 0]));
  assert.equal(verbose.replay(), undefined);
});

test("G04a rematch and prior acknowledgements cannot change a later verdict on the same course", () => {
  const host = run([]);
  const previous: (typeof host.cursor)[] = [];
  for (let round = 0; round <= 6; round++) {
    for (const packet of commands) assert(host.append(packet.with(1, round)));
    assert.equal(host.cursor.round, round);
    assert(host.provisional);
    for (const old of previous) assert(!host.acknowledge(0, 1, old));
    for (let seat = 1; seat < 6; seat++)
      assert(!host.acknowledge(seat, origin.members[seat], host.cursor));
    assert(!host.settled);
    previous.push(host.cursor);
    assert(host.acknowledge(0, 1, host.cursor));
    if (round < 6) assert(host.append(["next", round, origin.seed]));
  }
  const watcher = run([]);
  const history = host.replay();
  assert(history);
  for (const diff of history) assert(watcher.apply(JSON.parse(JSON.stringify(diff)), () => true));
  assert(watcher.settled);
  assert(watcher.matches(host.cursor));
});

test("G04a a replacement invalidates its predecessor's provisional vote", () => {
  const log = run(commands, { ...origin, members: [1, 0, 2, 0, 0, 0] });
  assert(!log.acknowledge(2, 2, log.cursor));
  assert(log.rebind(2, 7));
  assert(!log.acknowledge(0, 1, log.cursor));
  assert(log.acknowledge(2, 7, log.cursor));
  const host = run([]);
  assert(!host.append(["start", 0, "#race=11.%5B37%2Cnull%2C%5B%5D%2Cfalse%2C0%5D"]));
});

test("G05b replicated controller changes keep the clock and let remaining human seats settle the same finish", () => {
  const host = run([...opening, step(3)]);
  assert(!host.append(["controller", 0, 0, 0]));
  assert(!host.append(["controller", 0, 6, 0]));
  assert(!host.append(["controller", 0, 1, 2]));
  assert(host.append(["controller", 0, 1, 0]));
  assert(!host.append(["controller", 0, 1, 0]));
  assert(!host.append(["controller", 0, 1, 1]));
  assert.equal(host.cursor.tick, 3);
  assert(host.append(step(3)));
  assert(host.append(finish));
  assert(!host.acknowledge(0, 1, host.cursor));
  const old = host.cursor;
  assert(host.append(["controller", 0, 4, 0]));
  assert(!host.acknowledge(4, 4, old));
  for (const seat of [2, 3, 5]) assert(!host.acknowledge(seat, seat, host.cursor));
  assert(!host.settled);
  assert(host.acknowledge(0, 1, host.cursor));
  assert(host.append(["controller", 0, 1, 6]));
  assert(host.settled);
  const spectator = run([]);
  const history = host.replay();
  assert(history);
  for (const diff of history) assert(spectator.apply(diff, () => true));
  assert(spectator.settled);
  assert(spectator.matches(host.cursor));
});

const decision = { authority: 1, epoch: origin.epoch + 1, seats: [1, 2, 3, 4, 5] };

test("G06d2 the electorate retains covered humans and latest generations, never original CPUs", () => {
  const members = [1, 1, 2, 3, 4, 0];
  const journal = run(opening, { ...origin, members });
  const original = journal.members;
  assert(Object.isFrozen(original) && Object.isFrozen(journal.controllers));
  assert.deepEqual(original, members);
  members.fill(0);
  assert(journal.append(["controller", 0, 2, 0]));
  assert.deepEqual(journal.members, original);
  assert.deepEqual(journal.controllers, [1, 1, 0, 3, 4, 0]);
  assert(journal.append(["controller", 0, 2, 8]));
  assert(journal.append(["controller", 0, 4, 0]));
  assert.deepEqual(journal.members, [1, 1, 8, 3, 4, 0]);
  assert.deepEqual(original, [1, 1, 2, 3, 4, 0]);
  assert.equal(journal.epoch, origin.epoch);
  const cursor = journal.cursor;
  for (const seats of [
    [1, 2],
    [1, 2, 4],
    [1, 2, 5],
  ])
    assert(!journal.transfer({ ...decision, seats }, cursor));
  assert(journal.transfer({ ...decision, seats: [1, 2, 3] }, cursor));
  assert.deepEqual(journal.controllers, [0, 1, 8, 3, 0, 0]);
  assert.deepEqual(journal.members, [1, 1, 8, 3, 4, 0]);
});

test("G06d2 each successor keeps seat identities, time and the same committed prefix", () => {
  const before = [...opening, step(3)];
  const different = new Set<number>();
  for (const authority of decision.seats) {
    const host = run(before),
      peer = run(before);
    const old = host.cursor;
    const seats = [1, 2, 3, 4, 5].filter((id) => id !== (authority % 5) + 1);
    for (const j of [host, peer]) {
      assert(j.transfer({ ...decision, authority, seats }, { ...old }));
      assert.equal(j.epoch, decision.epoch);
      assert.deepEqual(j.members, origin.members);
      assert.deepEqual(
        j.controllers,
        origin.members.map((v, id) => (seats.includes(id) ? v : 0)),
      );
      assert.deepEqual(j.cursor, { ...old, sequence: old.sequence + 1, digest: j.cursor.digest });
      assert(!j.matches(old));
      assert(!j.available);
      assert.equal(j.replay(), undefined);
      assert(!j.transfer({ ...decision, epoch: decision.epoch + 1 }, j.cursor));
      assert(!j.append(["controller", 0, authority, 0]));
      assert(!j.rebind(authority, 99));
      assert(!j.append(["controller", 0, 0, 9]));
    }
    different.add(host.cursor.digest);
    for (const packet of [step(3), finish]) {
      const diff = host.append(packet);
      assert(diff);
      assert(
        peer.apply(diff, (body) => {
          assert.deepEqual(body, packet);
          return true;
        }),
      );
    }
    assert(peer.matches(host.cursor));
    assert.equal(peer.cursor.tick, 6);
    assert(peer.provisional);
    assert.equal(host.replay(), undefined);
  }
  assert.equal(different.size, 5);
});

test("G06d2 a direct ballot on a pending finish requires new votes, then settles exactly once", () => {
  const host = run(),
    peer = run();
  const checkpoint = host.cursor;
  for (const id of [0, 1, 2, 3, 4]) assert(!host.acknowledge(id, origin.members[id], checkpoint));
  const record = { ...origin, checkpoint, authority: 0, members: host.members };
  const voters = [1, 2, 3, 4].map((seat) => ({
    seat,
    epoch: host.epoch,
    mode: "Race" as const,
    game: origin.game,
    shareItems: origin.shareItems,
    membership: host.members[seat],
    controller: host.controllers[seat],
  }));
  const boxes = voters.map((v) => {
    const box = directBallot(
      record,
      v,
      voters.filter((other) => v !== other),
      0,
      voteAfterMs,
    );
    assert(box);
    return box;
  });
  for (const box of boxes)
    for (const [i, other] of boxes.entries())
      if (other !== box) assert(box.receive(voters[i], other.vote, voteAfterMs));
  const ready = boxes.map((box) => box.ready(voteAfterMs));
  for (const [i, j] of [host, peer].entries()) {
    for (const [k, receipt] of ready.entries())
      if (i !== k) assert(boxes[i].receive(voters[k], receipt, voteAfterMs));
    const installed = boxes[i].install(checkpoint, voteAfterMs);
    assert(installed);
    assert(j.transfer(installed, checkpoint));
    assert(j.provisional);
    assert.equal(j.cursor.tick, checkpoint.tick);
    assert.deepEqual(j.controllers, [0, 1, 2, 3, 4, 0]);
  }
  for (const id of decision.seats) assert(!host.acknowledge(id, id, checkpoint));
  for (const id of [0, 5, 2, 3, 4]) assert(!host.acknowledge(id, origin.members[id], host.cursor));
  const settled = host.acknowledge(1, 1, host.cursor);
  assert(settled);
  assert(peer.apply(settled, () => true));
  assert(peer.settled && host.settled);
  assert(!host.acknowledge(1, 1, host.cursor));
});

test("G06d2 a settled verdict stays final through handoff and rematch", () => {
  const host = run();
  for (const [id, m] of origin.members.entries()) host.acknowledge(id, m, host.cursor);
  const final = host.cursor;
  assert(host.settled && host.transfer(decision, final));
  assert(host.settled && !host.provisional);
  assert(!host.acknowledge(1, 1, final));
  for (let round = 1; round <= 6; round++) {
    const next = ["next", round - 1, origin.seed];
    assert(host.append(next));
    assert(!host.append(next));
    for (const packet of commands) assert(host.append(packet.with(1, round)));
    for (const id of decision.seats) host.acknowledge(id, id, host.cursor);
    assert(host.settled);
  }
  assert.equal(host.cursor.round, 6);
  assert.equal(host.epoch, decision.epoch);
  assert.equal(host.controllers[0], 0);
});

test("G06d2 stale, forged, repeated and stalled handovers cannot move the journal", () => {
  const host = run();
  const old = host.cursor,
    replay = host.replay();
  for (const edit of [
    { authority: 0 },
    { authority: 6 },
    { authority: 1.5 },
    { authority: 5, seats: [1, 2, 3, 4] },
    { epoch: origin.epoch },
    { epoch: origin.epoch + 2 },
    { seats: [1, 2, 3] },
    { seats: [1, 2, 3, 3] },
    { seats: [0, 1, 2, 3, 4] },
    { seats: [1, 2, 3, 6] },
    { seats: [1, 2, 3, 4.5] },
    { seats: [1, 2, 3, NaN] },
  ])
    assert(!host.transfer({ ...decision, ...edit }, old));
  for (const cursor of [
    { ...old, tick: 0 },
    { ...old, digest: old.digest + 1 },
    { ...old, round: 1 },
  ])
    assert(!host.transfer(decision, cursor));
  assert(host.matches(old));
  assert.equal(host.epoch, origin.epoch);
  assert.deepEqual(host.replay(), replay);
  assert.deepEqual(host.controllers, origin.members);
  const overflow = run(commands, { ...origin, epoch: 0xffff_ffff });
  assert(!overflow.transfer({ ...decision, epoch: 0x1_0000_0000 }, overflow.cursor));
  assert(!host.apply(null, () => true));
  assert(!host.transfer(decision, old));
  const peer = run(opening);
  const obsolete = run(opening).append(step(2));
  assert(peer.transfer(decision, peer.cursor));
  assert(!peer.apply(obsolete, () => assert.fail("old authority advanced the game")));
});
