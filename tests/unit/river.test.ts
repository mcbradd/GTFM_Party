import assert from "node:assert/strict";
import test from "node:test";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";
import type * as River from "../../src/games/edition/river.ts";

// Resolve the same extensionless module graph as the browser build.
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
test.after(() => server.close());
const {
  bank,
  describe: parse,
  river,
} = (await server.ssrLoadModule("/src/games/edition/river.ts")) as typeof River;

test("a supported plank is a step but walking into a crate pushes it", async () => {
  await R.init();
  const game = river();
  for (const noun of ["plank", "crate"]) {
    game.reset();
    game.drop(parse(noun), { x: noun === "plank" ? 500 : 245, y: 240 });
    for (let i = 0; i < 120; i++) game.step(0, false);
    const heights = [];
    for (let i = 0; i < 65; i++) {
      game.step(1, false);
      heights.push(game.hero.translation().y);
    }
    if (noun === "crate") {
      assert.ok(game.props[0].body.translation().x > 245);
      assert.ok(Math.min(...heights) > bank - 28);
    } else {
      let result: ReturnType<typeof game.step>;
      for (let i = 0; i < 320 && !result; i++) result = game.step(1, false);
      assert.equal(result, "won");
      assert.ok(Math.abs(game.props[0].body.translation().x - 500) < 2);
    }
  }
});

test("changing words keeps the same moving body and rejects overlap", async () => {
  await R.init();
  const game = river();
  game.drop(parse("crate"), { x: 255, y: 175 });
  game.drop(parse("crate"), { x: 330, y: 175 });
  game.step(0, false);
  const prop = game.props[0];
  const { body } = prop;
  const speed = body.linvel();
  const mass = body.mass();
  assert.equal(game.edit(prop, parse("long crate")), false);
  assert.equal(prop.name, "crate");
  assert.equal(game.edit(prop, parse("heavy crate")), true);
  assert.equal(prop.body, body);
  assert.deepEqual(body.linvel(), speed);
  assert.equal(game.props.length, 2);
  assert.equal(game.edit(prop, parse("heavy crate"), { x: 250, y: 165 }), true);
  game.step(0, false);
  assert.equal(body.mass(), mass * 5);
  assert.equal(body.translation().x, 250);
});
