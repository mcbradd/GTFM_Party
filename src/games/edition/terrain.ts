import { field, rise } from "./collapse";
export type Biome = {
  name: string;
  layers: readonly { name: string; color: string; parallax: number }[];
  // Distance from the far lip, height above the water-side path and span.
  profiles: readonly (readonly [offset: number, height: number, width: number][])[];
};

export const millwaterTerrain: Biome = {
  name: "Millwater",
  layers: [
    { name: "Quay", color: "#fff1cd", parallax: 0 },
    { name: "Sluice", color: "#f5ba4e", parallax: 0.08 },
    { name: "Wheel deck", color: "#82e6d8", parallax: 0.16 },
    { name: "Flume", color: "#bdd6ff", parallax: 0.25 },
  ],
  profiles: [
    [
      [20, 58, 355],
      [88, 120, 260],
      [144, 180, 184],
    ],
    [
      [60, 65, 350],
      [120, 120, 275],
      [202, 182, 170],
    ],
    [
      [12, 52, 328],
      [48, 120, 240],
      [115, 178, 150],
    ],
    [
      [65, 56, 370],
      [154, 110, 250],
      [220, 177, 165],
    ],
    [
      [42, 64, 328],
      [112, 128, 254],
      [162, 189, 196],
    ],
    [
      [24, 54, 348],
      [70, 115, 254],
      [108, 169, 188],
    ],
  ],
};

export const bedDepth = 96;
export const raceSeconds = 45;
export const reachWidth = 700;
export const trailLength = 3 * reachWidth;

// The bed remains continuous. Vary the order of the deep basin,
// the dry bluff and the timber, reserving a long run-out on one bank.
function trail(far: number, bank: number, index: number, seed: number) {
  const upstream = index % 2 === 0;
  const left = far + (upstream ? 330 : 1280) + (index % 3) * 38;
  const width = 610 + ((seed * 137 + Math.floor(seed / 6)) % 7) * 30;
  const creek = { left, right: left + width, floor: bank + bedDepth };
  const land = upstream ? creek.right : far;
  const bluff = land + (upstream ? 240 : 1010);
  const log = upstream ? left - 144 : creek.right + 176;
  const height = 50 + index * 2;
  const sections = [
    { kind: "creek", x: left + width / 2 },
    { kind: "log", x: log },
    { kind: "bluff", x: bluff },
  ] as const;
  const solids = [
    { kind: "log", x: log - 66, width: 132, y: bank - 46, bottom: bank },
    { kind: "rock", x: bluff - 186, width: 372, y: bank - height, bottom: bank },
    { kind: "rock", x: bluff - 65, width: 130, y: bank - height - 56, bottom: bank - height },
  ] as const;
  return { sections, creek, solids };
}

export function generateTerrain(
  round: number,
  bank: number,
  gap: number,
  biome = millwaterTerrain,
  extended = true,
) {
  const index = round % biome.profiles.length;
  const near = 500 - gap / 2,
    far = 500 + gap / 2;
  const path = extended ? trail(far, bank, index, round) : undefined;
  const mill = far + (path ? trailLength : 0);
  const shelves = path
    ? field(round, bank, mill, (x, half) =>
        x + half > near && x - half < far
          ? bank + bedDepth
          : x + half > path.creek.left && x - half < path.creek.right
            ? path.creek.floor
            : bank,
      )
    : [];
  // Each gallery has a short, safe climb and a spring on the opposite
  // pier. Stagger the exits so a runner must traverse each landing.
  const routes = shelves.filter(p => p.kind === "viaduct" || p.kind === "mill").map((p, i) => {
    const center = p.x + p.width / 2;
    const side = (round + i) % 2 ? 1 : -1;
    // Keep the second launch clear of a second jump at the rope landing.
    const inset = i === 1 ? 44 : 40 + ((round + i * 13) % 5) * 8;
    // The high-water seed puts the fallen log across the west pier.
    if (!i) return { ladder: center + 80, spring: center + 156, bottom: bank, top: p.y };
    return { ladder: center + side * inset, spring: center - side * (170 - inset),
      bottom: p.bearings[0].floor, top: p.y };
  });
  // Split the six upper galleries into six distinct itineraries. Each
  // gallery gets two ladder approaches and four spring approaches. Keep
  // both fixtures accessible to everyone, including racers without gear.
  const ladderPairs = [[0,1], [2,3], [4,5], [0,3], [1,4], [2,5]];
  const approaches = ladderPairs.map((_, lane) => {
    // Rotate the gallery plan independently of the opening build order.
    const pair = ladderPairs[(lane + Math.floor(round / 7)) % 6];
    return {
      useFixtures: lane === (2 + Math.floor(round / 11) % 4),
      onFoot: !!path && lane === round % 2 && path.creek.right - path.creek.left < 760,
      ladders: routes.map((_, i) => pair.includes((Math.max(0, i - 1) + round) % 6)),
    };
  });
  const base = path ? bank - rise : bank;
  const ledges = biome.profiles[index].map(([offset, height, width], i) => ({
    x: mill + offset,
    y: base - height,
    width,
    layer: i + 1,
  }));
  const summit = ledges[ledges.length - 1];
  // Project the footprint downwards. A fixed object uses the very same
  // first contact as a falling one, without changing its world position.
  function layerBelow(x: number, bottom: number, width = 0) {
    for (let i = ledges.length - 1; i >= 0; i--) {
      const p = ledges[i];
      if (bottom <= p.y + 1 && x + width / 2 >= p.x && x - width / 2 <= p.x + p.width)
        return p.layer;
    }
    return 0;
  }
  // Use the same approach distance for the visible cue and CPU input.
  function jumpAhead(x: number, feet: number, direction: number) {
    if (!path || !direction) return false;
    const ahead = (edge: number, distance: number) => {
      const d = (edge - x) * direction;
      return d >= 0 && d <= distance;
    };
    if (feet < bank - 140) return false;
    for (const rock of path.solids) {
      if (feet > rock.y + 17 && ahead(rock.x + (direction < 0 ? rock.width : 0), 82)) return true;
    }
    return false;
  }
  return {
    path,
    shelves,
    routes,
    approaches,
    base,
    mill,
    jumpAhead,
    seed: round,
    index,
    biome,
    near,
    far,
    ledges,
    layerBelow,
    start: { x: near - 205, y: bank - 26 },
    flag: { x: summit.x + summit.width / 2, y: summit.y - 54 },
  };
}
