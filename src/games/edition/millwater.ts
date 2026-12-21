import { brass, brush, type Canvas, ink, ivory } from "../../chibinauts/art/brush";
import { drawItem } from "../../chibinauts/art/items";
import { drawMachine, drawPlatform, drawSky } from "../../chibinauts/art/world";
import { bank, riverbed, water } from "./river";
import type { generateTerrain } from "./terrain";
export { names, pressColors, portrait, courier } from "./couriers";

export function millwater(c: Canvas, terrain: ReturnType<typeof generateTerrain>, time: number, layered: boolean) {
  c.save();
  const { a, e, f } = c.getTransform();
  const left = -e / a, top = -f / a;
  const width = c.canvas.width / a, height = c.canvas.height / a;
  const right = left + width, bottom = top + height;
  // Anchor the distant settlement to the camera even at the full-course zoom.
  c.save();
  c.translate(left, top);
  const span = Math.max(width, height * 2);
  c.translate((width - span) / 2, 0);
  drawSky(c, span, height, 0, time / 1000);
  c.restore();

  const { rect, grad, line, dot } = brush(c);
  const { near, far, path, shelves, ledges } = terrain;
  const visible = (x: number, w: number) => x < right && x + w > left;
  function channel(x: number, end: number, floor: number) {
    if (!visible(x, end - x)) return;
    rect(x, bank, end - x, water - bank, "#396274");
    rect(x, water, end - x, floor - water, grad(water, floor, "#36b4be", "#23647e"));
    line("#baffef", 4, x, water, end, water);
    for (let i = 0; i < 38; i++) {
      const at = x + ((i * 71 + time * 0.034) % (end - x - 26));
      const y = water + 4 + (i * 17) % 30;
      line(i % 3 ? "#81e0d9" : ivory, 2, at, y, at + 8 + i % 18, y);
    }
    drawPlatform(c, x, floor, end - x, 32, 0);
  }
  if (bottom > bank) {
    rect(left, bank, width, bottom - bank, ink);
    channel(near, far, riverbed);
    if (path) channel(path.creek.left, path.creek.right, path.creek.floor);
    drawPlatform(c, Math.min(left - 10, near - 10), bank, Math.max(10, near - left + 10), 120, 0);
    const end = path?.creek.left ?? Math.max(right + 10, far + 10);
    drawPlatform(c, far, bank, end - far, 120, 0);
    if (path) {
      const x = path.creek.right;
      drawPlatform(c, x, bank, Math.max(10, right + 10 - x), 120, 0);
      for (const b of path.solids) {
        if (b.kind === "log") drawItem(c, b.x + b.width / 2, b.bottom, b.width, b.bottom - b.y, "log");
        else drawPlatform(c, b.x, b.y, b.width, b.bottom - b.y, 0);
      }
    }
  }
  // Recess the non-colliding supports behind the ivory landing edges.
  function pier(x: number, y: number, floor: number, half: number) {
    const h = floor - y;
    if (h <= 0 || floor < top || y > bottom || !visible(x - half, half * 2)) return;
    c.save();
    c.globalAlpha *= 0.65;
    for (const side of [-1, 1]) {
      const start = x + side * (half - 8);
      line("#385566", 10, start, y, start, floor);
      line("#88a49b", 3, start - 2, y, start - 2, floor);
      for (let at = y; at < floor; at += 114) {
        line("#385566", 7, start, at, 2*x-start, Math.min(at + 114, floor));
        dot(start, at + 6, 3, brass, ink, 1);
      }
    }
    c.restore();
  }
  for (const shelf of shelves)
    for (const b of shelf.bearings) pier(b.x, shelf.y, b.floor, b.half);
  if (layered) {
    const [, deck, channel] = ledges;
    if (visible(channel.x - 30, 160))
      drawMachine(c, channel.x + 44, deck.y + 42, 136, 0, time / 1000);
    for (const [i, p] of ledges.entries()) {
      pier(p.x + p.width / 2, p.y, i ? ledges[i-1].y : terrain.base, p.width / 2 - 8);
      drawPlatform(c, p.x, p.y, p.width, 18, 0, true);
    }
  }
  for (const p of shelves) {
    if (p.y + 32 < top || p.y > bottom || !visible(p.x, p.width)) continue;
    if (p.kind === "pine") drawItem(c, p.x + p.width / 2, p.y + 20, p.width, 20, "log");
    else drawPlatform(c, p.x, p.y, p.width, 22, 0, true);
  }
  c.restore();
}
