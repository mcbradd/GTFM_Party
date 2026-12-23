import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const { generateTerrain } = await server.ssrLoadModule("/src/games/edition/terrain.ts");
  const seen = new Set();
  let count = 0,
    bearings = 0,
    boundary = 0;
  for (let seed = 0; seed < 1260; seed++) {
    const bank = 320,
      gap = 320,
      g = generateTerrain(seed, bank, gap, undefined, true, 11);
    const k = (seed * 137 + Math.floor(seed / 6)) % 7,
      phase = (Math.floor(seed / 6) + seed) % 3;
    seen.add([seed % 6, k, phase].join("/"));
    const c = g.path.creek;
    assert.equal(c.right - c.left, [610, 640, 670, 560, 560, 560, 790][k]);
    assert.equal(g.upperOffset, [24, 104, 124][phase]);
    const live = generateTerrain(seed, bank, gap);
    assert.equal(live.generation, 7);
    assert.equal(c.left, live.path.creek.left);
    assert.deepEqual(g.start, live.start);
    assert.equal(g.mill, live.mill);
    const decks = g.shelves.filter((s) => s.kind === "viaduct").sort((a, b) => b.y - a.y);
    assert.equal(decks.length, 6);
    assert.equal(decks[0].width, 608);
    for (let i = 1; i < 6; i++) {
      assert.equal(decks[i].width, 368);
      assert.equal(decks[i].x + decks[i].width / 2, g.mill + 218 + g.upperOffset);
      for (const b of decks[i].bearings) {
        assert(b.x - b.half >= decks[0].x || i > 1);
        if (i === 1 && phase === 2) {
          assert.equal(b.x + b.half, decks[0].x + decks[0].width);
          boundary++;
        }
      }
    }
    for (const s of g.shelves)
      for (const b of s.bearings ?? []) {
        bearings++;
        if (b.foot === "bank" || b.foot === "bed") {
          const wet =
            (b.x + b.half > 500 - gap / 2 && b.x - b.half < 500 + gap / 2) ||
            (b.x + b.half > c.left && b.x - b.half < c.right);
          assert.equal(b.floor, wet ? bank + 96 : bank);
        } else
          assert(
            g.shelves.some(
              (p) => p.y === b.floor && b.x - b.half >= p.x && b.x + b.half <= p.x + p.width,
            ),
          );
      }
    const summit = g.ledges.at(-1);
    assert.equal(g.flag.x, summit.x + summit.width / 2);
    assert.equal(g.flag.y, summit.y - 54);
    count++;
  }
  assert.equal(seen.size, 126);
  console.log(JSON.stringify({ count, combinations: seen.size, bearings, boundary }));
} finally {
  await server.close();
}
