import { foundation } from "./foundations";

// Preserve module initialization order.

import { millGrips } from "./airspace";

// Preserve module initialization order.

import { brass, brush, type Canvas, ink, ivory } from "../../chibinauts/art/brush";
import { drawItem } from "../../chibinauts/art/items";
import { drawMachine, drawPlatform, drawSky } from "../../chibinauts/art/world";
import { randomSource } from "../../core/random";
import { rangeFor } from "./random";
import { bank, type generateTerrain } from "./terrain";

export { courier, names, portrait, pressColors } from "./couriers";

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
  const district = seed !== undefined && terrain.generation >= 10;
  // Use waterfront, orchard and industrial palettes from the world art.
  // Keep the mill mechanism and the bright contact markings in every light.
  const light = district ? [0, 1, 3, 4, 5, 6][rangeFor(seed, 256)(0, 5)] : 0;
  // Track the camera center, with enough overscan for the whole crossing.
  // The far settlement drifts more slowly than the physical supports.
  c.save();
  const span = Math.max(width * 1.16, height * 2);
  const progress = Math.max(0, Math.min(1, (left + width / 2) / terrain.mill));
  const altitude = Math.max(
    0,
    Math.min(1, (bank - top - height / 2) / Math.max(1, bank - terrain.base)),
  );
  c.translate(left + (width - span) / 2 + width * 0.16 * (0.5 - progress), top);
  drawSky(c, span, height, light, time / 1000, altitude, seed, district);
  c.restore();

  const { rect, grad, line, dot } = brush(c);
  const visible = (x: number, w: number) => x < right && x + w > left;
  // Start a local stream at each landmark. Skipping offscreen scenery
  // or looking from another seat must never change the visible details.
  function texture(x: number, y: number) {
    if (seed === undefined) return;
    return randomSource(
      Math.imul(seed + 19, 2654435761) ^ Math.imul(2 * x, 0x45d9f3b) ^ Math.imul(2 * y, 0x1b873593),
    );
  }
  // Only the land below the walkable cap is cut away. Use the physical
  // shore as the origin, since the camera crops both outside banks.
  function retainingWall(x: number, w: number, h: number, anchor: number) {
    if (!visible(x, w)) return;
    const random = texture(anchor, riverbed);
    if (!random) return;
    const material = Math.floor(random() * 3);
    const timber = material === 1;
    const warm = timber || light === 1 || light === 3 || light === 4;
    const y = bank + 14,
      floor = bank + h;
    const face = warm
      ? grad(y, floor, "#c87c4f", "#87533f", "#453b40")
      : grad(y, floor, "#7495a6", "#446278", "#24384c");
    rect(x, y, w, floor - y, face, 3, ink, 3);
    c.save();
    c.beginPath();
    c.rect(x + 2, y, w - 4, floor - y - 2);
    c.clip();
    const pitch = Math.round(110 + random() * 53);
    // Include the parts of adjacent posts that straddle the viewport.
    const first = anchor + Math.floor((Math.max(x, left) - anchor - 18) / pitch) * pitch;
    const end = Math.min(right, x + w) + 18;
    const course = timber ? 19 : 24;
    for (let row = y, i = 0; row < floor; row += course, i++) {
      line("#192833a8", 2, x, row, x + w, row);
      line("#fff4ca52", 1, x, row + 2, x + w, row + 2);
      if (!timber) {
        const block = pitch / 2;
        for (let at = first - ((i % 2) * block) / 2; at < end; at += block) {
          const mottled = texture(at, row);
          line("#152d3d80", 2, at, row, at, row + course);
          if (mottled && mottled() < 0.4)
            rect(at + 1, row + 3, block - 2, course - 4, "#102f4433", 3);
        }
      }
    }
    for (let at = first; at < end; at += pitch) {
      const bay = texture(at, y);
      const opening = bay ? bay() : 0;
      if (material === 0 && opening > 0.18) {
        // Blind arches with iron grilles, never holes in the solid bank.
        const cx = at + pitch / 2;
        const radius = pitch * (0.2 + opening * 0.16);
        const spring = y + 22 + radius;
        c.beginPath();
        c.moveTo(cx - radius, floor);
        c.arc(cx, spring, radius, Math.PI, Math.PI * 2);
        c.lineTo(cx + radius, floor);
        c.fillStyle = grad(spring - radius, floor, ink, "#315066");
        c.fill();
        c.lineWidth = 15;
        c.strokeStyle = ink;
        c.stroke();
        c.lineWidth = 10;
        c.strokeStyle = warm ? "#d49564" : "#85a5b4";
        c.stroke();
        rect(cx - 8, y + 12, 16, 19, warm ? "#f1b673" : "#adbfbe", 3, ink, 2);
        const bars = radius > 38 ? 3 : 2;
        for (let i = 1 - bars; i < bars; i++) {
          const dx = (radius * i) / bars;
          line(
            "#718890",
            4,
            cx + dx,
            spring - Math.sqrt(radius ** 2 - dx ** 2) + 6,
            cx + dx,
            floor,
          );
        }
      } else if (timber) {
        const [from, to] = opening < 0.5 ? [floor, y] : [y, floor];
        line(ink, 17, at, from, at + pitch, to);
        line("#b6774a", 12, at, from, at + pitch, to);
        rect(at - 8, y, 16, h, "#77432f", 2, ink, 2);
        for (const row of [y + 15, floor - 17]) dot(at, row, 4, brass, ink, 2);
      } else {
        rect(at - 12, y, 24, h, face, 2, ink, 2);
        for (let row = y + 13; row < floor; row += 41)
          rect(at - 15, row, 30, 8, "#335260", 2, ink, 2);
      }
    }
    rect(x, water - 10, w, floor - water + 10, grad(water - 10, floor, "#164a5800", "#123343b8"));
    c.restore();
  }
  function platform(x: number, y: number, w: number, h: number, oneWay = false) {
    const anchor = y === bank && x < near ? near : x;
    const random = texture(anchor, y);
    const joints = random
      ? { pitch: 19 + Math.floor(random() * 13), phase: random() * 30 }
      : undefined;
    const shore = district && y === bank;
    if (shore) retainingWall(x, w, h, anchor);
    drawPlatform(c, x, y, w, shore ? 16 : h, light, oneWay, joints);
  }
  function channel(x: number, end: number, floor: number) {
    if (!visible(x, end - x)) return;
    rect(x, bank, end - x, water - bank, "#39627488");
    rect(x, water, end - x, floor - water, grad(water, floor, "#36b4bed9", "#23647ee6"));
    line("#baffef", 4, x, water, end, water);
    const random = texture(x, water);
    const count = random ? Math.round(((end - x) * (floor - water)) / 350) : 38;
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
  // The web is recessed behind runners. Keep both outer rails at the
  // limits of the solid footprint seen by aircraft and lines. The muted
  // foot and braces carry the load to this bearing's actual floor.
  function trestle(x: number, y: number, w: number, h: number, timber: boolean) {
    if (!visible(x, w) || y + h < top || y > bottom) return;
    const random = texture(x, y);
    if (!random) return support(x, y, w, h, timber);
    const rail = Math.min(w / 6, 9 + random() * 7);
    const foot = 16 + random() * 15;
    const panels = Math.max(2, Math.round(h / (102 + random() * 72)));
    const left = x + rail / 2;
    const right = x + w - rail / 2;
    const floor = y + h;
    const frame = timber ? "#805b49" : "#42697a";
    const edge = timber ? "#c49970" : "#97b9b9";
    const pattern = random();
    const arched = !timber && pattern < 0.5;
    const reversed = random() < 0.5;
    rect(x, y, w, h, timber ? "#85533d18" : "#245b7218");
    if (arched) {
      const crown = y + 42;
      const drop = (h - 42) * (0.4 + random() * 0.35);
      c.beginPath();
      c.ellipse(x + w / 2, crown + drop, (w - rail) / 2, drop, 0, Math.PI, 2 * Math.PI);
      c.lineWidth = 12;
      c.strokeStyle = frame;
      c.stroke();
      c.lineWidth = 2;
      c.strokeStyle = edge;
      c.stroke();
      line(frame, 7, left, crown, x + w / 2, crown + drop, right, crown);
      dot(x + w / 2, crown + drop, 5, brass, frame, 2);
    } else {
      for (let i = 0; i < panels; i++) {
        const top = y + (i * (h - foot)) / panels;
        const bottom = y + ((i + 1) * (h - foot)) / panels;
        const [from, to] = (i % 2 === 0) === reversed ? [left, right] : [right, left];
        line(frame, 7, from, top, to, bottom);
        line(edge, 1.5, from, top - 2, to, bottom - 2);
        if (pattern > 0.7) line(frame, 6, to, top, from, bottom);
      }
    }
    for (const at of [left, right]) {
      rect(at - rail / 2, y, rail, h, frame, 1, ink, 1.5);
      line(edge, 2, at - rail / 4, y, at - rail / 4, floor - 3);
      for (let i = 1; i < panels; i++) {
        const joint = y + (i * (h - foot)) / panels;
        rect(at - rail / 2, joint - 6, rail, 12, frame, 2, ink, 1.5);
        dot(at, joint, 2, brass);
      }
      rect(at === left ? x : x + w - rail * 2, floor - foot, rail * 2, foot, frame, 2, ink, 2);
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
      } else {
        const timber = p.kind === "left" || p.rigidity === 8;
        if (district && h >= 130 && (timber || p.kind === "crag" || p.kind === "stones"))
          trestle(x, y, w, h, timber);
        else support(x, y, w, h, timber);
      }
    });
  }
  if (bottom > bank) {
    rect(left, riverbed, width, Math.max(0, bottom - riverbed), ink);
    channel(near, far, riverbed);
    for (const step of terrain.shoals) {
      if (!visible(step.x, step.width)) continue;
      rect(step.x, step.y, step.width, step.bottom - step.y, "#195467db", 2, "#113c52", 1);
      line("#7ed6ca", 2, step.x, step.y, step.x + step.width, step.y);
    }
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
    const { house, wheel } = terrain;
    support(house.x, house.y, house.width, house.height);
    for (let i = 0; i < house.windows; i++)
      rect(house.x + 12 + i * 36, house.y + 14, 26, flume.y - house.y - 26, "#ffdc86", 12, ink, 3);
    for (const p of [flume, deck]) {
      const floor = p === flume ? deck : gates;
      for (const x of [p.x, p.x + p.width - 64]) support(x, p.y, 64, floor.y - p.y);
    }
    drawMachine(c, wheel.x, wheel.bottom, wheel.size, 0, time / 1000);
    for (const p of ledges) platform(p.x, p.y, p.width, 24, true);
  }
  for (const p of shelves) {
    if (p.y + 48 < top || p.y > bottom || !visible(p.x, p.width)) continue;
    if (
      terrain.generation >= 7 &&
      p.kind === "viaduct" &&
      p.bearings.some((b) => b.foot === "bank" || b.foot === "bed")
    ) {
      // Span both lower arch heads and the overhang with a single riveted
      // face inside the 48-unit slab. Only the walkable lip catches light.
      const { x, y, width } = p;
      rect(
        x + 1,
        y + 16,
        width - 2,
        31,
        grad(y + 22, y + 47, "#1d394a", "#416373", "#243e4d"),
        3,
        ink,
        2,
      );
      rect(x + 2, y + 41, width - 4, 5, "#193342", 1);
      const random = texture(x, y);
      const panels = random ? Math.round(width / (65 + random() * 18)) : 8;
      for (let i = 0; i <= panels; i++) {
        const joint = x + 9 + (i * (width - 18)) / panels;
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
        for (const [color, weight] of [
          [ink, 8],
          [ivory, 4],
        ] as const) {
          line(color, weight, x - 8, y - 15, x - 2, y - 31);
          line(color, weight, x + 2, y - 15, x + 8, y - 31);
          line(color, weight, x - 9, cap.y + 10, x, cap.y + 18, x + 9, cap.y + 10);
        }
      }
    }
  }
  c.restore();
}
