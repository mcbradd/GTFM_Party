import assert from "node:assert/strict";
import { createServer } from "vite";

// Keep the source revision check and report writer after Vite.

import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const out = process.argv[2],
  srv = await createServer({
    configFile: false,
    logLevel: "error",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
try {
  const { generateTerrain } = await srv.ssrLoadModule("/src/games/edition/terrain.ts");
  const cases = [];
  for (let seed = 0; seed < 126; seed++) {
    const old = generateTerrain(seed, 320, 320, undefined, true, 7),
      t = generateTerrain(seed, 320, 320, undefined, true, 9);
    const c = t.path.creek,
      oc = old.path.creek;
    assert.equal(c.left, oc.left);
    assert.equal(c.right, oc.right - 120);
    assert.equal(c.floor, 416);
    assert.deepEqual(
      [t.near, t.far, t.start, t.mill, t.upperOffset, t.ledges, t.flag],
      [old.near, old.far, old.start, old.mill, old.upperOffset, old.ledges, old.flag],
    );
    for (const s of t.shelves)
      for (const b of s.bearings) {
        if (b.foot === "bank" || b.foot === "bed") {
          const wet =
            (b.x + b.half > t.near && b.x - b.half < t.far) ||
            (b.x + b.half > c.left && b.x - b.half < c.right);
          assert.equal(b.floor, wet ? 416 : 320);
        } else
          assert(
            t.shelves.some(
              (p) =>
                p.kind === b.foot &&
                p.y === b.floor &&
                b.x - b.half >= p.x &&
                b.x + b.half <= p.x + p.width,
            ),
          );
      }
    const [log, ...bluff] = t.path.solids;
    assert(log.x + log.width <= c.left || log.x >= c.right);
    for (const b of bluff) assert(b.x + b.width <= c.left || b.x >= c.right);
    cases.push([seed, seed % 6, c.right - c.left, t.upperOffset, t.shelves.length]);
  }
  writeFileSync(
    out,
    JSON.stringify(
      {
        src: execFileSync("git", ["rev-parse", "HEAD:src"], { encoding: "utf8" }).trim(),
        columns: ["seed", "profile", "width", "upperOffset", "shelves"],
        cases,
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  await srv.close();
}
