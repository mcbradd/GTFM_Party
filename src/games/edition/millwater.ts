import { bank, gap, type Point, riverbed, stepOut, water } from "./river";
import type { generateTerrain } from "./terrain";

export const names = ["Pip", "Tack", "Pearl", "Quill", "Snip", "Mallow"];
export const pressColors = ["#ad3326", "#214fa7", "#006661", "#802d77", "#37611c", "#9f4112"];
const enamel = ["#ff6444", "#66adff", "#6ae5ca", "#e385d9", "#a7d850", "#ffb46a"];
const ink = "#162d38",
  paper = "#fff1cd",
  brass = "#f5ba4e";
type Pen = CanvasRenderingContext2D;
function tools(c: Pen) {
  function rect(x: number, y: number, w: number, h: number, r: number, color: string, border = 0) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(color, border);
  }
  function paint(color: string | CanvasGradient, border: number) {
    c.fillStyle = color;
    c.fill();
    if (border) {
      c.strokeStyle = ink;
      c.lineWidth = border;
      c.stroke();
    }
  }
  function disc(x: number, y: number, r: number, color: string | CanvasGradient, border = 0) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    paint(color, border);
  }
  function shape(color: string, border: number, ...pairs: number[]) {
    c.beginPath();
    c.moveTo(pairs[0], pairs[1]);
    for (let i = 2; i < pairs.length; i += 2) c.lineTo(pairs[i], pairs[i + 1]);
    c.closePath();
    paint(color, border);
  }
  return { rect, disc, shape };
}

// Draw around the existing physics center. Soles stay at +24 in every costume.
export function courier(
  c: Pen,
  i: number,
  p: Point,
  dir: number,
  stride = 0,
  wet = 0,
  holding = false,
) {
  const { rect, disc, shape } = tools(c),
    coat = enamel[i],
    dark = pressColors[i];
  c.save();
  c.translate(p.x, p.y);
  c.scale(dir, 1);
  c.lineJoin = "round";
  for (const sign of [-1, 1]) {
    const x = sign * (6 + stride);
    rect(x - 5, 14, 11, 9, 3, coat, 2);
    rect(x - 5, 20, 12, 4, 2, ink);
  }
  if (i === 1) shape(coat, 2, -13, 10, -26, 6, -19, -25 + wet * 6, -12, -8);
  if (i === 4) shape(coat, 2, -6, 1, -29, 3 + stride + wet * 5, -21, 8, -25, 16 - stride, -6, 12);
  rect(-16, 0, 12, 15, 3, "#ae673c", 2);
  rect(-15, 1, 9, 5, 1, paper, 1);
  rect(-10, 0, 21, 17, 5, dark, 2);
  rect(-7, 2, 15, 12, 3, paper);
  rect(-5, 7, 11, 6, 1, brass, 1);
  shape(ink, 0, -5, 7, 1, 10, 6, 7, 1, 12);
  rect(-13, -3, 27, 8, 4, coat, 2);
  for (const sign of [-1, 1]) {
    const x = sign * 12,
      y = sign === 1 && holding ? 4 : 10 + stride * sign;
    disc(x, y, 5, coat, 2);
    rect(x - 3, y - 2, 6, 2, 1, paper);
  }
  c.translate(0, Math.abs(stride) * -0.25);
  if (i === 0)
    for (const sign of [-1, 1]) {
      c.save();
      c.translate(sign * 6, -20);
      c.rotate(sign * (0.48 - wet * 0.41));
      rect(-3, -14, 7, 17, 4, coat, 2);
      if (sign < 0) rect(-3, -10, 7, 3, 1, paper);
      c.restore();
    }
  if (i === 3) {
    c.save();
    c.translate(0, -21);
    c.rotate(-wet * 0.85);
    shape(coat, 2, 0, 2, -15, -7, -18, -15, -4, -12, 3, -5);
    disc(-10, -9, 3, paper);
    c.restore();
  }
  rect(-16, -25, 34, 27, i === 2 ? 14 : 11, coat, 2.5);
  rect(-12, -20, 29, 20, 10, ink);
  rect(-10, -18, 25, 16, 8, ["#ffcc9d", "#b97950", "#ffdeb9", "#a46345", "#e7ac78", "#c68962"][i]);
  for (const x of [0, 10]) {
    rect(x - 1.6, -12, 3.2, 6, 2, ink);
    disc(x - 0.5, -10.5, 0.85, paper);
  }
  rect(-9, -17, 7, 3, 2, "#ffffffaa");
  disc(-14, -9, 4, dark, 1.5);
  if (i === 2) {
    disc(-15, -9, 5, brass, 2);
    disc(-15, -9, 2, ink);
    if (wet) disc(10, -15 + 9 * (1 - wet), 2, "#b5fbff");
  }
  if (i === 1 && wet > 0.3) shape(coat, 1, -15, -18, -3, -8, 5, -16);
  if (i === 3) {
    c.beginPath();
    c.arc(-9, -28, 4, 0, Math.PI * 1.7);
    c.strokeStyle = dark;
    c.lineWidth = 2;
    c.stroke();
  }
  if (i === 2 && wet > 0.6) disc(10, -7, 5, coat, 2);
  if (i === 5)
    shape(
      coat,
      2,
      -18,
      -16,
      -13,
      -24,
      1,
      -26,
      4,
      -22,
      9,
      -26,
      16,
      -22,
      23,
      -17 + wet * 13,
      0,
      -15 + wet * 10,
    );
  if (wet) for (const s of [-1, 1]) disc(s * 21, -22 + wet * 11, 2, "#b5fbff", 1);
  c.restore();
}
export function portrait(i: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const c = canvas.getContext("2d")!;
  c.scale(2, 2);
  courier(c, i, { x: 32, y: 38 }, 1, 2);
  return canvas.toDataURL();
}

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
  const horizon = Math.floor(-f / a);
  const bottom = Math.max(720, Math.ceil((c.canvas.height - f) / a));
  const { rect, disc, shape } = tools(c),
    width = right - left;
  const sky = c.createLinearGradient(0, 0, 0, bank);
  const top = ["#23385c", "#34486e", "#4d5a80", "#706991", "#9c8198", "#d09187"][round];
  sky.addColorStop(0, top);
  sky.addColorStop(0.72, ["#938aa3", "#bd96a1", "#dca192", "#ffb388", "#ffc489", "#ffdc97"][round]);
  sky.addColorStop(1, paper);
  c.fillStyle = sky;
  c.fillRect(left, horizon, width, bottom - horizon);
  for (let x = left; x < right; x += 43)
    disc(x, 18 + 65 * Math.abs(Math.sin(x)), x % 3 ? 1 : 2, paper);
  disc(708, 72 - round * 6, 24, paper);
  disc(718, 63 - round * 6, 22, sky);
  if (round > 1) disc(315, 249 - round * 18, 46, "#fff0b3");
  for (let k = 0; k < 2; k++) {
    c.save();
    c.translate(travel * planes[3 - k].parallax, 0);
    const color = k ? "#616683" : "#837997";
    for (let j = Math.floor(left / 160) - 1; j <= right / 160 + 1; j++) {
      const x = j * 160 + k * 63,
        y = 160 + 52 * k + 45 * Math.sin(j * 31);
      shape(color, 0, x - 172, bank, x, y, x + 175, bank);
      for (let a = 1; a < 7; a++)
        shape("#ffffff18", 0, x - a * 8, y + a * 9, x - a * 7, y + a * 8, x - a * 21, y + a * 19);
    }
    c.restore();
  }
  c.save();
  c.translate(travel * planes[1].parallax, 0);
  const slate = "#414e68",
    wall = "#64637b";
  for (let j = Math.floor(left / 68); j < right / 68; j++) {
    const x = j * 68,
      y = 246 + 22 * Math.sin(j * 46);
    rect(x, y, 68, bank - y, 0, wall);
    shape(slate, 0, x - 6, y, x + 35, y - 32, x + 74, y);
    for (let a = 0; a < 3; a++) disc(x + 14 + a * 18, y + 13, 4, (j + a) % 3 ? "#ffda91" : slate);
  }
  // Receding mill, behind the playable quay.
  rect(95, 120, 35, 136, 0, slate);
  rect(71, 167, 127, 126, 0, wall);
  shape(slate, 0, 55, 170, 134, 107, 214, 170);
  for (const y of [189, 226])
    for (const x of [91, 124, 157]) {
      disc(x, y, 11, slate);
      disc(x, y, 7, "#ffde99");
      rect(x - 1, y - 8, 2, 16, 0, slate);
    }
  c.save();
  c.translate(212, 227);
  c.rotate(t * 0.00016);
  for (let j = 0; j < 12; j++) {
    c.rotate(Math.PI / 6);
    rect(-3, -74, 6, 74, 1, slate);
    rect(-10, -76, 20, 9, 1, slate);
  }
  c.beginPath();
  c.arc(0, 0, 62, 0, Math.PI * 2);
  c.lineWidth = 9;
  c.strokeStyle = slate;
  c.stroke();
  disc(0, 0, 14, slate);
  disc(0, 0, 6, brass);
  c.restore();
  c.restore();
  rect(left, bank - 28, width, water - bank + 28, 0, "#394861");
  rect(left, water, width, bottom - water, 0, "#294876");
  for (let j = 0; j < 48; j++)
    rect(
      500 - gap / 2 + ((j * 67 + t * 0.034) % gap),
      water + 4 + ((j * 37) % 123),
      10 + (j % 6) * 7,
      3,
      2,
      j % 3 ? "#517fa5" : "#95ccd5",
    );
  for (const x of [left, 500 + gap / 2]) {
    const w = x === left ? 500 - gap / 2 - left : right - x;
    rect(x, bank, w, bottom - bank, 0, "#402f39");
    c.save();
    c.beginPath();
    c.rect(x, bank, w, bottom - bank);
    c.clip();
    for (let row = 0; row < 9; row++)
      for (let a = x - (row % 2) * 60; a < x + w; a += 124) {
        const y = bank + row * 27 + 2;
        rect(a, y, 121, 24, 3, row % 2 ? "#65414a" : "#774d4d");
        rect(a + 13, y + 6, 71, 2, 1, "#a86955");
        disc(a + 110, y + 12, 4, ink);
        disc(a + 109, y + 11, 2, brass);
      }
    rect(x, bank, w, 12, 0, ink);
    rect(x, bank, w, 6, 0, paper);
    c.restore();
  }
  rect(terrain.near, riverbed, gap, 12, 0, ink);
  rect(terrain.near, riverbed, gap, 3, 0, "#80bacc");
  rect(stepOut.x, stepOut.y, stepOut.width, 13, 2, ink);
  rect(stepOut.x, stepOut.y, stepOut.width, 4, 1, paper);
  shape(
    brass,
    0,
    stepOut.x + 9,
    stepOut.y - 12,
    stepOut.x + 25,
    stepOut.y - 21,
    stepOut.x + 25,
    stepOut.y - 3,
  );
  // Recessed machinery travels with its plane. The load-bearing rim and
  // its landing marks stay registered to the physics edge on every device.
  for (const { x, y, width: w, layer } of terrain.ledges.toReversed()) {
    const plane = planes[layer];
    c.save();
    c.translate(x + w / 2 + travel * plane.parallax, y);
    if (layer === 2) {
      c.translate(0, 32);
      c.rotate(-t * 0.00045);
      for (let j = 0; j < 10; j++) {
        c.rotate(Math.PI / 5);
        rect(-3, -32, 6, 32, 1, "#335267");
        rect(-9, -34, 18, 6, 1, "#487488");
      }
      disc(0, 0, 7, brass, 2);
    } else if (layer === 3) {
      for (const dx of [-58, 58]) {
        rect(dx, 6, 10, 123, 1, "#465471");
        rect(dx + 1, 9, 2, 120, 0, "#afbed7");
      }
    } else {
      for (let j = -4; j <= 4; j++) rect(j * 28, 10, 15, bank - y - 10, 1, "#36435a");
    }
    c.restore();
    rect(x, y, w, 14, 3, ink);
    rect(x + 1, y, w - 2, 5, 2, plane.color);
    for (let j = 10; j < w - 6; j += 24) disc(x + j, y + 9, 1.8, plane.color);
    rect(x - 5, y - 19, 92, 20, 5, ink);
    c.fillStyle = plane.color;
    c.font = "bold 12px system-ui";
    c.textAlign = "left";
    c.fillText(layer + "  " + plane.name, x + 3, y - 5);
  }
  c.restore();
}
