import { foundation } from "./foundations";
import { millwaterTiles } from "./millwaterTiles";
import { bank, gap, riverbed, stepOut, water } from "./river";
import type { generateTerrain } from "./terrain";

import { sky, grove } from "./millwaterSky";
export { names, pressColors, portrait, courier } from "./couriers";
import { palette } from "./pixelArt";
type Pen = CanvasRenderingContext2D;
export function millwater(
  c: Pen,
  round: number,
  left: number,
  right: number,
  t: number,
  terrain: ReturnType<typeof generateTerrain>,
  reduced: boolean,
) {
  c.save();
  // Continue the backdrop through the edges of tall and ultrawide viewports.
  const { a, e, f } = c.getTransform();
  left = Math.min(left, Math.floor(-e / a));
  right = Math.max(right, Math.ceil((c.canvas.width - e) / a));
  const travel = reduced ? 0 : (c.canvas.width / 2 - e) / a - 500;
  const planes = terrain.biome.layers;
  const bottom = Math.max(720, Math.ceil((c.canvas.height - f) / a));
  const width = right - left;
  const ink = palette["#"],
    paper = palette.L;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  sky(c, round, travel, planes, terrain.mill, bank, t);
  c.imageSmoothingEnabled = false;

  rect(left, bank, width, water - bank, "#394861");
  // Recessed masonry and outflows behind the open channel. Broken
  // edges and muted colors keep the playable lip brighter than the wall.
  for (let x = terrain.near; x < terrain.far; x += 40) {
    rect(x, bank - 4, 38, 8, "#516079");
    rect(x, bank + 4, 40, 4, "#304158");
    rect(x + 12, bank + 14, 16, 4, "#293954");
    rect(x + 8, bank + 18, 24, water - bank - 18, "#293954");
    rect(x + 12, bank + 26, 16, water - bank - 26, "#305172");
    rect(x + 14, bank + 28 + Math.floor((t / 55 + x) % 14), 4, 12, "#467492");
  }
  rect(left, water, width, bottom - water, "#294876");
  // Channel walls are behind the bearing plane. Tint submerged piles
  // below the waterline, and let the front bank obscure the buried toes.
  for (const p of terrain.shelves) foundation(c, p);
  rect(terrain.near, water, gap, riverbed - water, "#215686b8");
  rect(terrain.near, water, gap, 4, palette.f);
  rect(terrain.near, water + 4, gap, 8, palette.A);
  for (let j = 0; j < 48; j++)
    rect(
      500 - gap / 2 + ((j * 67 + t * 0.034) % gap),
      water + 4 + ((j * 37) % 34),
      10 + (j % 6) * 7,
      3,
      j % 3 ? "#517fa5" : "#95ccd5",
    );
  const { obstacle, quay, sluice, wheelDeck, flume, supports } = millwaterTiles();
  c.imageSmoothingEnabled = false;
  quay(c, left, bank, terrain.near - left, bottom, true);
  const path = terrain.path;
  quay(c, terrain.far, bank, (path?.creek.left ?? right) - terrain.far, bottom, false);
  if (path) {
    const { left: l, right: r, floor } = path.creek;
    quay(c, r, bank, right - r, bottom, false);
    quay(c, l, floor, r - l, bottom, true);
    rect(l, water, r - l, floor - water, "#206e93bb");
    rect(l, water, r - l, 5, "#32aec5");
    for (let i = 0; i < 32; i++) {
      const at = l + ((i * 31 + t * 0.06) % (r - l - 26));
      rect(at, water + (i % 5) * 6, 8 + (i % 4) * 5, 3, i % 5 ? "#32aec5" : "#bcfff4");
    }
    for (const block of path.solids) obstacle(c, block);
  }
  // A weathered line and broken foam at each submerged joint.
  for (const p of terrain.shelves)
    for (const b of p.bearings) {
      if (!path || b.foot !== "bed") continue;
      const l = b.x < terrain.far ? terrain.near : path.creek.left;
      const r = b.x < terrain.far ? terrain.far : path.creek.right;
      for (let k = -2; k <= 2; k++) {
        const x = b.x + k * Math.floor(b.half * 0.38) + Math.floor(3 * Math.sin(t / 460 + k));
        if (x >= l && x + 14 <= r) rect(x, water + 3 + ((k * k) % 4), 14, 2, palette.f);
      }
    }
  rect(terrain.near, riverbed, gap, 12, ink);
  rect(terrain.near, riverbed, gap, 3, "#80bacc");
  for (const dx of [4, stepOut.width - 14]) {
    rect(stepOut.x + dx, stepOut.y, 10, riverbed - stepOut.y, ink);
    rect(stepOut.x + dx + 2, stepOut.y, 4, riverbed - stepOut.y, "#47748b");
  }
  rect(stepOut.x, stepOut.y, stepOut.width, 13, ink);
  rect(stepOut.x, stepOut.y, stepOut.width, 4, paper);
  for (let i = 0; i < 5; i++)
    rect(stepOut.x + 9 + i * 3, stepOut.y - 14 - i * 2, 3, 4 + i * 4, palette.y);
  const high = -f / a,
    low = (c.canvas.height - f) / a;
  for (const p of terrain.shelves) {
    if (
      p.y - 132 > low ||
      p.y + 64 < high ||
      p.x + p.width < -e / a ||
      p.x > (c.canvas.width - e) / a
    )
      continue;
    if (p.kind === "crag" && p.x > 330 && p.y < -120)
      grove(c, p.x, p.y, p.width, terrain.seed + Math.abs(p.y));
    if (p.kind === "left") millwaterTiles().road(c, p.x, p.y, p.width);
    else
      obstacle(c, {
        ...p,
        kind: p.kind === "pine" ? "log" : p.kind === "stones" ? "stone" : "rock",
        bottom: p.y + (p.kind === "stones" ? 28 : p.kind === "pine" ? 38 : 48),
      });
  }
  const [gates, deck, channel] = terrain.ledges;
  const frame = Math.floor(t / 80);
  const axle = channel.x + 44;
  const drift = reduced ? 0 : travel - (terrain.mill - terrain.far);
  if (path) millwaterTiles().pumpHouse(c, channel, terrain.base);
  supports(c, channel, deck, drift * planes[channel.layer].parallax);
  supports(c, deck, gates, drift * planes[deck.layer].parallax);
  flume(c, channel, deck.y, frame);
  wheelDeck(c, deck, axle, t);
  sluice(c, gates, terrain.base, frame);
  c.restore();
}
