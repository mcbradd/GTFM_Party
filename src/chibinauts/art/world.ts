import { brass, brush, type Canvas, ink, ivory, paper, red, reduced } from "./brush.ts";
import { drawItem } from "./items.ts";

// sky, mist, ridge, settlement, shadow, glint, local enamel
const worlds = [
  ["#65bad2", "#ffe3a7", "#a8b5a2", "#5a9495", "#24455a", "#8ae2df", "#ed6439"],
  ["#80cbcb", "#fff5da", "#eec789", "#94af63", "#416449", "#ffcb53", "#ff742f"],
  ["#342655", "#ad8eae", "#80669f", "#594778", "#37254d", "#fbd279", "#b080e4"],
  ["#80d5c6", "#ffdeac", "#b2c5a1", "#639c91", "#236063", "#abf0cb", "#fb7156"],
  ["#884350", "#ffbe6d", "#c07558", "#80454c", "#362f40", "#ffda71", "#e05936"],
  ["#191e55", "#328ea2", "#296581", "#184366", "#131f42", "#eef879", "#b9e535"],
  ["#659acd", "#f5d79c", "#899eaa", "#577ca3", "#253957", "#a9cfff", "#397bea"],
  ["#73b6d8", "#f5efdb", "#badce2", "#68b6bb", "#305c71", "#fffdfa", "#57c8c6"],
];
// Extra sky in the same cached painting keeps the horizon continuous
// as the camera rises from the quay to the flume.
const headroom = 260;
function backdrop(
  c: Canvas,
  land: number,
  atlas: boolean,
  extra: number,
  mapSeed?: number,
  district = false,
) {
  const [sky, mist, ridge, town, shadow, glint, paint] = worlds[land];
  const { rect, dot, path, line, grad, star } = brush(c);
  // Old courses and the atlas keep their original painting. Zero is a
  // valid race seed but would leave the multiplicative generator stuck.
  const generated = mapSeed !== undefined;
  let seed = generated
    ? 1 + ((Math.imul(mapSeed + 19, 2654435761) >>> 0) % 2147483646)
    : 5144 + land;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const light = generated ? random() : 0.5;
  const zenith = district
    ? shadow
    : light < 0.33
      ? "#46518b"
      : light > 0.67
        ? "#308684"
        : "#286993";
  const haze = district ? mist : light < 0.33 ? "#ffceac" : light > 0.67 ? "#fff5da" : mist;
  rect(
    0,
    -extra,
    1000,
    extra + 500,
    extra ? grad(-extra, 390, zenith, sky, haze, haze) : grad(0, 350, sky, mist, mist),
  );
  const dark = land === 5 || land === 2;
  const moon = dark ? "#fff9c3" : "#fff4c0";
  for (let i = 0; i < 70; i++)
    star(random() * 1000, random() * (240 + extra) - extra, random() * 5 + 0.5, "#fffae699");
  c.save();
  if (generated) {
    c.translate(170 + random() * 660, 60 + random() * 96);
    const size = 0.72 + random() * 0.52;
    c.scale(size, size);
  } else c.translate(755, 112);
  c.rotate(-0.22);
  dot(0, 0, 83, "#fff8c51a");
  dot(0, 0, 73, "#fff8c525");
  dot(0, 0, 59, moon);
  dot(-15, -21, 15, "#e5ad662d");
  dot(8, -37, 6, "#e5ad6638");
  path("M-59 -6 C-175 3 -97 19 0 18 S156 1 59 -6 L59 -2 C127 2 63 9 0 8 S-128 4 -59 -2Z", moon);
  c.restore();
  const clouds = district ? Math.floor(random() * 23) + 4 : 17;
  for (let i = 0; i < clouds; i++) {
    const x = random() * 1100 - 100,
      y = random() * (170 + extra) + 50 - extra;
    c.save();
    c.translate(x, y);
    c.scale(0.35 + random() * 0.9, 0.35 + random() * 0.65);
    path(
      "M-68 2 Q-62 -11 -34 -8 C-34 -34 0 -39 8 -20 Q30 -28 36 -7 Q82 -7 86 2Z M25 7H120L39 11Z",
      dark ? "#fffdf513" : "#fffdf576",
    );
    c.restore();
  }
  // Cut facets and engraved contour lines
  const pitch = district ? 68 + random() * 76 : 81;
  const rise = district ? 0.58 + random() * 0.65 : 1;
  for (let i = -1; i * pitch < 1215; i++) {
    c.save();
    c.translate(i * pitch, 405);
    c.scale(0.75 + random(), (random() * 0.85 + 0.3) * rise);
    path("M-151 0 L-20 -192 L-4 -201 L25 -170 L52 -158 L144 0Z", ridge);
    path("M-4 -201 L25 -170 L52 -158 L144 0H12L39 -25 L-1 -95 L10 -122 L-15 -156Z", `${town}6c`);
    if (land === 7 || land === 0 || land === 1)
      path(
        "M-51 -146 L-20 -192 L-4 -201 L25 -170 L52 -158 L73 -121 L28 -149 L21 -141 L-2 -163 L-18 -148 L-18 -157Z",
        `${ivory}bb`,
      );
    for (let j = 0; j < 14; j++)
      line(`${shadow}28`, 1, j * 4, -139 + j * 6, j * 4 + 12, -120 + j * 6);
    c.restore();
  }
  if (land === 2)
    for (let x = 0; x < 1020; x += 32) {
      c.save();
      c.translate(x, 0);
      c.scale(1, 0.4 + random() * 1.7);
      path("M-55 0L-16 44L0 108L20 25L55 0Z", town);
      path("M0 108L20 25L55 0H4Z", shadow);
      c.restore();
    }
  // Cableway
  const cableY = generated ? 183 + random() * 55 : land === 1 ? 162 : 210;
  const cableway = !district || random() >= 0.5;
  const start = generated ? -300 * random() : -100;
  for (let x = start; cableway && x < 1150; x += 300) {
    c.save();
    c.translate(x, cableY);
    line(town, 4, 0, 0, 0, generated ? 375 - cableY : 165);
    line(town, 3, -12, 0, 12, 0);
    path("M0 0 Q160 95 300 0 M0 5 Q160 100 300 5", "", `${shadow}99`, 1.5);
    // Lanterns hang from the lower cable. Reserve pennants for the goal.
    for (const t of generated && random() < 0.5 ? [0.36, 0.64] : [0.3, 0.5, 0.7]) {
      const x = 320 * t - 20 * t * t,
        y = 5 + 190 * t * (1 - t);
      line(town, 2, x, y, x, y + 8);
      rect(x - 5, y + 6, 10, 12, moon, 4, town, 2);
      line(town, 3, x - 6, y + 6, x + 6, y + 6);
    }
    c.restore();
  }
  // Working town on stilts. Keep its roofline well below the badge band.
  // Let the ridge show between clusters. The orchard can reach either
  // side of the harbor and mills stay grounded on the same waterfront.
  const inlet = district ? 120 + random() * 760 : 0;
  const half = district ? 55 + random() * 106 : 0;
  const orchard = district ? random() : 0;
  for (let i = -1; i < 24; i++) {
    const x = i * 49 + (district ? random() * 18 : 0),
      y = 300 + random() * 86;
    if (Math.abs(x - inlet) < half) continue;
    c.save();
    c.translate(x, y);
    c.scale(0.64 + random() * 0.61, 0.69 + random() * 0.48);
    if (district ? (x < inlet ? orchard : 1 - orchard) > 0.55 : land === 5 || land === 1) {
      line(town, 9, 0, -24, 0, district ? 108 : 87);
      dot(-16, -20, 32, town);
      dot(12, -33, 32, town);
      dot(24, -10, 25, town);
      for (let j = 0; j < 10; j++)
        dot(
          -34 + random() * 71,
          -39 + random() * 37,
          land === 1 ? 6 : 2,
          land === 1 ? paint : glint,
        );
    } else {
      const factory = (land === 4 || land === 6) && (!district || random() < 0.3);
      rect(9, -59, 13, 61, `${shadow}cc`);
      rect(6, -65, 19, 9, town);
      if (factory) {
        rect(-27, -85, 16, 85, town);
        for (let k = 0; k < 3; k++) rect(-27, -84 + 13 * k, 16, 5, paint);
        for (let j = 0; j < 4; j++) dot(-19 - j * 11, -97 - j * 10, 10 + j * 2, `${shadow}21`);
      }
      rect(-32, -1, 66, 112, town);
      rect(14, 0, 20, 108, `${shadow}66`);
      path("M-42 3L-9 -35H19L44 3Z", land === 3 ? paint : `${shadow}cc`);
      path("M-42 3L-9 -35L19 3Z", town);
      path("M-44 4 L-9 -35 L22 5", "", land === 7 ? ivory : mist, 4);
      dot(-10, -10, 7, shadow);
      dot(-10, -10, 4, glint);
      for (let j = 0; j < 3; j++) {
        rect(-25 + j * 20, 16, 10, 18, shadow, 3);
        rect(-24 + j * 20, 17, 8, 8, j === 0 ? moon : glint, 2);
      }
      if (land === 3)
        for (let j = 0; j < 6; j++) rect(-35 + j * 12, 30, 12, 17, j % 2 ? paper : paint, 5);
    }
    c.restore();
  }
  rect(0, 368, 1000, 140, grad(368, 500, town, shadow));
  const posts = generated ? 27 + random() * 16 : 34;
  for (let x = 0; x < 1020; x += posts) line(`${shadow}8a`, 5, x, 353, x, 397);
  line(`${shadow}8a`, 7, 0, 360, 1000, 360);
  for (let i = 0; i < 210; i++) {
    const x = random() * 1000,
      y = random() * 120 + 377;
    line(i % 3 ? `${mist}55` : `${shadow}77`, random() * 3, x, y, x + random() * 54, y);
  }
  if (atlas) rect(0, 0, 1000, 500, `${shadow}55`);
  // Sparse flecks printed once in the background layer.
  for (let i = 0; i < 14600; i++)
    rect(
      random() * 1000,
      random() * (500 + extra) - extra,
      random() * 3,
      0.85,
      i % 2 ? "#fff7df35" : "#14243912",
    );
}
const cache = new Map<string, HTMLCanvasElement>();
function skyLayer(
  c: Canvas,
  w: number,
  h: number,
  land: number,
  atlas = false,
  altitude?: number,
  mapSeed?: number,
  district = false,
) {
  const extra = altitude === undefined ? 0 : headroom;
  const key = `${land}/${atlas}/${extra}/${mapSeed}/${district}`;
  let layer = cache.get(key);
  if (!layer) {
    layer = document.createElement("canvas");
    layer.width = 1800;
    layer.height = (500 + extra) * 1.8;
    const ctx = layer.getContext("2d");
    if (ctx) {
      ctx.scale(1.8, 1.8);
      ctx.translate(0, extra);
      backdrop(ctx, land, atlas, extra, mapSeed, district);
    }
    const oldest = cache.keys().next();
    if (cache.size >= 3 && !oldest.done) cache.delete(oldest.value);
    cache.set(key, layer);
  }
  c.drawImage(layer, 0, extra * (1 - (altitude ?? 0)) * 1.8, layer.width, 900, 0, 0, w, h);
}
export function drawSky(
  c: Canvas,
  w: number,
  h: number,
  land: number,
  t: number,
  altitude?: number,
  mapSeed?: number,
  district = false,
) {
  c.save();
  const elevation = (altitude ?? 0) * headroom;
  skyLayer(c, w, h, land, false, altitude, mapSeed, district);
  const { dot, line, star } = brush(c);
  c.scale(w / 1000, h / 500);
  const phase = mapSeed === undefined ? 0 : (Math.imul(mapSeed + 1, 0x45d9f3b) >>> 16) / 700;
  const clock = phase + (reduced() ? 0 : t);
  for (let i = 0; i < 21; i++) {
    const x = ((i * 380 + clock * 41) % 1080) - 40;
    const y = 421 + elevation + ((i * 7) % 69) + Math.sin(i + clock * 4) * 3;
    line(`${worlds[land][5]}cc`, 2, x, y, x + 28, y);
    if (land === 5 || land === 7 || land === 4)
      star(
        x,
        70 + ((i * 114) % 335) + Math.sin(i + clock * 2) * 8,
        Math.cos(i + clock * 4) + 4,
        worlds[land][5],
      );
  }
  const x = ((clock * 13) % 1120) - 80;
  c.translate(x, 120 + elevation / 3 + 7 * Math.sin(clock));
  dot(0, 0, 31, "#ffffff56", "", 0, 10);
  dot(0, 10, 8, worlds[land][3], "", 0, 4);
  line(worlds[land][3], 1, -10, 5, -4, 12, 6, 12, 12, 5);
  c.restore();
}
export function drawAtlas(c: Canvas, w: number, h: number, route: number, _t: number) {
  skyLayer(c, w, h, [0, 1, 5][route], true);
}
export function drawPlatform(
  c: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  land: number,
  oneWay = false,
  joints?: { pitch: number; phase: number },
) {
  const [, , , , shadow, glint, paint] = worlds[land];
  const { rect, line, dot, grad } = brush(c);
  c.save();
  c.translate(x, y);
  rect(0, 0, w, h, grad(0, Math.max(1, h), paint, shadow), Math.min(h / 3, 4), ink, 3);
  // The near bank is clipped to the camera. Anchor seams in the world
  // so players looking at the same plank see the same nails.
  const pitch = joints?.pitch ?? 24;
  const first = joints ? 4 + ((((joints.phase - x) % pitch) + pitch) % pitch) : 9;
  for (let i = first; i < w - 5; i += pitch) {
    if (h > 11) {
      line(`${ink}78`, 2, i, 8, i, h - 2);
      dot(i, 10, 1.5, brass);
    }
    if (h > 32)
      for (let j = 0; j < 5; j++) line(`${ink}33`, 1, i + 3, 17 + j * 3, i + 9, 12 + j * 3);
  }
  rect(0, -1, w, Math.min(7, h), ivory, 3, ink, 1.8);
  if (h > 18) line(`${glint}99`, 1, 3, 8, w - 3, 8);
  if (oneWay) {
    for (let i = 4; i < w - 7; i += 13) line(paper, 3, i, h, i + 6, h);
  }
  c.restore();
}
export function drawGoal(c: Canvas, x: number, y: number, h: number) {
  c.save();
  c.translate(x, y);
  c.scale(h / 100, h / 100);
  const { rect, dot, path, line, star } = brush(c);
  line(ink, 8, 0, 0, 0, -91);
  line(brass, 4, 0, 0, 0, -91);
  rect(-17, -7, 34, 7, ink, 2);
  path("M-3 -90H-57L-45 -75L-57 -61H-3Z", brass, ink, 3);
  path("M-42 -83H-15V-68H-42Z M-42 -83L-29 -74L-15 -83", ivory, ink, 2);
  rect(-17, -55, 34, 39, brass, 7, ink, 3);
  rect(-12, -43, 24, 5, ink, 2);
  rect(-10, -33, 20, 12, ivory, 2, ink);
  dot(0, -27, 4, red);
  dot(0, -93, 5, brass, ink);
  star(11, -89, 8);
  c.restore();
}
export function drawStation(
  c: Canvas,
  x: number,
  y: number,
  size: number,
  land: number,
  t: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  const { dot, rect, path } = brush(c);
  const [sky, mist, , , shadow, , paint] = worlds[land];
  dot(0, -14, 49, shadow, ink, 3, 14);
  dot(0, -20, 48, mist, ivory, 3, 12);
  dot(-14, -53, 32, sky, ivory, 3);
  rect(-37, -54, 38, 33, mist, 2, ink, 2);
  path("M-44 -52L-23 -77L4 -52Z", paint, ink, 3);
  dot(-22, -44, 6, brass, ink);
  drawMachine(c, 11, -14, 69, land, t);
  c.restore();
}
export function drawMachine(
  c: Canvas,
  x: number,
  y: number,
  size: number,
  land: number,
  t: number,
  active = true,
) {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  const { rect, dot, path, line, grad, star } = brush(c);
  const [, , , , shadow, glint, paint] = worlds[land];
  const time = reduced() ? 0 : t;
  const wave = active ? Math.sin(time * 2) : 0;
  const oak = grad(-90, 0, "#ae5a3d", "#683d37", "#402e35");
  const _gold = grad(-90, -16, "#ffe79b", brass, "#af571e");
  if (land === 0) {
    c.translate(0, -50);
    c.rotate(active ? time * 0.78 : 0);
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      rect(-4, -46, 8, 48, oak, 2, ink);
      line("#c68247", 1, -1, -42, -1, -15);
      path("M-3 -39L-6 -48L12 -49L13 -40Z", "#d48952", ink, 2);
      line(paper, 2, -5, -47, 11, -48);
    }
    dot(0, 0, 38, "", ink, 9);
    dot(0, 0, 38, "", "#924a2a", 6);
    dot(0, 0, 36, "", "#f3a859", 1.5);
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      dot(0, -38, 1.7, brass);
    }
    dot(0, 0, 14, oak, ink, 2.5);
    dot(0, 0, 9, brass, ink, 1.6);
    dot(0, 0, 4, ink);
  } else if (land === 1) {
    c.translate(0, -5 + wave * 4);
    line(ink, 2, -24, -24, -35, -62, 35, -62, 24, -24);
    dot(0, -68, 37, paint, ink, 2.5, 28);
    dot(0, -68, 21, paper, ink, 1.5, 28);
    dot(0, -68, 8, paint, "", 0, 27);
    rect(-19, -46, 38, 7, brass, 3, ink);
    drawItem(c, 0, 0, 63, 28, "basket");
  } else if (land === 2) {
    for (const side of [-1, 1]) line(ink, 7, side * 37, -3, side * 32, -89);
    rect(-44, -92, 88, 9, oak, 3, ink);
    c.translate(0, -88);
    c.rotate(0.25 * wave);
    drawItem(c, 0, 74, 63, 74, "bell");
  } else if (land === 3) {
    c.translate(0, 3 * wave);
    rect(-43, -75, 86, 68, oak, 2, ink);
    rect(-37, -60, 74, 36, shadow, 2, ink);
    for (let i = 0; i < 6; i++) drawItem(c, -29 + i * 11, -22, 15, 17, "fruit");
    for (let i = 0; i < 8; i++) rect(-48 + i * 12, -88, 12, 32, i % 2 ? paper : paint, 5, ink, 1.5);
    rect(-47, -23, 94, 9, brass, 2, ink);
    rect(-49, -13, 98, 11, paint, 5, ink);
  } else if (land === 4) {
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate((i - 1) * 28, i % 2 ? -20 : 0);
      rect(-11, -55, 22, 55, shadow, 2, ink);
      rect(-14, -59, 28, 9, paint, 2, ink);
      line(brass, 2, -10, -45, 10, -45);
      if (active)
        for (let j = 0; j < 4; j++)
          dot(2 * wave, -60 - ((time * 36 + j * 7) % 29), 8 + j, "#fffbea99");
      c.restore();
    }
    rect(-48, -20, 96, 17, paint, 3, ink);
    for (let i = 0; i < 10; i++) line(ink, 3, i * 9 - 44, -6, i * 9 - 39, -16);
  } else if (land === 5) {
    path("M-39 0 Q-56 -103 -2 -94 Q14 -91 10 -79", "", ink, 10);
    path("M-39 0 Q-56 -103 -2 -94 Q14 -91 10 -79", "", paint, 4);
    c.translate(10, -78);
    c.rotate(0.14 * wave);
    if (active) {
      dot(0, 31, 48, "#fff05e41");
      dot(0, 31, 34, "#fff05e65");
    }
    drawItem(c, 0, 64, 43, 64, active ? "lamp" : "unlit lamp");
    if (active)
      for (let i = 0; i < 7; i++)
        star(Math.cos(i + time) * 39, 31 + Math.sin(i + time) * 30, 4, glint);
  } else if (land === 6) {
    path("M-43 -3L-30 -93L-14 -3Z", paint, ink, 2);
    for (let i = 0; i < 4; i++) line(ink, 2, -22, -68 + i * 15, -35, -55 + i * 15);
    rect(-49, -90, 94, 10, brass, 2, ink);
    line(ink, 2, 30, -78, 30, -36 + wave * 8);
    c.translate(30, -36 + wave * 8);
    path("M-14 12V0A14 14 0 0 1 14 0V12H4V0A4 4 0 0 0 -4 0V12Z", red, ink);
    for (const s of [-1, 1]) rect(s * 9 - 5, 8, 10, 8, ivory, 1, ink);
    if (active) star(0, 17, 7);
  } else {
    path("M-48 -6L-39 -51L-28 -32L-11 -95L0 -36L25 -71L47 -5Z", paint, ink);
    path("M-48 -6L-39 -51L-36 -16L-11 -95L-22 -12L25 -71L1 -5Z", glint);
    if (!active) path("M-14 -46L-3 -22L-12 -21L-3 -4", "", shadow, 3);
    drawItem(c, 15, -3, 66, 34, "sled");
  }
  c.restore();
}
export function drawResident(c: Canvas, x: number, y: number, h: number, land: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(h / 100, h / 100);
  const { dot, rect, line, path } = brush(c);
  const a = reduced() ? 0 : Math.sin(t * 3);
  const color = worlds[land][6];
  for (const s of [-1, 1]) rect(s * 10 - 7, -15, 17, 15, ink, 5);
  path("M-23 -9L-17 -54H14L23 -9Z", color, ink, 4);
  rect(-12, -41, 28, 28, paper, 4, ink, 2);
  line(ink, 5, 25, -2, 40 + a * 8, -51);
  line(ink, 16, 9, -41, 36 + a * 6, -35);
  line(paper, 9, 9, -41, 34 + a * 6, -35);
  dot(37 + a * 6, -35, 8, ink);
  dot(40 + a * 8, -51, 6, brass, ink, 3);
  c.translate(0, a * 2);
  dot(0, -64, 25, "#f5ad7c", ink, 4);
  dot(13, -62, 4, ink);
  path("M-23 -62Q-13 -52 0 -58Q13 -47 26 -58Q21 -22 -3 -36Q-27 -41 -23 -62Z", ivory, ink, 3);
  dot(18, -54, 7, "#ee8762", ink, 2);
  rect(-27, -94, 53, 28, color, 13, ink, 4);
  rect(-33, -77, 68, 9, brass, 4, ink, 3);
  c.restore();
}
