import assert from "node:assert/strict";
import { createServer } from "vite";

// Preserve the original physics startup order, with Vite before Rapier.

import R from "@dimforge/rapier2d-deterministic-compat";

// Load the report writer after both runtime dependencies.

import { writeFileSync } from "node:fs";

const srv = await createServer({
  configFile: false,
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: "qa-world",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/edition/river.ts")) return;
        const key = "    terrain,\n    launchReady,";
        assert.equal(code.split(key).length, 2);
        return code.replace(key, key + "\n    qaWorld:world,");
      },
    },
  ],
});
try {
  await R.init();
  const { river, courseBounds } = await srv.ssrLoadModule("/src/games/edition/river.ts");
  let casts = 0,
    starts = 0,
    posts = 0,
    wetRays = 0;
  const wetObstacles = [];
  for (let seed = 0; seed < 126; seed++) {
    const w = river(undefined, undefined, () => {}, courseBounds, seed, false, 9);
    try {
      w.lineUp();
      w.startRace();
      const t = w.terrain,
        c = t.path.creek;
      const pos = w.racers.map((r) => r.body.translation());
      assert.equal(pos.length, 6);
      for (const p of pos) {
        assert(Math.abs(p.x - pos[0].x) < 0.01 && Math.abs(p.y - pos[0].y) < 0.01);
        starts++;
      }
      for (const x of [c.left - 1, c.left + 1, (c.left + c.right) / 2, c.right - 1, c.right + 1]) {
        const ray = new R.Ray({ x, y: 319 }, { x: 0, y: 1 });
        let d = Infinity;
        w.qaWorld.forEachCollider((col) => {
          if (col.parent()) return;
          const cy = col.translation().y;
          if (cy !== 440 && cy !== 536) return;
          const hit = col.castRay(ray, 110, true);
          if (hit >= 0) d = Math.min(d, hit);
        });
        const expected = x > c.left && x < c.right ? 97 : 1;
        assert(Math.abs(d - expected) < 0.01, JSON.stringify({ seed, x, d, expected }));
        casts++;
      }
      // A horizontal ray below the waterline checks the open interior. Record
      // one-way shelves separately because their collision depends on motion.
      for (const y of [390, 400]) {
        const ray = new R.Ray({ x: c.left + 2, y }, { x: 1, y: 0 });
        w.qaWorld.forEachCollider((col) => {
          if (col.parent()) return;
          const d = col.castRay(ray, c.right - c.left - 4, true);
          if (d >= 0) wetObstacles.push([seed, y, d, col.translation().y]);
        });
        wetRays++;
      }
      const line = w.cablePosts(
        { w: 600, climbPath: "cable" },
        { x: (c.left + c.right) / 2, y: 240 },
        0,
      );
      if (line) posts += line.length;
    } finally {
      w.dispose();
    }
  }
  writeFileSync(
    process.argv[2],
    JSON.stringify({ casts, starts, wetRays, wetObstacles, centerCablePosts: posts }, null, 2) +
      "\n",
  );
} finally {
  await srv.close();
}
