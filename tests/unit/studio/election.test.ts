import assert from "node:assert/strict";
import { test } from "node:test";
import { raceCheckpoint } from "../../../src/games/edition/online/checkpoint.ts";
import {
  type ElectionRecord,
  type ElectionVoter,
  raceElection,
} from "../../../src/games/edition/online/election.ts";

const origin = {
  game: "ABCDEF",
  epoch: 41,
  members: [1, 1, 2, 3, 4, 5],
  shareItems: false,
  seed: 36,
  roomSeed: 6,
  policy: "Draw" as const,
  build: "race-build",
};
const journal = raceCheckpoint(origin);
assert(journal);
assert(journal.append(["start", 0, "#race=11.%5B36%2Cnull%2C%5B%5D%2Cfalse%2C0%5D"]));
assert(journal.append(["go", 0]));
const confirmed: ElectionRecord = {
  game: origin.game,
  epoch: origin.epoch,
  members: origin.members,
  shareItems: origin.shareItems,
  authority: 0,
  checkpoint: journal.cursor,
};
const seats = [0, 1, 2, 3, 4, 5];
const lost = 100;
const end = lost + 13000;

function wire(seat: number, state = confirmed): ElectionVoter {
  const { game, epoch, members, shareItems } = state;
  return {
    game,
    epoch,
    seat,
    mode: "Race",
    membership: members[seat],
    controller: members[seat],
    shareItems,
  };
}
function open(seat: number, state = confirmed) {
  const box = raceElection(state, wire(seat, state), lost);
  assert(box);
  return box;
}
function ballot(seat: number, candidate = 1, state = confirmed) {
  const vote = open(seat, state).cast(candidate, lost + 2000);
  assert(vote);
  return vote;
}

test("G06a all 64 survivor masks and mirrored deliveries require four of the six agreed humans", () => {
  for (let mask = 0; mask < 64; mask++) {
    const survivors = seats.filter((i) => i !== 0 && mask & (1 << i));
    if (!survivors.length) {
      assert.equal(raceElection(confirmed, wire(0), lost), undefined);
      continue;
    }
    const candidate = survivors[0];
    for (const order of [survivors, survivors.toReversed()]) {
      const voters = survivors.map((i) => open(i));
      const votes = voters.map((v) => v.cast(candidate, lost + 2000));
      for (const seat of order) {
        for (const [i, box] of voters.entries()) {
          if (survivors[i] !== seat)
            assert(box.receive(wire(seat), votes[survivors.indexOf(seat)], lost + 2001));
        }
      }
      for (const box of voters) {
        const majority = survivors.length >= 4;
        assert.equal(box.status(end - 1).kind, majority ? "quorum" : "pending");
        assert.equal(box.install(wire(candidate), confirmed.checkpoint, end - 1), majority);
        assert(!box.install(wire(candidate), confirmed.checkpoint, end - 1));
        assert.deepEqual(
          box.status(end),
          majority
            ? {
                kind: "installed",
                authority: candidate,
                epoch: 42,
                checkpoint: confirmed.checkpoint,
              }
            : { kind: "stopped", checkpoint: confirmed.checkpoint },
        );
      }
    }
  }
});

test("G06a agreed generations stay eligible through cover but CPUs, stale wires and inherited tokens cannot vote", () => {
  const box = open(2);
  const vote = ballot(1);
  for (const fake of [
    { ...wire(1), controller: 0 },
    { ...wire(1), membership: 9, controller: 9 },
    { ...wire(1), epoch: 42 },
    { ...wire(1), game: "ZYXWVU" },
    { ...wire(1), shareItems: true },
    { ...wire(1), mode: "Sandbox" as const },
    wire(0),
    wire(7),
  ]) {
    assert(!raceElection(confirmed, fake, lost));
    assert(!box.receive(fake, vote, lost + 2000));
  }
  assert(!box.receive(wire(3), vote, lost + 2000));
  assert(!box.receive(wire(2), ballot(2), lost + 2000));
  assert(!box.cast(0, lost + 2000));
  assert(box.cast(1, lost + 2000));
  assert(!box.cast(3, lost + 2000));
  assert(box.receive(wire(1), vote, lost + 2000));
  assert(!box.receive(wire(1), vote, lost + 2000));
  assert(!box.receive(wire(1), ballot(1, 3), lost + 2000));
  assert(box.receive(wire(3), ballot(3), lost + 2000));
  assert(!box.receive({ ...wire(4), controller: 0 }, ballot(4), lost + 2000));
  assert.equal(box.status(end - 1).kind, "pending");
  assert.equal(box.status(end).kind, "stopped");
});

test("G06a the same match, next epoch, committed cursor and entire agreed roster are mandatory", () => {
  const state = structuredClone(confirmed);
  const box = open(4, state);
  const vote = ballot(1);
  assert(Object.isFrozen(vote));
  const invalid: unknown[] = [
    null,
    [],
    {},
    [...vote, "token"],
    vote.slice(1),
    Array(vote.length).fill(null),
    ballot(1, 1, { ...confirmed, members: [1, 1, 2, 3, 4, 0] }),
    ballot(1, 1, { ...confirmed, epoch: 40 }),
    ballot(1, 1, { ...confirmed, epoch: 42 }),
    ballot(1, 1, { ...confirmed, authority: 3 }),
    ballot(1, 1, { ...confirmed, game: "ZZZZZZ" }),
    ballot(1, 1, { ...confirmed, shareItems: true }),
  ];
  for (const key of ["round", "digest", "tick", "seed", "sequence"] as const) {
    const cursor = { ...confirmed.checkpoint, [key]: confirmed.checkpoint[key] + 1 };
    invalid.push(ballot(1, 1, { ...confirmed, checkpoint: cursor }));
  }
  for (const raw of invalid) assert(!box.receive(wire(1), raw, lost + 2000));
  Object.assign(state.checkpoint, { digest: 0 });
  Object.assign(state.members, { 1: 9 });
  assert(box.receive(wire(1), structuredClone(vote), lost + 2000));
  assert.deepEqual(box.status(end), { kind: "stopped", checkpoint: confirmed.checkpoint });
});

test("G06a a candidate must vote for itself and rival minorities cannot combine votes", () => {
  const box = open(2);
  assert(box.cast(1, lost + 2000));
  for (const seat of [3, 4, 5]) assert(box.receive(wire(seat), ballot(seat), lost + 2000));
  assert.equal(box.status(end - 2).kind, "pending");
  assert(!box.install(wire(1), confirmed.checkpoint, end - 2));
  assert(box.receive(wire(1), ballot(1, 3), end - 1));
  assert.equal(box.status(end).kind, "stopped");
  const split = open(3);
  assert(split.cast(3, lost + 2000));
  for (const seat of [1, 2, 4, 5])
    assert(split.receive(wire(seat), ballot(seat, seat < 3 ? 1 : 3), lost + 2000));
  assert(!split.install(wire(3), confirmed.checkpoint, end - 1));
  assert.equal(split.status(end).kind, "stopped");
});

test("G06a a rotating authority and original CPU seats use only the agreed human denominator", () => {
  const state = { ...confirmed, authority: 3, members: [6, 0, 0, 8, 0, 9] };
  const box = open(0, state);
  assert(!raceElection(state, wire(2, state), lost));
  assert(!box.cast(2, lost));
  assert(box.cast(0, lost));
  assert(!box.receive(wire(2, state), ballot(5, 0, state), lost + 2000));
  assert(box.receive(wire(5, state), ballot(5, 0, state), lost + 2000));
  assert.equal(box.status(end - 1).kind, "quorum");
  assert(!box.install(wire(3, state), state.checkpoint, end - 1));
  assert(!box.install({ ...wire(0, state), controller: 0 }, state.checkpoint, end - 1));
  assert(box.install(wire(0, state), state.checkpoint, end - 1));
  assert(!box.cast(5, end - 1));
  assert.deepEqual(box.stop(), {
    kind: "installed",
    authority: 0,
    epoch: 42,
    checkpoint: state.checkpoint,
  });
});

test("G06a the 13 seconds include detection, replay and installation with no restart or clock rollback", () => {
  const ready = () => {
    const box = open(1);
    assert(box.cast(1, lost + 2000));
    for (const seat of [2, 3, 4]) assert(box.receive(wire(seat), ballot(seat), end - 1));
    return box;
  };
  const box = ready();
  assert(!box.install(wire(1), confirmed.checkpoint, end - 2));
  assert(!box.install(wire(1), confirmed.checkpoint, end));
  assert(!box.install(wire(1), confirmed.checkpoint, end - 1));
  assert.equal(box.status(end + 1).kind, "stopped");
  const late = open(4);
  assert(!late.cast(4, end));
  assert(!late.receive(wire(1), ballot(1), end - 1));
  assert.equal(late.status(end).kind, "stopped");
  const broken = ready();
  assert(!broken.install(wire(1), { ...confirmed.checkpoint, digest: 0 }, end - 1));
  assert.equal(broken.status(end - 1).kind, "stopped");
  const failed = ready();
  assert.equal(failed.stop().kind, "stopped");
  assert(!failed.install(wire(1), confirmed.checkpoint, end - 1));
});

test("G06a malformed membership, checkpoints, clocks and overflowing epochs cannot elect", () => {
  for (const state of [
    { ...confirmed, epoch: 0xffffffff },
    { ...confirmed, epoch: 0 },
    { ...confirmed, members: [0, 1, 2, 3, 4, 5] },
    { ...confirmed, members: [1, 1] },
    { ...confirmed, members: [1, 1, 2, 3, -1, 5] },
    { ...confirmed, members: new Array(6) },
    { ...confirmed, checkpoint: { ...confirmed.checkpoint, seed: -1 } },
    { ...confirmed, checkpoint: { ...confirmed.checkpoint, tick: 1.5 } },
    { ...confirmed, checkpoint: { ...confirmed.checkpoint, sequence: NaN } },
  ])
    assert(!raceElection(state, wire(1, state), lost));
  for (const now of [-1, Infinity, NaN]) assert(!raceElection(confirmed, wire(1), now));
});

test("G06a all 64 agreed human masks count covered seats and exclude original CPUs", () => {
  for (let mask = 0; mask < 64; mask++) {
    const members = seats.map((seat) => (mask & (1 << seat) ? seat + 1 : 0));
    const humans = seats.filter((seat) => members[seat]);
    const [authority = 0, ...survivors] = humans;
    const state = { ...confirmed, authority, members };
    const majority = Math.floor(humans.length / 2) + 1;
    for (const seat of seats) {
      const voter = wire(seat, state);
      if (!members[seat] || seat === authority) {
        assert(!raceElection(state, voter, lost));
        continue;
      }
      const candidate = survivors[0];
      for (const order of [survivors, survivors.toReversed()]) {
        const box = open(seat, state);
        let count = 0;
        let selfVote = false;
        for (const other of order) {
          if (other === seat) assert(box.cast(candidate, lost + 2000));
          else
            assert(box.receive(wire(other, state), ballot(other, candidate, state), lost + 2000));
          count++;
          if (other === candidate) selfVote = true;
          assert.equal(
            box.status(lost + 2000).kind,
            count >= majority && selfVote ? "quorum" : "pending",
          );
        }
        assert.equal(
          box.install(wire(candidate, state), state.checkpoint, end - 1),
          survivors.length >= majority,
        );
      }
    }
  }
});

test("G06a a three-three partition cannot authorize either side, even with an inactive seat's ballot", () => {
  const bindings = seats.map((s) => wire(s));
  for (const group of [
    [0, 1, 2],
    [3, 4, 5],
  ]) {
    const candidate = group[1];
    const live = group.filter((s) => s !== confirmed.authority);
    const ballots = live.map((s) => ballot(s, candidate));
    for (const seat of live) {
      const box = open(seat);
      assert(box.cast(candidate, lost + 2000));
      for (const [i, peer] of live.entries()) {
        if (peer !== seat) assert(box.receive(bindings[peer], ballots[i], lost + 2000));
      }
      const missing = group.includes(1) ? 5 : 1;
      const inactive = { ...bindings[missing], controller: 0 };
      assert(!box.receive(inactive, ballot(missing, candidate), lost + 2000));
      assert(!box.install(bindings[candidate], confirmed.checkpoint, end - 1));
      assert.equal(box.status(end).kind, "stopped");
    }
  }
});
