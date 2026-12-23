import assert from "node:assert/strict";
import { createServer } from "vite";

// Preserve the original physics startup order, with Vite before Rapier.

import R from "@dimforge/rapier2d-deterministic-compat";

// Load the report writer after both runtime dependencies.

import { writeFileSync } from "node:fs";

const out = process.argv[2],
  srv = await createServer({
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
try {
  await R.init();
  const load = (n) => srv.ssrLoadModule("/src/games/edition/" + n + ".ts");
  const { river, courseBounds } = await load("river");
  const { openRace, replayGeneration, replayProfile, courseHash, raceLink } =
    await load("raceLink");
  globalThis.location = new URL("http://localhost/");
  const mk = (v, seed) =>
    `#race=${v}.` + encodeURIComponent(JSON.stringify([seed, null, [], false, 0]));
  const cases = [];
  for (const seed of [0, 1, 2, 5, 41, 72402])
    for (const v of [4, 5, 6, 7, 9]) {
      const hash = mk(v, seed),
        g = v < 7 ? 6 : v;
      assert.equal(replayGeneration(hash), g);
      assert.equal(replayProfile(hash), seed);
      const world = river(undefined, undefined, () => {}, courseBounds, seed, false, g);
      try {
        world.lineUp();
        assert.equal(openRace(world, mk(g === 9 ? 7 : 9, seed)), false);
        assert(openRace(world, hash));
        assert.equal(world.props.length, 0);
        assert.equal(world.terrain.generation, g);
        const back = courseHash([seed, null, []], false, 0, g);
        assert.equal(replayGeneration(back), g);
        assert.equal(replayProfile(back), seed);
        const copied = new URL(raceLink(world)).hash;
        assert.equal(replayGeneration(copied), g);
        assert.equal(replayProfile(copied), seed);
        const reopened = river(undefined, undefined, () => {}, courseBounds, seed, false, g);
        try {
          reopened.lineUp();
          assert(openRace(reopened, copied));
          assert.equal(JSON.stringify(reopened.terrain), JSON.stringify(world.terrain));
        } finally {
          reopened.dispose();
        }
        cases.push([seed, v, g, world.terrain.path.creek.right - world.terrain.path.creek.left]);
      } finally {
        world.dispose();
      }
    }
  for (const v of [0, 3, 8, 10, 99]) {
    assert.equal(replayGeneration(mk(v, 0)), undefined);
    assert.equal(replayProfile(mk(v, 0)), undefined);
  }
  writeFileSync(
    out,
    JSON.stringify(
      {
        columns: ["seed", "version", "generation", "creekWidth"],
        cases,
        rejected: [0, 3, 8, 10, 99],
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  await srv.close();
}
