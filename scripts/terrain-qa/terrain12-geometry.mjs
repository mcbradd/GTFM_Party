import assert from "node:assert/strict";
import { createServer } from "vite";

const opts = { server: { middlewareMode: true, hmr: false }, appType: "custom" };
const a = await createServer(opts);
const b = await createServer({
  ...opts,
  plugins: [
    {
      name: "retained-v10-geometry",
      enforce: "pre",
      transform(s, id) {
        if (id.endsWith("/edition/terrain.ts")) {
          const needle = "[0, 92, 116]";
          assert.equal(s.split(needle).length, 2);
          return s.replace(needle, "[24, 104, 124]");
        }
      },
    },
  ],
});
try {
  const { generateTerrain: actual } = await a.ssrLoadModule("/src/games/edition/terrain.ts");
  const { generateTerrain: probe } = await b.ssrLoadModule("/src/games/edition/terrain.ts");
  let combinations = new Set(),
    bearings = 0,
    edges = 0;
  for (let seed = 0; seed < 1260; seed++) {
    const x = actual(seed, 320, 320, undefined, true, 12),
      y = probe(seed, 320, 320, undefined, true, 7);
    assert.equal(x.generation, 12);
    assert.equal(y.generation, 7);
    const normalize = (g) => ({ ...JSON.parse(JSON.stringify(g)), generation: 0 });
    assert.deepEqual(normalize(x), normalize(y), "world coordinates " + seed);
    const k = (seed * 137 + Math.floor(seed / 6)) % 7,
      phase = (Math.floor(seed / 6) + seed) % 3;
    combinations.add([seed % 6, k, phase].join("/"));
    assert.equal(x.path.creek.right - x.path.creek.left, 610 + 30 * k);
    assert.equal(x.upperOffset, [24, 104, 124][phase]);
    const decks = x.shelves.filter((s) => s.kind === "viaduct").sort((a, b) => b.y - a.y);
    assert.equal(decks[0].width, 608);
    for (let i = 1; i < decks.length; i++) {
      assert.equal(decks[i].width, 368);
      for (const p of decks[i].bearings) {
        bearings++;
        assert(
          x.shelves.some(
            (s) => s.y === p.floor && p.x - p.half >= s.x && p.x + p.half <= s.x + s.width,
          ),
        );
        if (i === 1 && phase === 2) {
          assert.equal(p.x + p.half, decks[0].x + 608);
          edges++;
        }
      }
    }
    const top = x.ledges.at(-1);
    assert.equal(x.flag.x, top.x + top.width / 2);
    assert.equal(x.flag.y, top.y - 54);
  }
  assert.equal(combinations.size, 126);
  console.log(JSON.stringify({ seeds: 1260, combinations: 126, bearings, edges }));
} finally {
  await a.close();
  await b.close();
}
