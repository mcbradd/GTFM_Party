import { brush, type Canvas, ivory } from "../../chibinauts/art/brush";
import type { Landscape } from "./landform.ts";
import { rangeFor } from "./random.ts";

// Separate the distance palette from the contact marks and the six seat colours.
const seasons = [
  {
    sky: "#216498",
    air: "#6fcedf",
    haze: "#ffe5a9",
    far: "#7faabd",
    near: "#4e8794",
    grass: "#8ecc57",
    leaf: "#4da571",
    light: "#badd65",
    rock: "#a87756",
    shadow: "#5b4250",
  },
  {
    sky: "#412c68",
    air: "#c57996",
    haze: "#ffce72",
    far: "#b56e77",
    near: "#764f74",
    grass: "#ffb545",
    leaf: "#d24c48",
    light: "#ff9f44",
    rock: "#c06b4f",
    shadow: "#552e49",
  },
  {
    sky: "#152555",
    air: "#226298",
    haze: "#94efd5",
    far: "#337c9b",
    near: "#255177",
    grass: "#7cede1",
    leaf: "#258592",
    light: "#76dfbf",
    rock: "#61769a",
    shadow: "#25284a",
  },
  {
    sky: "#376394",
    air: "#96c6e4",
    haze: "#fff6e1",
    far: "#92aecb",
    near: "#607d9c",
    grass: "#edfafa",
    leaf: "#418185",
    light: "#d7f7ff",
    rock: "#8f9cae",
    shadow: "#42445b",
  },
  {
    sky: "#3860a1",
    air: "#b69ddd",
    haze: "#ffcfc5",
    far: "#ad8fb0",
    near: "#796e9d",
    grass: "#f6aeaa",
    leaf: "#d46192",
    light: "#ffb1b5",
    rock: "#ab766a",
    shadow: "#554162",
  },
  {
    sky: "#19778c",
    air: "#63d6ce",
    haze: "#ffefa3",
    far: "#91b9a4",
    near: "#4d9384",
    grass: "#b8d751",
    leaf: "#439f61",
    light: "#c5df54",
    rock: "#bb844e",
    shadow: "#6a4141",
  },
];

export type Season = (typeof seasons)[number];
export const season = (seed: number) => seasons[rangeFor(seed, 811)(0, seasons.length - 1)];

function panorama(seed: number) {
  const layer = document.createElement("canvas");
  layer.width = 2250;
  layer.height = 1200;
  const c = layer.getContext("2d");
  if (!c) throw Error("Cannot draw landscape background");
  c.scale(1.5, 1.5);
  const { sky, air, haze, far, near } = season(seed);
  const rand = rangeFor(seed, 812);
  const { rect, dot, path, line, grad, star } = brush(c);
  rect(0, 0, 1500, 800, grad(0, 490, sky, air, haze));
  for (let i = 0; i < 180; i++) star(rand(0, 1500), rand(0, 345), rand(1, 4), "#fffcec8c");
  // A paper-cut planet with two eclipsed rings. Give distant silhouettes
  // an atmospheric wash, so none can be mistaken for a landing.
  c.save();
  c.translate(rand(420, 1080), rand(227, 338));
  c.rotate(rand(-42, 36) / 100);
  const scale = rand(68, 120) / 100;
  c.scale(scale, scale);
  dot(0, 0, 125, "#fffdd91a");
  dot(0, 0, 107, "#fffdd92b");
  dot(0, 0, 88, grad(-88, 88, "#fffedd", "#ffdfa3"));
  dot(-37, -37, 16, "#f4ad7744");
  dot(-8, -55, 7, "#f4ad7755");
  dot(40, 40, 22, "#f4ad773b");
  path(
    "M-87 -10C-223 8 -158 36 2 34S223 3 87 -10L87 -5C202 11 104 20 2 20S-199 12 -87 -5Z",
    "#fffbda",
  );
  path("M-87 -14C-273 11 -151 40 2 40S276 8 87 -14", "", ivory, 2);
  c.restore();
  const banks = rand(9, 25);
  for (let i = 0; i < banks; i++) {
    c.save();
    c.translate(rand(-70, 1580), rand(115, 445));
    c.scale(rand(4, 17) / 10, rand(4, 12) / 10);
    path(
      "M-120 0Q-102 -9 -72 -8Q-54 -31 -36 -24C-31 -68 31 -58 36 -27Q61 -34 73 -12Q88 -13 114 0Z M-42 8H142L30 13Z",
      "#fffcdf8a",
    );
    path("M-68 0Q-29 -11 2 -8Q18 -23 52 -16L34 -16Q19 -14 14 -9L85 0Z", "#ffe9cc9a");
    c.restore();
  }
  const mesas = rand(0, 1);
  for (let row = 0; row < 2; row++) {
    const tone = row ? near : far;
    for (let x = -100; x < 1650; x += rand(80, 214)) {
      c.save();
      c.translate(x, 610 + row * 65);
      c.scale(rand(7, 17) / 10, rand(47, 113) / 100);
      if (mesas) {
        path(
          "M-140 0L-82 -96L-76 -214L-48 -240L-36 -350L-20 -357L34 -355L52 -316L65 -184L95 -167L112 -35L150 0Z",
          tone,
        );
        path(
          "M-48 -240L-36 -350L-20 -357L34 -355L-20 -335L-27 -269L-17 -217L-39 -200L-42 -135L-63 -99Z",
          `${haze}55`,
        );
        path(
          "M34 -355L52 -316L65 -184L95 -167L112 -35L150 0H-10L29 -90L18 -121L36 -205Z",
          `${sky}42`,
        );
      } else {
        path("M-193 0L-109 -157L-68 -185L-16 -271L0 -278L59 -198L86 -185L177 0Z", tone);
        path("M0 -278L59 -198L86 -185L177 0H-15L25 -89L5 -127L29 -161L0 -214Z", `${sky}4c`);
        path(
          "M-100 -164L-68 -185L-16 -271L0 -278L59 -198L86 -185L98 -158L49 -181L30 -176L-2 -220L-32 -191L-26 -212L-65 -175Z",
          `${ivory}ad`,
        );
      }
      c.restore();
    }
    rect(0, 350 + row * 60, 1500, 450, grad(350 + row * 60, 610, `${haze}00`, `${haze}d9`, haze));
  }
  for (let x = -30; x < 1580; x += rand(49, 103)) {
    const y = rand(502, 539) + Math.sin(x / 106) * 30;
    dot(x, y + 170, 110, near, "", 0, 172);
    for (let i = 0; i < 7; i++) {
      const cx = x + rand(-47, 47);
      const cy = y + rand(-53, 0);
      line(near, 5, cx, cy, cx, y + 65);
      if (mesas) dot(cx, cy, rand(12, 29), near);
      else {
        c.save();
        c.translate(cx, cy);
        path("M-14 38L-5 22H-10L0 -6L10 22H5L14 38Z", near);
        c.restore();
      }
    }
  }
  rect(0, 422, 1500, 378, grad(422, 670, `${haze}00`, `${haze}59`, haze));
  for (let i = 0; i < 10500; i++) {
    c.fillStyle = i % 2 ? "#fffef626" : "#23354910";
    c.fillRect(rand(0, 1500), rand(0, 780), rand(1, 3), 0.85);
  }
  return layer;
}

let cached: { seed: number; layer: HTMLCanvasElement } | undefined;

export function sky(c: Canvas, land: Landscape) {
  const { a, d, e, f } = c.getTransform();
  const w = c.canvas.width / a,
    h = c.canvas.height / d;
  const left = -e / a,
    top = -f / d;
  if (!cached || cached.seed !== land.seed)
    cached = { seed: land.seed, layer: panorama(land.seed) };
  const fraction = (v: number) => Math.min(1, Math.max(0, v));
  const progress = fraction((left + w / 2 - land.left) / (land.right - land.left));
  const elevation = fraction((top + h / 2 - land.top) / (land.bottom - land.top));
  const width = Math.min(1160, (520 * w) / h);
  const height = (width * h) / w;
  const x = 750 + (progress - 0.5) * 326;
  const y = 281 + elevation * 130;
  c.drawImage(
    cached.layer,
    (x - width / 2) * 1.5,
    (y - height / 2) * 1.5,
    width * 1.5,
    height * 1.5,
    left,
    top,
    w,
    h,
  );
  return { left, top, right: left + w, bottom: top + h };
}
