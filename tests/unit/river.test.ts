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

test("a supported jump crosses the plank but walking cannot climb its lip", async (t) => {
  await R.init();
  for (const route of ["walk", "late", "jump"] as const) {
    const game = river();
    t.after(() => game.dispose());
    game.reset();
    game.drop(parse("plank"), { x: 500, y: 240 });
    for (let i = 0; i < 120; i++) game.step(0, false);
    const plank = game.props[0];
    const start = game.hero.translation();
    assert(Math.abs(start.y + 24 - bank) < 1);
    assert(Math.abs(plank.body.translation().y + plank.h / 2 - bank) < 1);
    let result: ReturnType<typeof game.step>;
    let supported = 0;
    for (let i = 0; i < 385 && !result; i++) {
      // Jump from the bank and tap Down in the air to land on the near end.
      // The late press instead arrives after the runner is already falling.
      const jump = (route === "jump" && i === 65) || (route === "late" && i === 100);
      const down = route === "jump" && i === 75;
      const before = game.hero.translation();
      if (jump && route === "jump") assert(Math.abs(before.y + 24 - bank) < 1);
      if (jump && route === "late") assert(before.y + 24 > bank + 1);
      if (down) assert(game.hero.linvel().y < 0);
      result = game.step(1, jump, down);
      const { x, y } = game.hero.translation();
      if (jump) assert.equal(game.hero.linvel().y < 0, route === "jump");
      if (route !== "jump" && !result) assert(y >= start.y - 1);
      if (game.standing === plank && Math.abs(x - 500) < 50) supported++;
    }
    assert.equal(result, route === "jump" ? "won" : "splash");
    if (route === "jump") assert(supported >= 30);
    else assert.equal(supported, 0);
    assert(Math.abs(plank.body.translation().x - 500) < 2);
  }
});

test("J13 fast descent onto a heavy plank survives a change of one physics tick", async () => {
  await R.init();
  for (const tap of [9, 10, 13, 14, 15, 16, 17, 18, 19, 20, 21]) {
    const game = river();
    try {
      game.reset();
      game.drop(parse("heavy plank"), { x: 503, y: 180 });
      for (let t = 0; t < 143; t++) game.step(0, false);
      let result: ReturnType<typeof game.step>;
      let supported = 0;
      for (let t = 0; t < 390 && !result; t++) {
        const down = t === 58 + tap;
        if (down) assert(game.hero.linvel().y < 0);
        result = game.step(1, t === 58, down, down);
        if (game.standing === game.props[0]) supported++;
      }
      assert.equal(result, "won", "Down at tick " + tap);
      assert(supported > 30);
    } finally {
      game.dispose();
    }
  }
});

test("walking into a crate pushes it without climbing it", async (t) => {
  await R.init();
  const game = river();
  t.after(() => game.dispose());
  game.reset();
  game.drop(parse("crate"), { x: 245, y: 240 });
  for (let i = 0; i < 120; i++) game.step(0, false);
  for (let i = 0; i < 65; i++) {
    game.step(1, false);
    assert(game.hero.translation().y > bank - 28);
  }
  assert(game.props[0].body.translation().x > 245);
});

test("changing words keeps the same moving body and rejects overlap", async (t) => {
  await R.init();
  const game = river();
  t.after(() => game.dispose());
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
