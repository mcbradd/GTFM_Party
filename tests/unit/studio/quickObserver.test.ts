import assert from "node:assert/strict";
import test from "node:test";
import { quickObserver } from "../../../src/games/edition/maker/observer.ts";
import { ferryRoute, pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { ferryRun } from "../../../src/games/edition/maker/run.ts";
import { countTicks } from "../../../src/games/edition/maker/start.ts";

const maker = 1;
const stamp = { phrase: "springboard", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
const opening = {
  stamp: { ...stamp, phrase: "trampoline", x: 20 * 1024 },
  body: { id: 10, x: 20, y: 25.5, width: 1.75, height: 0.25 },
};

test("G25 P5 cannot reuse P6's spent launch. Watch recalls P2's lifted opening independently", async () => {
  const run = await ferryRun(
    await pinFerry(),
    { maker, edits: [opening], revision: 1, closed: true, pending: false },
    0,
  );
  try {
    const player = quickObserver(4, maker);
    const watch = quickObserver(null, maker);
    const neutral = Array.from({ length: 6 }, () => ({ axis: 0, jump: false }));
    for (let i = 0; i < countTicks; i++) await run.step(neutral);
    const initial = run.read();
    player.update(initial);
    assert(!player.read().active);
    assert(!player.follow(5));
    assert(!player.inspect(10));
    assert(!player.pin());
    watch.update(initial);
    assert(watch.follow(0));
    assert(watch.inspect(10));
    assert(watch.pin());
    assert.equal(watch.recap()?.owner, maker);
    assert.equal(watch.recap()?.phase, "make");
    const secondWatch = quickObserver(null, maker);
    let lifted = false;
    let printed = false;
    for (let tick = 0; tick < 2400; tick++) {
      const state = run.read();
      if (state.closed) break;
      if (!lifted && state.riders[maker].x >= 16.1) {
        assert.equal(run.request(maker, 1, { lift: 10, generation: 1 }), "pending");
        lifted = true;
      }
      if (!printed && state.riders[5].x >= 45.1) {
        assert.deepEqual(state.edits, []);
        assert.equal(run.request(5, 1, stamp), "pending");
        assert.equal(run.request(3, 1, { ...stamp, phrase: "private" }), "pending");
        printed = true;
      }
      const decision = await run.step(state.riders.map((r, i) => ferryRoute(r, i === 4)));
      if (decision.accepted.some((a) => a.seat === 5)) {
        secondWatch.update(run.read());
        assert(secondWatch.inspect(31));
        assert(secondWatch.pin());
      }
      if (tick !== 1027) continue;
      const frame = run.read();
      assert.deepEqual(frame.ticks, [null, null, null, null, 1027, null]);
      player.update(frame);
      watch.update(frame);
      assert(player.read().active);
      assert(player.follow(5));
      assert.equal(player.read().follow, 5);
      assert.equal(watch.read().follow, 0);
      assert.deepEqual(
        player.read().ideas.map((idea) => idea.phrase),
        ["springboard"],
      );
      assert.deepEqual(frame.edits, []);
      assert(player.inspect(31));
      assert(player.pin());
      assert.match(player.recap()!.cause, /used by P5/i);
      assert.equal(player.recap()!.owner, 5);
      assert.equal(run.request(2, 1, stamp), "Spring already used this match");
      secondWatch.update(frame);
      assert(secondWatch.inspect(31));
      const idea = secondWatch.recap();
      assert(idea);
      assert.equal(idea.owner, 5);
      assert.equal(idea.phase, "run");
      assert.deepEqual(idea.stamp, stamp);
      assert.match(idea.cause, /land.*launch/i);
      assert.equal(run.request(4, 1, stamp), "closed");
      assert.deepEqual(run.read(), frame);
    }
    const result = run.read();
    assert.deepEqual(result.receipt?.ticks, [1685, 1685, 1685, 1685, 1027, 1685]);
    player.update(result);
    watch.update(result);
    assert.equal(player.recap()?.phrase, "springboard");
    assert.equal(secondWatch.recap()?.phrase, "springboard");
    assert.equal(watch.recap()?.phrase, "trampoline");
  } finally {
    run.dispose();
  }
});

test("G25 every viewer needs their own valid crossing, including ticks 0 and 2399", () => {
  const ticks = Array<number | null>(6).fill(null);
  const frame = { ticks, edits: [opening] };
  for (const bad of [-1, 6, 1.5, NaN]) {
    assert.throws(() => quickObserver(bad, maker), RangeError);
    assert.throws(() => quickObserver(null, bad), RangeError);
  }
  for (let seat = 0; seat < 6; seat++) {
    const observer = quickObserver(seat, maker);
    for (const bad of [-1, 2400, 0.5, NaN]) {
      ticks[seat] = bad;
      observer.update(frame);
      assert(!observer.read().active);
      assert(!observer.inspect(10));
    }
    observer.update({ ...frame, ticks: ticks.slice(0, 5) });
    assert(!observer.read().active);
    ticks[seat] = seat % 2 ? 2399 : 0;
    observer.update(frame);
    assert(observer.read().active);
    assert(!observer.follow(seat));
    assert(observer.inspect(10));
    assert.equal(observer.pin(), seat !== maker);
    ticks[seat] = null;
    observer.update(frame);
    assert(!observer.follow((seat + 1) % 6));
    assert(!observer.inspect(10));
    assert(!observer.pin());
  }
});

test("G25 Lift stops inspection, preserves the original phrase and reaction, and cannot pin a different body", () => {
  const observer = quickObserver(5, maker);
  const stampA = { ...stamp, draft: "private" };
  const ticks = [null, null, null, null, null, 0];
  const frame = { ticks, edits: [opening, { body: { ...opening.body, id: 22 }, stamp: stampA }] };
  observer.update(frame);
  assert(observer.follow(2));
  assert(observer.inspect(22));
  assert(observer.pin());
  const saved = observer.recap();
  assert(saved && Object.isFrozen(saved) && Object.isFrozen(saved.stamp));
  assert.deepEqual(saved.stamp, stamp);
  stampA.phrase = "updated draft";
  ticks[2] = 0;
  observer.update({ ...frame, edits: [opening] });
  assert.equal(observer.read().follow, 0);
  assert(!observer.inspect(22));
  assert(!observer.pin());
  assert.equal(observer.recap(), saved);
  assert.equal(saved.phrase, "springboard");
  assert.equal(saved.owner, 2);
  assert.equal(quickObserver(5, maker).recap(), null);
});
