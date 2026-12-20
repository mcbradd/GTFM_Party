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

export const raceSeconds = 30;
export const reachWidth = 700;
export const trailLength = 3 * reachWidth;

// The six maker turns use all permutations. Every stop gets a clear run-up
// on either side, including the return trip for a missed pickup.
const routes = [
  ["log", "creek", "bluff"],
  ["creek", "bluff", "log"],
  ["bluff", "log", "creek"],
  ["log", "bluff", "creek"],
  ["bluff", "creek", "log"],
  ["creek", "log", "bluff"],
] as const;

function trail(far: number, bank: number, index: number) {
  const sections = routes[index % routes.length].map((kind, i) => ({
    kind,
    x: far + reachWidth * (i + 0.5) + (((index * 29 + i * 19) % 81) - 40),
  }));
  const center = (kind: (typeof sections)[number]["kind"]) =>
    sections.find((s) => s.kind === kind)!.x;
  const creek = { left: center("creek") - 224, right: center("creek") + 224, floor: bank + 54 };
  const bluff = center("bluff");
  const logWidth = 108 + (index % 3) * 24;
  const rise = 51 + (index % 3) * 5;
  // Each solid is both a drawing footprint and a Rapier collider. The
  // outer shelves let couriers approach the high crag from either side.
  const solids = [
    { kind: "log", x: center("log") - logWidth / 2, width: logWidth, y: bank - 46, bottom: bank },
    { kind: "rock", x: bluff - 215, width: 430, y: bank - rise, bottom: bank },
    { kind: "rock", x: bluff - 75, width: 150, y: bank - rise - 56, bottom: bank - rise },
    ...[-1, 1].map((side) => ({
      kind: "stone",
      x: center("creek") + side * 87 - 40,
      width: 80,
      y: bank - (side === 1 ? 9 : 0),
      bottom: creek.floor,
    })),
  ] as const;
  return { sections, solids, creek };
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
  const path = extended ? trail(far, bank, index) : undefined;
  const mill = far + (path ? trailLength : 0);
  const ledges = biome.profiles[index].map(([offset, height, width], i) => ({
    x: mill + offset,
    y: bank - height,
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
    for (const rock of path.solids) {
      if (feet > rock.y + 17 && ahead(rock.x + (direction < 0 ? rock.width : 0), 82)) return true;
    }
    const { left, right } = path.creek;
    if (feet > bank + 20) return ahead(direction > 0 ? right : left, 80);
    // Take off just before each edge to reach the next stone.
    return (
      feet >= bank - 12 &&
      [
        left,
        right,
        ...path.solids
          .filter((s) => s.kind === "stone")
          .map((s) => s.x + (direction > 0 ? s.width : 0)),
      ].some((edge) => ahead(edge, 49) && edge !== (direction > 0 ? right : left))
    );
  }
  return {
    path,
    mill,
    jumpAhead,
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
