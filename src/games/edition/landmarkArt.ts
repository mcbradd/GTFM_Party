import { brass, brush, type Canvas, ink, ivory, paper } from "../../chibinauts/art/brush";
import type { EcologyNode } from "./ecology.ts";
import type { Feature } from "./landform.ts";
import type { Season } from "./landscapeSky.ts";
import { rangeFor } from "./random.ts";

export type Landmark = Feature & Partial<EcologyNode>;
type Point = { x: number; y: number };

function tree(c: Canvas, n: Landmark, p: Season, rand: ReturnType<typeof rangeFor>) {
  const { line, path, dot, grad } = brush(c);
  const { height: h, width: w } = n;
  const bark = (n.burn ?? 0) > 124 ? "#4c3440" : "#a96342";
  const base = n.frost ? "#53b8cf" : (n.burn ?? 0) > 146 ? "#794043" : p.leaf;
  const light = n.frost ? ivory : (n.burn ?? 0) > 146 ? "#f38932" : p.light;
  const trunk = Math.min(w * 0.34, 24);
  const crown = Math.min(w * 0.47, h * 0.32);
  const pine = rand(0, 1);
  line(ink, trunk + 4, 0, -trunk / 2 - 2, 0, -h + crown);
  line(bark, trunk, 0, -trunk / 2, 0, -h + crown);
  line("#ffe1a281", 3, -trunk * 0.26, -13, -trunk * 0.26, -h + crown);
  path("M-8 -26Q-10 -7 -19 -2H20L9 -16Z", bark, ink, 2.5);
  path("M-6 -26L8 -26L8 -7L2 -13L-1 -6L-5 -15L-8 -10Z", bark);
  for (let y = -33, side = rand(0, 1) ? 1 : -1; y > -h + crown; y -= rand(29, 42), side *= -1) {
    const x = side * w * 0.31;
    line(ink, 11, 0, y, x, y - 13, x + side * 3, y - 20);
    line(bark, 6, 0, y, x, y - 13, x + side * 3, y - 20);
    line("#efbd78", 2, 0, y - 3, x - side * 2, y - 14);
    dot(0, y + 4, 3.8, "#683a39", "#ffce89", 1.5, 5);
    if (y > -h + 2 * crown) {
      c.save();
      c.translate(x, y - 20);
      c.scale(side * Math.min(1, w / 100), Math.min(1, w / 100));
      path("M-3 0Q-19 -14 -11 -20Q-5 -28 6 -21Q17 -23 17 -14Q26 -7 19 1Q8 8 -3 0Z", base, ink, 2);
      path("M-9 -10Q-12 -19 -4 -20Q1 -21 6 -16Q12 -20 13 -14Q1 -8 -9 -10Z", light);
      c.restore();
    }
  }
  const pineRows = pine ? Math.max(2, Math.round(((h * 0.43) / crown) * 1.7)) : 1;
  for (let i = pineRows - 1; i > 0; i--) {
    c.save();
    c.translate(0, -h + i * crown * 0.52);
    const radius = crown * (0.79 + (i / pineRows) * 0.22);
    c.scale(radius / 44, radius / 44);
    path(
      "M-44 51Q-19 30 -11 5Q0 -3 10 5Q20 31 44 51L27 50L34 60L14 55L8 64L-6 58L-29 61L-24 52Z",
      grad(0, 61, light, base),
      ink,
      3,
    );
    path("M-36 48Q-15 27 -10 6Q0 -3 9 6L28 38L6 27L-1 34L-6 24Z", light);
    path("M-19 43L-17 48M2 39L0 46M18 41L20 46", "", `${ink}82`, 2.5);
    for (let j = 0; j < 5; j++) {
      const x = rand(-22, 22),
        y = rand(26, 49);
      dot(x, y, rand(2, 4), j > 2 ? light : "#fff6aeab");
    }
    c.restore();
  }
  // The one-way treetop has the full width of the crown. Carry the
  // foliage right up to both corners so a racer never lands in empty air.
  c.save();
  c.translate(0, -h);
  c.scale(w / 100, crown / 40);
  path(
    pine
      ? "M-45 1.5H45Q51 1.5 47 11L31 24L46 40L26 39L31 50L14 46L5 56L-7 49L-28 55L-24 42L-45 38L-33 23Q-53 12 -45 1.5Z"
      : "M-43 1.5H43Q54 4 44 24Q52 43 41 51Q37 66 17 60Q0 75 -15 64Q-38 68 -42 51Q-54 42 -44 28Q-54 9 -43 1.5Z",
    grad(0, 49, light, base),
    ink,
    3,
  );
  path("M-42 6H40Q36 12 22 11Q2 5 -13 14Q-30 8 -42 12Z", light);
  line(ivory, 1.8, -38, 5, 16, 5);
  path("M-33 37Q-22 44 -11 36Q3 44 13 36Q23 41 30 34", "", `${ink}44`, 3);
  for (const x of [-26, -21, 10, 28]) dot(x, rand(22, 32), rand(2, 4), "#fff9bd98");
  for (const x of [-34, -14, 4, 23, 36]) line(`${ink}54`, 2, x, 14, x + 3, 17, x + 6, 12);
  c.restore();
}

function building(
  c: Canvas,
  n: Landmark,
  p: Season,
  rand: ReturnType<typeof rangeFor>,
  inside: boolean,
) {
  const { rect, dot, line, grad } = brush(c);
  const { height: h, width: w } = n;
  const style = rand(0, 2);
  const trim = n.frost
    ? "#aef6ff"
    : (n.burn ?? 0) > 158
      ? "#6f3c3c"
      : ["#cc4b37", "#23768b", "#825078"][style];
  const wall = style === 1 ? "#afcfca" : style === 2 ? "#e0b3ac" : "#efc487";
  const pane = n.lit ? "#fff8a2" : grad(-h, 0, "#4889a4", "#243f62");
  const half = w / 2;
  const columns = w < 140 ? 3 : 4;
  const cell = (w - 26) / columns;
  const floors = Math.max(2, Math.round((h - 16) / 60));
  const pitch = (h - 16) / floors;
  rect(-half + 4, -h + 7, w - 8, h - 7, grad(-h, 0, wall, p.rock), 3, ink, 3);
  if (inside) {
    rect(-half + 7, -h + 10, w - 14, h - 10, grad(-h, 0, "#15324b", "#452946"));
    c.save();
    c.globalAlpha *= 0.2;
  }
  for (let i = 0; i < floors; i++) {
    const y = -i * pitch;
    const sill = y - pitch * 0.2;
    for (let j = 0; j < columns; j++) {
      const x = (j - (columns - 1) / 2) * cell;
      if (i === 0 && Math.abs(x) < cell * 0.9) continue;
      rect(
        x - cell * 0.32,
        sill - pitch * 0.54,
        cell * 0.64,
        pitch * 0.54,
        pane,
        style === 1 ? 4 : 10,
        ink,
        3,
      );
      rect(x - cell * 0.25, sill - pitch * 0.46, cell * 0.2, pitch * 0.21, "#fff4c8cb", 2);
      line(ink, 2, x - cell * 0.3, sill - pitch * 0.29, x + cell * 0.3, sill - pitch * 0.29);
      line(ink, 2, x, sill - pitch * 0.5, x, sill);
      rect(x - cell * 0.41, sill - 1, cell * 0.82, 5, paper, 2, ink, 1.5);
    }
    if (i === 0) {
      rect(-19, -44, 38, 44, trim, 5, ink, 3);
      rect(-14, -40, 28, 40, ink, 4);
      rect(-10, -35, 20, 35, "#753f39", 3);
      dot(4, -13, 2.6, brass);
      dot(0, -26, 5, paper, ink, 2);
      for (let k = -3; k <= 3; k++) rect(k * 8 - 4, -49, 8, 13, k % 2 ? trim : ivory, 2, ink, 1);
    } else {
      rect(-half + 3, y - 4, w - 6, 8, trim, 2, ink, 2);
      line(paper, 1.8, -half + 6, y - 2, half - 6, y - 2);
    }
  }
  if (inside) c.restore();
  for (const x of [-half + 7, half - 7]) {
    rect(x - 5, -h + 9, 10, h - 11, trim, 3, ink, 2);
    for (let y = -13; y > -h + 21; y -= 27) rect(x - 6, y, 12, 4, paper, 2, ink, 1.5);
  }
  rect(-half + 1.5, -h + 1.5, w - 3, 15, trim, 3, ink, 3);
  rect(-half + 4, -h + 3, w - 8, 4, n.frost ? "#acffff" : paper, 1);
  for (let x = -half + 10; x < half - 6; x += 12) dot(x, -h + 12, 1.8, brass);
}

function effects(c: Canvas, n: Landmark, t: number, rand: ReturnType<typeof rangeFor>) {
  const {
    height: h,
    width: w,
    ruined,
    burn,
    blast,
    frost,
    wet,
    spray,
    sprayedFrom,
    bloom,
    lit,
    coating,
  } = n;
  const { star, line, dot, path } = brush(c);
  if (lit || bloom) {
    for (let j = 0; j < 9; j++) {
      const x = rand(-w / 2, w / 2),
        y = rand(-h, -h / 2);
      if (lit) star(x, y, 5 + 2 * Math.sin(j + t * 0.005), "#fffba6");
      if (bloom) {
        for (const a of [0, 1.57, 3.14, 4.71])
          dot(x + 4 * Math.cos(a), y + 4 * Math.sin(a), 3.5, "#ffafbd");
        dot(x, y, 3, brass);
      }
    }
  }
  if (coating || wet || frost) {
    const color = frost
      ? "#d8ffff"
      : wet
        ? "#56dfff"
        : coating === "oily"
          ? "#292337"
          : coating === "muddy"
            ? "#704432"
            : "#e8ed88";
    const y = ruined ? -9 : -h + (n.kind === "tree" ? 24 : 3);
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * w * 0.16;
      const length = rand(8, 26);
      if (frost) {
        c.save();
        c.translate(x, y);
        path("M-6 0L0 31L5 0Z", color, "#539ad1");
        c.restore();
      } else {
        const top = y + (wet ? (t / 9 + length * 7) % h : 0);
        line(color, 5, x, top, x, top + length);
        dot(x, top + length, 4, color);
      }
    }
  }
  if (spray && sprayedFrom) {
    const x = sprayedFrom.x - n.x,
      y = sprayedFrom.y - n.y;
    line("#3eacff", 6, x, y, 0, -h / 2);
    line("#cbffff", 3, x, y, 0, -h / 2);
    for (let j = 0; j < 8; j++) dot(rand(-23, 23), -h / 2 + rand(-16, 16), rand(2, 6), "#b2faff");
  }
  if (burn && !ruined) {
    const scale = Math.min(1, 0.35 + burn / 85);
    for (let j = 0; j < 8; j++) {
      const x = rand(-w * 0.38, w * 0.38);
      const y = -rand(0.35 * h, h);
      const phase = t / 122 + j * 7;
      const rise = (phase * 15) % 84;
      dot(x + rise * 0.27, y - rise, 8 + rise * 0.09, "#3c314363");
      star(x + 8, y - rise, 3, "#fff295");
      c.save();
      c.translate(x, y + 15);
      c.scale(scale, scale * (1 + 0.2 * Math.sin(phase)));
      path(
        "M0 0Q-23 -3 -15 -32L-8 -24Q-11 -39 2 -57Q2 -40 12 -29L17 -34Q24 1 0 0Z",
        "#f14720",
        "#893522",
      );
      path("M0 -3Q-12 -6 -7 -22L-3 -18L1 -36Q18 -9 0 -3Z", "#ffdc44");
      c.restore();
    }
  }
  if (blast) {
    const radius = 28 + (36 - blast) * 3;
    c.save();
    c.globalAlpha *= Math.min(1, blast / 15);
    dot(0, -h / 2, radius, "#ff993559", "#fff8be", 5);
    star(0, -h / 2, radius, brass);
    for (let i = 0; i < 11; i++)
      dot(radius * Math.cos(i * 3), radius * Math.sin(i * 3) - h / 2, 7, i % 2 ? ivory : "#f05625");
    c.restore();
  }
}

export function landmark(
  c: Canvas,
  n: Landmark,
  p: Season,
  seed: number,
  t: number,
  racers: readonly Point[],
) {
  const { x, y, width: w, height: h } = n;
  const rand = rangeFor(seed, 910 + n.id);
  c.save();
  c.translate(x, y);
  const { rect, dot, line } = brush(c);
  dot(0, 0, w / 2, "#1c1d2a6f", "", 0, 4);
  if (n.ruined) {
    for (let i = 0; i < 9; i++) {
      const x = rand(-w * 0.44, w * 0.44);
      const size = rand(7, 17);
      if (n.kind === "building") rect(x - size * 0.5, -size, size, size, "#786067", 2, ink, 2);
      else line("#633937", 5, x, -1, x + rand(-9, 9), -size);
    }
  } else {
    const inside = racers.some(
      (r) => Math.abs(r.x - x) < w / 2 + 18 && r.y + 23 > y - h && r.y - 31 < y,
    );
    c.save();
    if (n.shake && t) c.translate(1.8 * Math.sin(t * 0.065), 0);
    if (n.kind === "tree") tree(c, n, p, rand);
    else building(c, n, p, rand, inside);
    c.restore();
  }
  effects(c, n, t, rangeFor(seed, 960 + n.id));
  c.restore();
}
