import { rangeFor } from "./random.ts";

type Point = { x: number; y: number };
type Platform = Point & { width: number };
export type Feature = Point & {
  id: number;
  kind: "tree" | "building";
  width: number;
  height: number;
};
export type Landscape = {
  seed: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  start: Platform;
  finish: Platform;
  ground: Point[];
  lake: { left: number; right: number; water: number; floor: number };
  features: Feature[];
  challenges: { kind: "hill" | "lake" | "cliff"; left: number; right: number; y: number }[];
};

// The upper lip owns an exact cliff coordinate. Check the whole footprint
// when building so a wide object cannot cut through a peak.
export function groundY(land: Landscape, x: number, width = 0) {
  const low = x - width / 2,
    high = x + width / 2;
  let y = land.bottom;
  for (let i = 1; i < land.ground.length; i++) {
    const a = land.ground[i - 1],
      b = land.ground[i];
    if (a.x > high) break;
    if (b.x < low) continue;
    if (a.x === b.x) y = Math.min(y, a.y, b.y);
    else {
      const at = a.y < b.y ? Math.max(low, a.x) : Math.min(high, b.x);
      y = Math.min(y, a.y + (b.y - a.y) * ((at - a.x) / (b.x - a.x)));
    }
  }
  return y;
}

export function generateLandscape(seed: number): Landscape {
  return shapeLandscape(seed, true);
}
export function legacyLandscape(seed: number): Landscape {
  return shapeLandscape(seed, false);
}
function shapeLandscape(seed: number, singleAscent: boolean): Landscape {
  const edge = rangeFor(seed, 100),
    shape = rangeFor(seed, 101),
    flora = rangeFor(seed, 102);
  const left = -500,
    right = 3600,
    top = -2705,
    bottom = 580;
  const start = { x: left, y: edge(-2000, 260), width: edge(440, 600) };
  const width = edge(440, 600);
  const finish = { x: right - width, y: edge(-2000, 260), width };
  const ground: Point[] = [{ x: left, y: start.y }];
  const features: Feature[] = [];
  let x = left + start.width,
    y = start.y;
  function vertex(at: number, height: number) {
    if (ground.at(-1)!.x !== at || y !== height) ground.push({ x: at, y: height });
    x = at;
    y = height;
  }
  vertex(x, y);
  const parts = ["hill", "lake", "village", "ridge"];
  for (let j = shape(1, 4); j; j--) parts.push("terrace");
  for (let i = parts.length - 1; i; i--) {
    const k = shape(0, i);
    [parts[i], parts[k]] = [parts[k], parts[i]];
  }
  const lengths = parts.map((p) =>
    p === "hill" ? 680 : p === "lake" ? 450 : p === "village" ? 475 : p === "ridge" ? 355 : 165,
  );
  const weights = parts.map(() => shape(1, 12));
  let slack = finish.x - x - lengths.reduce((a, b) => a + b, 0);
  let weight = weights.reduce((a, b) => a + b, 0);
  const challenges: Landscape["challenges"] = [];
  let lake!: Landscape["lake"];
  // Each junction gets a share of the available descent. Only the
  // marked cliff may require powered ascent. Preserve v11's random
  // draws for part lengths, locations and feature identities.
  const profile = rangeFor(seed, 103);
  const ridge = parts.indexOf("ridge");
  function entry(i: number, legacy: number) {
    if (!singleAscent) return legacy;
    const limit = i <= ridge ? Math.max(y, 240) : Math.max(y, finish.y);
    const remaining = i <= ridge ? ridge - i + 1 : parts.length - i + 1;
    const share = profile(1, 1000) / 1000;
    return y + Math.round((limit - y) * (1 - share ** (1 / remaining)));
  }
  function plant(kind: Feature["kind"], centre: number, w: number) {
    const height = kind === "building" ? flora(132, 338) : flora(100, 285);
    features.push({ kind, id: features.length, x: centre, y, width: w, height });
  }
  for (const [i, kind] of parts.entries()) {
    const extra = Math.floor((slack * weights[i]) / weight);
    const run = lengths[i] + extra,
      end = x + run;
    slack -= extra;
    weight -= weights[i];
    if (kind === "lake") {
      const lip = entry(i, shape(-70, 170));
      const shelf = shape(55, 80);
      const a = x + shelf,
        b = end - shelf;
      lake = { left: a, right: b, water: lip + shape(12, 36), floor: shape(402, 535) };

      if (singleAscent) lake.floor = Math.min(540, lake.water + profile(180, 365));
      vertex(x, lip);
      challenges.push({ kind, left: a - 32, right: b, y: lip });
      vertex(a, lip);
      vertex(a, lake.floor);
      vertex(b, lake.floor);
      vertex(b, lip);
      vertex(end, lip);
    } else if (kind === "hill") {
      const drop = Math.round((run * shape(24, 48)) / 100);
      const high = shape(-1790, 190 - drop);
      let downhill = shape(0, 1);
      if (singleAscent) {
        let base = entry(i, high);
        if (y + drop > 260) downhill = 0;
        if (downhill) base = Math.max(y, Math.min(base, 260 - drop));
        else base = Math.max(base, -2000 + drop);
        vertex(x, base);
        challenges.push({ kind, left: x, right: end, y });
        vertex(end, y + (downhill ? drop : -drop));
        continue;
      }
      vertex(x, downhill ? high : high + drop);
      challenges.push({ kind, left: x, right: end, y });
      vertex(end, downhill ? high + drop : high);
    } else if (kind === "village") {
      vertex(x, entry(i, shape(-1730, 148)));
      const middle = x + Math.floor(run / 2);
      const house = flora(120, 162);
      plant("building", middle, house);
      for (const side of [-1, 1]) {
        const w = flora(58, 94);
        plant("tree", middle + side * (house / 2 + w / 2 + flora(10, 39)), w);
      }
      vertex(end, y);
    } else if (kind === "ridge") {
      const legacyFoot = shape(-740, 230);
      const foot = singleAscent ? Math.max(-1540, y) : legacyFoot;
      challenges.push({ kind: "cliff", left: x, right: end, y: foot });
      vertex(x, foot);
      vertex(x + Math.floor((run * shape(28, 60)) / 100), foot);
      const height = shape(310, 1050);
      vertex(x, singleAscent ? profile(-2000, Math.min(foot - 370, finish.y)) : foot - height);
      if (end - x >= 172) plant("tree", Math.round((x + end) / 2), flora(62, 118));
      vertex(end, y);
    } else {
      const flat = shape(0, 2);
      const rise = shape(0, 1) ? shape(-1920, 190) : y + shape(-70, 70);
      vertex(x, entry(i, Math.max(-2000, Math.min(220, rise))));
      if (flat) {
        const building = run > 226 && flora(0, 1);
        plant(
          building ? "building" : "tree",
          Math.round((x + end) / 2),
          building ? flora(118, 174) : flora(52, 108),
        );
        vertex(end, y);
      } else
        vertex(end, Math.min(260, Math.max(-2000, y + Math.round((run * shape(-35, 35)) / 100))));
    }
  }
  if (singleAscent) finish.y = Math.max(y, finish.y);
  vertex(finish.x, finish.y);
  vertex(right, finish.y);
  return { seed, left, right, top, bottom, start, finish, ground, lake, features, challenges };
}
