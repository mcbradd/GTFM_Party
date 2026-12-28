import assert from "node:assert/strict";
import test from "node:test";
import { ferryRoute, pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { quickRotation } from "../../../src/games/edition/maker/rotation.ts";
import { act, advance, create } from "../../../src/games/gtfm_party/match.ts";
import { step } from "../../../src/games/gtfm_party/physics.ts";

test("Classic planning is free, but an actual launch spends every jump alias across turns", () => {
  const s = create(Array(6).fill(true));
  s.phase = "race";
  s.start = 0;
  s.end = 12;
  s.left = 200;
  s.stamps = [{ cell: 1, word: "spring" }];
  s.runners = s.humans.map(() => ({ cell: 0, wait: 0, done: false }));
  assert(step(s, 0, 1).cell > 1);
  assert.equal(act(s, 0, { kind: "move", dir: 1 }), "");
  assert(s.runners[0].cell > 1);
  assert.equal(act(s, 1, { kind: "move", dir: 1 }), "");
  assert.equal(s.runners[1].cell, 1);
  s.phase = "score";
  s.left = 1;
  advance(s);
  s.phase = "build";
  s.start = 0;
  s.end = 90;
  assert.match(act(s, 1, { kind: "place", word: "star", cell: 1 }), /used/i);
});

test("Quick resolves simultaneous users once, rejects aliases for the match and clears on rematch", async () => {
  const game = quickRotation(await pinFerry());
  const stamp = { phrase: "spring", turn: 0, x: 49 * 1024, y: 25.5 * 1024 };
  const send = (action: typeof stamp | "go", seat = game.cursor().contest) =>
    game.step(game.cursor(), [
      { seat, action, seq: game.cursor().tick + 1, input: { axis: 0, jump: false } },
    ]);
  try {
    for (let k = 0; k < 6; k++) {
      const reply = await send({ ...stamp, phrase: k % 2 ? "trampoline" : "springboard" });
      if (k === 0) assert.equal(reply[0].reason, "accepted");
      else assert.match(reply[0].reason, /used/i);
      if (!k) for (let n = 0; n < 700; n++) await game.step(game.cursor(), []);
      await send("go");
      const boosts = new Set<number>();
      let challenged = false;
      for (let n = 0; n < 3000; n++) {
        const at = game.cursor();
        if (at.contest !== k || at.phase === "complete") break;
        const state = game.read().run;
        if (!state || at.phase !== "run") {
          await game.step(at, []);
          continue;
        }
        const challenge = !challenged && boosts.size > 0;
        const replies = await game.step(
          at,
          state.riders
            .map((r, seat) => {
              if (r.vy > 14) boosts.add(seat);
              return {
                seat,
                seq: n + 1,
                input: ferryRoute(r, !k),
                action: challenge ? { ...stamp, phrase: "trampoline" } : undefined,
              };
            })
            .reverse(),
        );
        if (challenge) {
          assert.equal(replies.length, 6);
          for (const r of replies) assert.match(r.reason, /used/i);
          challenged = true;
        }
      }
      assert.equal(boosts.size, k === 0 ? 1 : 0);
      if (!k) assert(challenged);
      assert(game.read().ledger.receipts[k].ticks.every((t) => t !== null));
    }
    assert(game.rematch());
    assert.equal((await send(stamp))[0].reason, "accepted");
  } finally {
    game.dispose();
  }
});
