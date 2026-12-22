import { foundation } from "./foundations";
import { millGrips } from "./airspace";
import { brass, brush, type Canvas, ink, ivory } from "../../chibinauts/art/brush";
import { drawItem } from "../../chibinauts/art/items";
import { drawMachine, drawPlatform, drawSky } from "../../chibinauts/art/world";
import { randomSource } from "../../core/random";
import { bank, type generateTerrain } from "./terrain";
export { names, pressColors, portrait, courier } from "./couriers";

export function millwater(
  c: Canvas,
  terrain: ReturnType<typeof generateTerrain>,
  time: number,
  layered: boolean,
) {
  c.save();
  const { a, e, f } = c.getTransform();
  const left = -e / a,
    top = -f / a;
  const width = c.canvas.width / a,
    height = c.canvas.height / a;
  const right = left + width,
    bottom = top + height;
  const { near, far, path, shelves, ledges, water, riverbed } = terrain;
  const seed = path && terrain.generation >= 9 ? terrain.seed : undefined;
  // Track the camera center, with enough overscan for the whole crossing.
  // The far settlement drifts more slowly than the physical supports.
  c.save();
  const span = Math.max(width * 1.16, height * 2);
  const progress = Math.max(0, Math.min(1, (left + width / 2) / terrain.mill));
  const altitude = Math.max(0, Math.min(1, (bank - top - height / 2) / Math.max(1, bank - terrain.base)));
  c.translate(left + (width - span) / 2 + width * 0.16 * (0.5 - progress), top);
  drawSky(c, span, height, 0, time / 1000, altitude, seed);
  c.restore();

  const { rect, grad, line, dot } = brush(c);
  const visible = (x: number, w: number) => x < right && x + w > left;
  // Start a local stream at each landmark. Skipping offscreen scenery
  // or looking from another seat must never change the visible details.
  function texture(x: number, y: number) {
    if (seed === undefined) return;
    return randomSource(Math.imul(seed + 19, 2654435761) ^
      Math.imul(2 * x, 0x45d9f3b) ^ Math.imul(2 * y, 0x1b873593));
  }
  function platform(x: number, y: number, w: number, h: number, oneWay = false) {
    const random = texture(y === bank && x < near ? near : x, y);
    const joints = random ? { pitch: 19 + Math.floor(random() * 13), phase: random() * 30 } : undefined;
    drawPlatform(c, x, y, w, h, 0, oneWay, joints);
  }
  function channel(x: number, end: number, floor: number) {
    if (!visible(x, end - x)) return;
    rect(x, bank, end - x, water - bank, "#39627488");
    rect(x, water, end - x, floor - water, grad(water, floor, "#36b4bed9", "#23647ee6"));
    line("#baffef", 4, x, water, end, water);
    const random = texture(x, water);
    const count = random ? Math.round((end - x) * (floor - water) / 350) : 38;
    for (let i = 0; i < count; i++) {
      const span = end - x - 26;
      const at = x + (((random ? random() * span : i * 71) + time * 0.034) % span);
      const y = water + 4 + (random ? random() * (floor - water - 9) : (i * 17) % 30);
      line(i % 3 ? "#81e0d9" : ivory, 2, at, y, at + 8 + (random ? random() * 17 : i % 18), y);
    }
    platform(x, floor, end - x, 32);
  }
  // Muted supports recede behind the bright walkable edges.
  function support(x: number, y: number, w: number, h: number, timber = false) {
    if (!visible(x, w) || y + h < top || y > bottom) return;
    const random = texture(x, y);
    const wood = random && timber;
    const face = wood
      ? grad(y, y + h, "#99715c", "#624e47", "#423d40")
      : grad(y, y + h, "#678d94", "#385966", "#294957");
    rect(x, y, w, h, face, 5, ink, 2);
    line(wood ? "#ddb387" : "#abc2b5", 2, x + 4, y + 5, x + 4, y + h - 5);
    const pitch = random ? 36 + random() * 22 : 48;
    for (let at = y + 16; at < y + h - 6; at += pitch) {
      line("#19384977", 2, x + 1, at, x + w - 1, at);
      dot(x + 8, at - 6, 2, brass, ink, 1);
    }
  }
  for (const p of shelves) {
    foundation(p, terrain.seed, (x, y, w, h) => {
      if (y < p.y) {
        // The tree canopy also blocks flight.
        if (!visible(x, w) || y + h < top || y > bottom) return;
        const random = texture(x, y);
        for (let i = 0; i < 3; i++) {
          const cx = x + (w * (i + 1)) / 4,
            cy = y + (i === 1 ? 32 : random ? 42 + random() * 22 : 56);
          line(ink, 10, cx, cy, cx, y + h);
          line("#b0754b", 6, cx, cy, cx, y + h);
          dot(cx, cy, 26, i === 1 ? "#568d61" : "#377765", ink, 2, 32);
          dot(cx - 5, cy - 12, 17, random && random() < 0.5 ? "#accc7f" : "#9ec75b", "", 0, 14);
          dot(cx + (random ? random() * 24 - 12 : 6), cy + 4, 5, "#ed6439", ink, 1);
        }
      } else support(x, y, w, h, p.kind === "left" || p.rigidity === 8);
    });
  }
  if (bottom > bank) {
    rect(left, riverbed, width, Math.max(0, bottom - riverbed), ink);
    channel(near, far, riverbed);
    if (path) channel(path.creek.left, path.creek.right, path.creek.floor);
    platform(Math.min(left - 10, near - 10), bank, Math.max(10, near - left + 10), 120);
    const end = path?.creek.left ?? Math.max(right + 10, far + 10);
    platform(far, bank, end - far, 120);
    if (path) {
      const x = path.creek.right;
      platform(x, bank, Math.max(10, right + 10 - x), 120);
      for (const b of path.solids) {
        if (b.kind === "log")
          drawItem(c, b.x + b.width / 2, b.bottom, b.width, b.bottom - b.y, "log");
        else platform(b.x, b.y, b.width, b.bottom - b.y);
      }
    }
  }
  if (layered) {
    const [gates, deck, flume] = ledges;
    support(gates.x, gates.y, gates.width, terrain.base - gates.y);
    const random = texture(flume.x, flume.y);
    const windows = random ? 2 + Math.floor(random() * 2) : 3;
    const tower = flume.x + flume.width - (random ? windows * 36 + 14 : 91);
    const towerHeight = random ? 64 + Math.round(random() * 28) : 66;
    support(tower, flume.y - towerHeight, windows * 36 + 14, terrain.base - flume.y + towerHeight);
    for (let i = 0; i < windows; i++)
      rect(tower + 12 + i * 36, flume.y - towerHeight + 14, 26, towerHeight - 26, "#ffdc86", 12, ink, 3);
    for (const p of [flume, deck]) {
      const floor = p === flume ? deck : gates;
      for (const x of [p.x, p.x + p.width - 64]) support(x, p.y, 64, floor.y - p.y);
    }
    // Fit rotating blades between the generated steps, clear of the flag.
    const room = Math.min(deck.y - flume.y, gates.y - deck.y);
    const wheel = random ? room * (1.58 + random() * 0.26) : 122;
    drawMachine(c, flume.x + (random ? wheel / 2 : 44), deck.y + (random ? wheel / 2 : 55), wheel, 0, time / 1000);
    for (const p of ledges) platform(p.x, p.y, p.width, 24, true);
  }
  for (const p of shelves) {
    if (p.y + 48 < top || p.y > bottom || !visible(p.x, p.width)) continue;
    if (terrain.generation >= 7 && p.kind === "viaduct" &&
        p.bearings.some(b => b.foot === "bank" || b.foot === "bed")) {
      // Span both lower arch heads and the overhang with a single riveted
      // face inside the 48-unit slab. Only the walkable lip catches light.
      const { x, y, width } = p;
      rect(x + 1, y + 16, width - 2, 31, grad(y + 22, y + 47, "#1d394a", "#416373", "#243e4d"), 3, ink, 2);
      rect(x + 2, y + 41, width - 4, 5, "#193342", 1);
      const random = texture(x, y);
      const panels = random ? Math.round(width / (65 + random() * 18)) : 8;
      for (let i = 0; i <= panels; i++) {
        const joint = x + 9 + i * (width - 18) / panels;
        rect(joint - 6, y + 23, 12, 18, "#4c6d76", 1, ink, 1.5);
        for (const dy of [28, 36]) dot(joint, y + dy, 1.8, brass, ink, 1);
      }
    }
    if (p.kind === "balcony") {
      const { x, y, width } = p;
      const timber = p.rigidity === 8;
      const post = p.bearings[0].x;
      rect(x, y, width, 12, timber ? "#a96745" : "#5e8296", 3, ink, 2);
      line(timber ? "#ffd497" : "#b7edf3", 3, x + 3, y + 2, x + width - 3, y + 2);
      for (const edge of [x + 6, x + width - 6]) {
        line(ink, 4, edge, y + 10, post, y + 18);
        dot(edge, y + 7, 2, brass, ink, 1);
      }
    } else if (p.kind === "pine") drawItem(c, p.x + p.width / 2, p.y + 38, p.width, 38, "log");
    else platform(p.x, p.y, p.width, 22, true);
  }
  // Chalk at the foot, a matching notch below the unbroken walkable edge.
  // These belong to the masonry, behind every prop, line and racer.
  for (const cap of shelves) {
    if (cap.kind !== "mill" && cap.kind !== "viaduct") continue;
    if (!visible(cap.x, cap.width) || cap.y > bottom) continue;
    for (const bearing of cap.bearings) {
      const y = bearing.foot === "bed" ? bank : bearing.floor;
      if (y < top) continue;
      for (const x of Object.values(millGrips(terrain, y))) {
        for (const [color, weight] of [[ink, 8], [ivory, 4]] as const) {
          line(color, weight, x - 8, y - 15, x - 2, y - 31);
          line(color, weight, x + 2, y - 15, x + 8, y - 31);
          line(color, weight, x - 9, cap.y + 10, x, cap.y + 18, x + 9, cap.y + 10);
        }
      }
    }
  }
  c.restore();
}
