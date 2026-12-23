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

test("G25 P5 learns from P6's launch pad after crossing. Watch recalls P2's opening independently", async () => {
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
    let printed = false;
    for (let tick = 0; tick < 2400; tick++) {
      const state = run.read();
      if (state.closed) break;
      if (!printed && state.riders[5].x >= 45.1) {
        assert.equal(run.request(5, 1, stamp), "pending");
        assert.equal(run.request(3, 1, { ...stamp, phrase: "private" }), "pending");
        printed = true;
      }
      await run.step(state.riders.map((r, i) => ferryRoute(r, i === 4)));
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
        ["trampoline", "springboard"],
      );
      assert(player.inspect(31));
      assert(player.pin());
      const idea = player.recap();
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
    assert.equal(watch.recap()?.phrase, "trampoline");
  } finally {
    run.dispose();
  }
});
