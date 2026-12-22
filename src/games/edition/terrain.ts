import { rangeFor } from "./random.ts";
import { field, galleries, rise } from "./collapse.ts";
export const courseGenerations = [6, 7, 8, 9] as const;
export type CourseGeneration = (typeof courseGenerations)[number];
export const currentCourseGeneration = 9;
export const roomSeedCount = 65_536;
export type Biome = {
  name: string;
  layers: readonly { name: string; color: string; parallax: number }[];
  ground: typeof ground;
  summit: typeof summitSteps;
  // Legacy course links and the short river retain their original steps.
  profiles: readonly (readonly [offset: number, height: number, width: number][])[];
};

export const millwaterTerrain: Biome = {
  name: "Millwater",
  ground,
  summit: summitSteps,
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

// Keep the public seed domain stable even when legacy terrain tables change.
export const mapSeedCount = 393_216;

// Only explicit Atlas routes and sandbox codes use this historical conversion.
// Fresh race rounds always receive a concrete selection from takeMapSeed.
export function legacyRoomMap(code: number) {
  return (code % roomSeedCount) * 6;
}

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
function legacyTrail(far: number, bank: number, index: number, seed: number) {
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

// Build in river order. Leave a dry landing after the first crossing,
// full support under the bluff, and an unobstructed approach to both piers.
function ground(seed: number, bank: number, far: number, mill: number, floor: number) {
  const draw = rangeFor(seed, 2);
  const upstream = draw(0, 1) === 0;
  const width = draw(610, 790);
  const left = upstream ? far + draw(455, 630) : mill - width - draw(320, 420);
  const creek = { attachmentPoint: "Held" as const, rigidity: 0, left, right: left + width, floor };
  const wood = rangeFor(seed, 3);
  const length = wood(114, 166);
  const log = upstream ? wood(far + 195, left - length - 65) : wood(creek.right + 66, mill - length - 40);
  const rock = rangeFor(seed, 4);
  const wide = rock(324, 414);
  const narrow = rock(110, 162);
  const bluff = upstream
    ? rock(creek.right + 75, mill - wide - 64)
    : rock(far + 300, left - wide - 80);
  const step = bank - rock(49, 60);
  const upper = bluff + rock(78, wide - narrow - 78);
  const solids = [
    { kind: "log", attachmentPoint: "Single", rigidity: 8, x: log, width: length, y: bank - wood(44, 56), bottom: bank },
    { kind: "rock", attachmentPoint: "Single", rigidity: 10, x: bluff, width: wide, y: step, bottom: bank },
    { kind: "rock", attachmentPoint: "Single", rigidity: 10, x: upper, width: narrow, y: step - rock(48, 58), bottom: step },
  ] as const;
  const sections = [
    { kind: "creek", x: left + width / 2 },
    { kind: "log", x: log + length / 2 },
    { kind: "bluff", x: bluff + wide / 2 },
  ] as const;
  return { sections, creek, solids };
}

// Nest each step inside the one below. Keep their overlap broad enough
// to steer, recover a missing use and drop through either side.
function summitSteps(seed: number) {
  const draw = rangeFor(seed, 5);
  const steps: [number, number, number][] = [];
  let x = draw(12, 72), y = 0, width = draw(338, 382);
  for (const layer of [0, 1, 2]) {
    if (layer) {
      const inset = draw(34, 64);
      x += inset;
      width -= inset + draw(25, 32);
    }
    y += draw(51, 66);
    steps.push([x, y, width]);
  }
  return steps;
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
  const procedural = extended && generation >= 9;
  const quay = rangeFor(round, 1);
  // Keep the shared origin within reach of the starting rock. The channel
  // exceeds the jump envelope but remains within the ordinary plank span.
  const spawn = procedural ? quay(130, 170) : 500 - gap / 2 - 205;
  const near = procedural ? spawn + quay(188, 216) : 500 - gap / 2;
  const far = procedural ? near + quay(284, 320) : 500 + gap / 2;
  const surface = procedural ? bank + quay(46, 59) : water;
  const riverbed = bank + (procedural ? quay(90, 102) : bedDepth);
  const tower = rangeFor(round, 6);
  const mill = procedural ? tower(2730, 2840) : far + (extended ? trailLength : 0);
  const path = procedural ? biome.ground(round, bank, far, mill, riverbed)
    : extended ? legacyTrail(far, bank, index, round) : undefined;
  const upperOffset = procedural ? tower(0, 108)
    : path && generation >= 7 ? [0, 92, 116][(Math.floor(round / 6) + round) % 3] : 0;
  const shelves = path
    ? field(round, bank, mill, (x, half) =>
        x + half > near && x - half < far
          ? riverbed
          : x + half > path.creek.left && x - half < path.creek.right
            ? path.creek.floor
            : bank,
        { upperOffset, landingWidth: procedural ? tower(294, 316) * 2 : generation >= 7 ? 608 : 368, procedural },
      )
    : [];
  if (generation >= 8) galleries(shelves, round, procedural);
  const base = path ? bank - rise : bank;
  const profile = procedural ? biome.summit(round) : biome.profiles[index];
  const ledges = profile.map(([offset, height, width], i) => ({
    x: mill + offset + upperOffset,
    y: base - height,
    width,
    attachmentPoint: "Single" as const, rigidity: 10,
    layer: i + 1,
  }));
  if (path) checkCreationGap(bank, path.solids, shelves, ledges);
  const [gates, deck, summit] = ledges;
  // The same footprint supplies both the painting and the solid hit by
  // aircraft and cast lines. The wheel turns inside its swept square.
  const machinery = rangeFor(round, 11);
  const windows = procedural ? machinery(2, 3) : 3;
  const width = windows * 36 + 14;
  const top = summit.y - (procedural ? machinery(64, 92) : 66);
  const house = {
    x: summit.x + summit.width - (procedural ? width : 91),
    y: top, width, height: base - top, windows,
  };
  const room = Math.min(deck.y - summit.y, gates.y - deck.y);
  const size = procedural ? Math.round(room * machinery(158, 184) / 100) : 122;
  const wheel = {
    x: summit.x + (procedural ? size / 2 : 44),
    bottom: deck.y + (procedural ? size / 2 : 55), size,
  };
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
    house,
    wheel,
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
    water: surface,
    riverbed,
    start: { x: spawn, y: bank - 26 },
    flag: { attachmentPoint: "Single" as const, rigidity: 3, x: summit.x + summit.width / 2 + (procedural ? tower(-32, 32) : 0), y: summit.y - 54 },
  };
}
