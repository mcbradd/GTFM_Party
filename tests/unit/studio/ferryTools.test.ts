import assert from "node:assert/strict";
import test from "node:test";
import { ferryRoute, pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { quickRotation } from "../../../src/games/edition/maker/rotation.ts";

const tools = ["spring", "fan", "glider", "drill", "boots", "anchor"];
const aliases = ["trampoline", "blower", "parachute", "auger", "cleats", "ballast"];
test("G30 six makers can each spend one distinct class and all six racers share the lock", async () => {
  const game = quickRotation(await pinFerry());
  const send = async (phrase: string) => {
    const at = game.cursor();
    const action =
      phrase === "go" || phrase === "undo"
        ? phrase
        : { phrase, x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
    return (
      await game.step(at, [
        { seat: at.contest, seq: at.tick + 1, input: { axis: 0, jump: false }, action },
      ])
    )[0]?.reason;
  };
  try {
    for (const [k, tool] of tools.entries()) {
      for (const alias of aliases.slice(0, k)) assert.match(await send(alias), /used/i);
      assert.equal(await send(tool), "accepted", tool);
      assert.equal(await send("undo"), "undone");
      assert.equal(await send(aliases[k]), "accepted");
      await send("go");
      let activated = false;
      for (let n = 0; n < 3000; n++) {
        const at = game.cursor();
        if (at.contest !== k || at.phase === "complete") break;
        const run = game.read().run;
        if (at.phase !== "run" || !run) {
          await game.step(at, []);
          continue;
        }
        const cmds = run.riders
          .map((r, seat) => ({ seat, seq: n + 1, input: ferryRoute(r, !activated) }))
          .reverse();
        await game.step(at, cmds);
        if (!activated && run.edits.length && !game.read().run?.edits.length) {
          activated = true;
          const now = game.read().run!;
          assert.deepEqual(now.activation, { tool, seat: k });
          assert.deepEqual(
            game.read().uses,
            Object.fromEntries(tools.slice(0, k + 1).map((name, i) => [name, i])),
          );
          const replies = await game.step(
            game.cursor(),
            cmds.map((c) => ({
              ...c,
              seq: n + 2,
              action: { phrase: tool, x: 49 * 1024, y: 25.5 * 1024, turn: 0 },
            })),
          );
          assert.equal(replies.length, 6);
          assert(replies.every((r) => /used/i.test(r.reason)));
          if (!k) assert.equal(now.riders.filter((r) => r.vy > 14).length, 1);
        }
      }
      assert(activated, tool);
      const ticks = game.read().ledger.receipts[k].ticks;
      assert(
        ticks.every((t) => t !== null),
        tool,
      );
      assert.equal(new Set(ticks.filter((_, i) => i !== k)).size, 1);
      assert(ticks[k]! < ticks[(k + 1) % 6]!, tool);
    }
    assert(game.rematch());
    for (const tool of tools) {
      assert.equal(await send(tool), "accepted");
      assert.equal(await send("undo"), "undone");
    }
  } finally {
    game.dispose();
  }
});
