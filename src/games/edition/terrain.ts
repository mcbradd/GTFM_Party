import { field, galleries, rise } from "./collapse.ts";
export const courseGenerations = [6, 7, 8] as const;
export type CourseGeneration = (typeof courseGenerations)[number];
export const currentCourseGeneration = 8;
export const roomSeedCount = 65_536;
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

export function courseProfile(roomSeed: number, maker: number, rematches = 0) {
  return ((roomSeed + rematches) % roomSeedCount) * millwaterTerrain.profiles.length + maker;
}

export const mapSeedCount = roomSeedCount * millwaterTerrain.profiles.length;

export function isCourseProfile(profile: unknown): profile is number {
  return (
    typeof profile === "number" &&
    Number.isInteger(profile) &&
    profile >= 0 &&
    profile < mapSeedCount
  );
}

export const bank = 320;
export const water = 376;
export const gap = 320;
export const bedDepth = 96;
export const raceSeconds = 45;
export const reachWidth = 700;
export const trailLength = 3 * reachWidth;
// Use the same launch speeds and gravity in the generator and the solver.
export const jumpSpeed = 455;
export const gravity = 1300;
export const recoverySpeed = 596;
export const stepHeight = 43;

// Even granting a perfect running jump after a full step, or a water
// push-off from the highest rock, no bare runner can reach any upper
// surface. Allow 3 units of early ground detection and 1 of deck tolerance.
export function checkCreationGap(
  bank: number,
  solids: readonly { y: number }[],
  shelves: readonly { y: number }[],
  ledges: readonly { y: number }[],
) {
  const apex = (speed: number) => speed ** 2 / (2 * gravity);
  const reach = Math.max(stepHeight + apex(jumpSpeed), apex(recoverySpeed)) + 4;
  const highestGround = Math.min(bank, ...solids.map(p => p.y));
  const lowestDeck = Math.max(...shelves.map(p => p.y), ...ledges.map(p => p.y));
  if (!shelves.length || !ledges.length || !(highestGround - lowestDeck > reach))
    throw new Error("Generated race needs an ascent beyond running and jumping");
}

// The bed remains continuous. Vary the order of the deep basin,
// the dry bluff and the timber, reserving a long run-out on one bank.
function trail(far: number, bank: number, index: number, seed: number) {
  const upstream = index % 2 === 0;
  const left = far + (upstream ? 330 : 1280) + (index % 3) * 38;
  const width = 610 + ((seed * 137 + Math.floor(seed / 6)) % 7) * 30;
  const creek = { attachmentPoint: "Held" as const, rigidity: 0, left, right: left + width, floor: bank + bedDepth };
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
    { kind: "log", attachmentPoint: "Single" as const, rigidity: 8, x: log - 66, width: 132, y: bank - 46, bottom: bank },
    { kind: "rock", attachmentPoint: "Single" as const, rigidity: 10, x: bluff - 186, width: 372, y: bank - height, bottom: bank },
    { kind: "rock", attachmentPoint: "Single" as const, rigidity: 10, x: bluff - 65, width: 130, y: bank - height - 56, bottom: bank - height },
  ] as const;
  return { sections, creek, solids };
}

export function generateTerrain(
  round: number,
  bank: number,
  gap: number,
  biome = millwaterTerrain,
  extended = true,
  generation: CourseGeneration = currentCourseGeneration,
) {
  const index = round % biome.profiles.length;
  const near = 500 - gap / 2,
    far = 500 + gap / 2;
  const path = extended ? trail(far, bank, index, round) : undefined;
  const mill = far + (path ? trailLength : 0);
  // Each six-turn match visits each alignment twice, once per ground order.
  // The entrance and the first arch remain fixed on the original bank.
  const upperOffset = path && generation >= 7 ? [0, 92, 116][(Math.floor(round / 6) + round) % 3] : 0;
  const shelves = path
    ? field(round, bank, mill, (x, half) =>
        x + half > near && x - half < far
          ? bank + bedDepth
          : x + half > path.creek.left && x - half < path.creek.right
            ? path.creek.floor
            : bank,
        { upperOffset, landingWidth: generation >= 7 ? 608 : 368 },
      )
    : [];
  if (generation >= 8) galleries(shelves, round);
  const base = path ? bank - rise : bank;
  const ledges = biome.profiles[index].map(([offset, height, width], i) => ({
    x: mill + offset + upperOffset,
    y: base - height,
    width,
    attachmentPoint: "Single" as const, rigidity: 10,
    layer: i + 1,
  }));
  if (path) checkCreationGap(bank, path.solids, shelves, ledges);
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
    generation,
    upperOffset,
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
    flag: { attachmentPoint: "Single" as const, rigidity: 3, x: summit.x + summit.width / 2, y: summit.y - 54 },
  };
}
