import assert from "node:assert/strict";
import { test } from "node:test";
import { directBallot } from "../../../src/games/edition/online/ballot.ts";
import type { ElectionRecord, ElectionVoter } from "../../../src/games/edition/online/election.ts";

const state: ElectionRecord = {
  epoch: 9,
  game: "AABCDE",
  shareItems: true,
  authority: 0,
  members: [1, 4, 5, 7, 10, 21],
  checkpoint: { version: 1, tick: 126, seed: 1008, sequence: 131, round: 1, digest: 233 },
};
const lost = 100;
const now = lost + 7000;
const group = [1, 2, 3, 4, 5];
const wire = (seat: number, record = state): ElectionVoter => ({
  seat,
  mode: "Race",
  epoch: record.epoch,
  game: record.game,
  shareItems: record.shareItems,
  membership: record.members[seat],
  controller: record.members[seat],
});
function open(id: number, ids = group, record = state, time = now) {
  return directBallot(
    record,
    wire(id, record),
    ids.filter((i) => i !== id).map((i) => wire(i, record)),
    lost,
    time,
  );
}

test("G06d1 every surviving cohort either confirms the same successor directly or stops", () => {
  for (let mask = 0; mask < 64; mask++) {
    const ids = group.filter((id) => mask & (1 << id));
    if (ids.length < 4) {
      for (const id of ids) assert.equal(open(id, ids), undefined);
      continue;
    }
    const peers = ids.map((id, i) => {
      const box = open(id, i % 2 ? [...ids].reverse() : ids);
      assert(box);
      return { box, id };
    });
    for (const { box, id } of peers) {
      assert.equal(box.ready(now), undefined);
      for (const source of peers.toReversed())
        if (source.id !== id) {
          assert.equal(box.receive(wire(source.id), source.box.vote, now), true);
          assert.equal(box.receive(wire(source.id), source.box.vote, now), false);
        }
      assert.equal(box.install(state.checkpoint, now), undefined);
    }
    const frames = peers.map(({ box, id }) => ({ ready: box.ready(now), id }));
    for (const { box, id } of peers) {
      for (const source of frames)
        if (source.id !== id) {
          assert.equal(box.install(state.checkpoint, now), undefined);
          assert.equal(box.receive(wire(source.id), source.ready, now), true);
        }
      assert.deepEqual(box.install(state.checkpoint, now), {
        authority: ids[0],
        epoch: 10,
        seats: ids,
      });
      assert.equal(box.install(state.checkpoint, now), undefined);
    }
  }
});

test("G06d1 no vote before the old authority expires, no installation at deadline or on drift", () => {
  assert.equal(open(1, group, state, now - 1), undefined);
  assert.equal(open(1, group, state, lost + 13000), undefined);
  assert.equal(open(1, [1, 2, 3, 3, 4]), undefined);
  assert.equal(open(1, [0, 1, 2, 3, 4]), undefined);
  const boxes = group.map((id) => valid(id));
  for (const box of boxes)
    for (const [i, peer] of boxes.entries())
      if (peer !== box) assert(box.receive(wire(i + 1), peer.vote, now));
  const frames = boxes.map((box) => box.ready(now));
  for (const box of boxes)
    for (const [i, peer] of boxes.entries())
      if (peer !== box) assert(box.receive(wire(i + 1), frames[i], now));
  assert.equal(boxes[0].install(state.checkpoint, lost + 13000), undefined);
  assert.equal(boxes[1].install({ ...state.checkpoint, digest: 8 }, now), undefined);
  assert.equal(boxes[1].install(state.checkpoint, now), undefined);
  assert.equal(boxes[2].install(state.checkpoint, now - 1), undefined);
});

test("G06d1 no forwarded, stale, split, out-of-order or inconsistent approvals", () => {
  const box = valid(1);
  const other = valid(2);
  const altered = { ...state, checkpoint: { ...state.checkpoint, tick: 121 } };
  for (const invalid of [
    wire(3),
    wire(0),
    { ...wire(2), controller: 0 },
    { ...wire(2), membership: 12 },
  ]) {
    assert.equal(box.receive(invalid, other.vote, now), false);
  }
  for (const invalid of [
    valid(2, group, altered).vote,
    valid(2, [1, 2, 3, 4]).vote,
    ["ready", other.vote],
    null,
    {},
    [],
  ]) {
    assert.equal(box.receive(wire(2), invalid, now), false);
  }
  assert(box.receive(wire(2), other.vote, now));
  assert.equal(box.ready(now), undefined);
});

function valid(id: number, ids = group, record = state) {
  const box = open(id, ids, record);
  assert(box);
  return box;
}
