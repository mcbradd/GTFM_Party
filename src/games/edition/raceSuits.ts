// Animal-inspired equipment. Each model has an independent response to
// the course. The plain animal remains a world object with the same noun
// claim. No charge, energy or input survives discarding the suit.
type Run = (ticks: number, grade: number) => number;
type Swim = (ticks: number, depth: number, shore: number) => [speed: number, trim: number];
type Fly = (ticks: number, rise: number, drift: number) => number;
type Suit =
  | { kind: "hill"; hint: string; run: Run }
  | { kind: "lake"; hint: string; swim: Swim }
  | { kind: "cliff"; hint: string; fly: Fly };
const hill = (hint: string, run: Run): Suit => ({ kind: "hill", hint, run });
const lake = (hint: string, swim: Swim): Suit => ({ kind: "lake", hint, swim });
const cliff = (hint: string, fly: Fly): Suit => ({ kind: "cliff", hint, fly });
const { min, max, abs, sin, cos } = Math;
const pulse = (t: number, period: number, on: number) => (t % period < on ? 1 : 0);

// Ground drive adds horizontal speed only. Sample grade in the direction
// of travel. Even the uphill profiles cannot push vertically.
const ground = {
  cheetah: hill("Burst out of the blocks", (t) => 26 + max(0, 110 - t * 0.6)),
  antelope: hill("Lengthen uphill strides", (t, g) => 53 + (22 + 21 * g) * sin(t / 8)),
  gazelle: hill("Double step over crests", (t, g) => 36 + 36 * pulse(t, 34, 16) + 25 * max(0, -g)),
  horse: hill("Gallop in four beats", (t) => 40 + 20 * pulse(t, 24, 18) + 24 * pulse(t, 6, 3)),
  zebra: hill("Trot faster on the flat", (t, g) => 42 + (1 - abs(g)) * (32 + 20 * sin(t / 5))),
  bison: hill("Charge into steep inclines", (t, g) => 28 + min(60, t * 0.35) + 35 * max(0, g)),
  bull: hill("Rush uphill then coast", (t, g) => 32 + max(0, g) * 70 + 48 * pulse(t, 102, 24)),
  ox: hill("Pull harder as slopes steepen", (_, g) => 34 + 62 * abs(g)),
  boar: hill("Dig in on uphill turns", (t, g) => 41 + max(0, g) * (55 + 27 * cos(t / 3))),
  bear: hill("Take heavy alternating steps", (t) => 53 + 23 * sin(t / 10) + 16 * sin(t / 5)),
  wolf: hill("Settle into a distance run", (t) => 32 + min(t / 6, 50) * (1 + 0.24 * cos(t / 11))),
  fox: hill("Dart downhill in spurts", (t, g) => 38 + (30 - 26 * g) * pulse(t, 44, 18)),
  rabbit: hill("Run in paired bursts", (t) => 30 + 42 * (pulse(t, 48, 12) + pulse(t + 30, 48, 8))),
  hare: hill("Sprint until the slope turns", (_, g) => 58 + 38 * g),
  kangaroo: hill("Store speed between long steps", (t) => 37 + (t % 55) * 1.2),
  leopard: hill("Pounce forward on descents", (_, g) => 38 + 85 * max(0, -g)),
  tiger: hill("Stalk then rush", (t) => (t < 70 ? 26 : 58 + 40 * pulse(t - 70, 65, 18))),
  lion: hill("Break into a sustained charge", (t) => 37 + min(65, max(0, t - 44))),
  panther: hill("Glide across level ground", (_, g) => 86 - 54 * abs(g)),
  lynx: hill("Quicken each uphill step", (t, g) => 45 + 32 * sin(t / 6) + max(0, g) * 39),
  badger: hill("Scrabble through steep grades", (t, g) => 34 + abs(g) * (52 + 30 * pulse(t, 8, 4))),
  rhino: hill("Build power on the approach", (t, g) => 24 + min(85, t * 0.24) * (1 - 0.25 * g)),
  elephant: hill("Take long steady steps uphill", (t, g) => 47 + 30 * max(0, g) + 18 * cos(t / 16)),
  goat: hill("Find traction on steep rises", (_, g) => 29 + 96 * max(0, g)),
  sheep: hill("Hurry down gentle slopes", (t, g) => 37 + 31 * pulse(t, 35, 16) + max(0, -g) * 42),
  donkey: hill("Keep a pace against gravity", (_, g) => 50 + 24 * g * g * g),
  camel: hill("Sway into a long stride", (t) => 61 + 31 * cos(t / 20) * sin(t / 7)),
  llama: hill(
    "Climb slopes in quick steps",
    (t, g) => 34 + min(34, t / 4) + max(0, g) * 24 * pulse(t, 9, 5),
  ),
  ostrich: hill("Accelerate with long strides", (t) => 45 + min(48, t * 0.7) + 23 * sin(t / 8)),
  emu: hill("Dash and coast on the flat", (t, g) => 33 + 60 * pulse(t, 73, 39) * (1 - abs(g))),
  squirrel: hill("Scamper before each rest", (t) => 32 + 43 * pulse(t, 84, 65) * pulse(t, 7, 5)),
  hedgehog: hill("Curl downhill to gain speed", (t, g) => 31 + min(100, t * 0.8) * max(0, -g)),
  buffalo: hill(
    "Push harder after the run up",
    (t, g) => 40 + min(55, t * 0.3) * max(0, g) + 18 * sin(t / 4),
  ),
  tortoise: hill("Keep traction in either direction", (_, g) => 26 + 34 * g * g),
  deer: hill("Stretch strides as you descend", (t, g) => 57 - 26 * g + 24 * cos(t / 7)),
  elk: hill("Drive through changing grades", (t, g) => 35 + min(t / 4, 35) + 32 * abs(g)),
};

// A stroke sets forward speed and a buoyancy target relative to the
// local waterline. The bank always takes over for the final approach.
const aquatic = {
  shark: lake("Gain speed below the surface", (_, d) => [318 + min(78, max(0, d)), 12]),
  dolphin: lake("Porpoise along the surface", (t) => [335 + 55 * cos(t / 13), 22 * sin(t / 13)]),
  whale: lake("Surface gradually", (t) => [302 + min(55, t / 3), max(-18, 34 - t * 0.5)]),
  orca: lake("Chase the far bank", (t, _, s) => [
    s < 170 ? 410 : 323 + 25 * sin(t / 8),
    s < 170 ? -14 : 18,
  ]),
  seal: lake("Roll through the shallows", (t) => [351 + 23 * cos(t / 7), 12 + 9 * sin(t / 9)]),
  otter: lake("Float high and scull", (t) => [312 + 68 * pulse(t, 22, 10), -17]),
  beaver: lake("Slap the surface to accelerate", (t, d) => [
    320 + 64 * pulse(t, 50, 10),
    d > 12 ? -20 : 5,
  ]),
  duck: lake("Paddle faster near shore", (_, __, s) => [310 + max(0, 100 - s * 0.35), -8]),
  goose: lake("Skim then settle", (t) => [max(320, 425 - t), min(7, t * 0.3 - 23)]),
  swan: lake("Glide between long strokes", (t) => [321 + 36 * cos(t / 19), -13 + 4 * cos(t / 19)]),
  salmon: lake("Fight the current near the bank", (t, _, s) => [
    326 + 48 * sin(t / 4),
    s < 145 ? -23 : 14,
  ]),
  trout: lake("Dart under the surface", (t, d) => [d > 0 ? 359 : 302, 13 + 8 * cos(t / 5)]),
  tuna: lake("Pick up speed at cruising depth", (_, d) => [380 - min(80, abs(18 - d)), 18]),
  marlin: lake("Surge from deep water", (_, d) => [
    313 + min(95, max(0, d * 3)),
    d > 28 ? -22 : 25,
  ]),
  swordfish: lake("Cut across the waterline", (t) => [348 + 46 * pulse(t, 70, 15), -3]),
  eel: lake("Weave with each stroke", (t) => [334 + 53 * sin(t / 4), 8 + 15 * sin(t / 8)]),
  manta: lake("Rise on long wing sweeps", (t) => [344 - 32 * sin(t / 17), 22 * cos(t / 17)]),
  octopus: lake("Jet in eight short beats", (t) => [
    310 + 87 * pulse(t, 96, 80) * pulse(t, 10, 5),
    24,
  ]),
  squid: lake("Coast after a jet burst", (t) => [307 + max(0, 145 - (t % 70) * 3), 10]),
  crab: lake("Scuttle in the shallows", (_, d) => [d < 16 ? 322 : 365, 26]),
  lobster: lake("Flick your tail near the bank", (t, _, s) => [
    309 + (s < 220 ? 117 : 50) * pulse(t, 36, 10),
    21,
  ]),
  shrimp: lake("Kick up toward the light", (t) => [
    317 + 59 * pulse(t, 12, 6),
    pulse(t, 55, 12) ? -21 : 17,
  ]),
  turtle: lake("Settle into a shallow glide", (t) => [309 + min(49, t / 2), min(16, t * 0.2 - 11)]),
  crocodile: lake("Lunge along the surface", (t, d) => [
    316 + 84 * pulse(t, 64, 21),
    d > 8 ? -14 : 0,
  ]),
  alligator: lake("Sweep the tail in deep water", (t, d) => [
    324 + min(60, abs(d)) * sin(t / 8),
    23,
  ]),
  hippo: lake("Push up from deeper water", (_, d) => [d > 21 ? 392 : 309, d > 21 ? -27 : 23]),
  seahorse: lake("Bob on alternating strokes", (t) => [
    323 + 27 * sin(t / 5),
    14 + 19 * cos(t / 10),
  ]),
  goldfish: lake("Flutter into a sprint", (t) => [312 + min(53, t * 0.8) + 22 * cos(t / 3), 9]),
  piranha: lake("Dash in short schools", (t) => [
    323 + 85 * pulse(t, 18, 8) * pulse(t, 69, 39),
    14,
  ]),
  carp: lake("Surface at the far bank", (_, __, s) => [336, min(24, s * 0.25 - 36)]),
  bass: lake("Accelerate when surfacing", (t, d) => [d < 4 ? 399 : 316, 6 + 24 * sin(t / 14)]),
  catfish: lake("Cruise below the ripples", (t, d) => [
    317 + 29 * cos(t / 10) + min(36, max(0, d)),
    29,
  ]),
  cod: lake("Coast into a fast finish", (t, _, s) => [312 + min(t * 0.6, 63), s < 125 ? -10 : 21]),
  frog: lake("Kick and glide", (t) => [307 + 108 * pulse(t, 45, 17), pulse(t, 45, 17) ? -8 : 26]),
  narwhal: lake("Pierce the surface on approach", (_, __, s) => [
    s < 150 ? 419 : 321,
    max(-24, min(30, s * 0.5 - 79)),
  ]),
  platypus: lake("Dive then skim to shore", (t, _, s) => [
    337 + 39 * sin(t / 5),
    s < 200 ? -8 : min(28, t / 2),
  ]),
};

// Held flight speed depends only on the original takeoff and subsequent
// motion. No wall probe, ground correction, second launch or jump input.
const aerial = {
  eagle: cliff("Soar faster with altitude", (_, h) => 397 + min(173, h * 0.43)),
  hawk: cliff("Climb fastest in a straight line", (_, __, x) => 526 - min(154, x * 0.9)),
  falcon: cliff("Launch fast then level out", (t) => 397 + max(0, 285 - 3 * t)),
  owl: cliff("Gain lift with broad silent beats", (t) => 428 + 81 * cos(t / 13)),
  raven: cliff("Alternate drive and glide", (t) => 359 + 159 * pulse(t, 42, 24)),
  crow: cliff("Beat harder as you drift", (t, _, x) => 412 + min(x, 111) + 40 * sin(t / 6)),
  robin: cliff("Take off in quick bursts", (t) => 403 + 102 * pulse(t, 13, 5)),
  finch: cliff("Flit upward in pairs", (t) => 393 + 124 * (pulse(t, 30, 7) + pulse(t + 18, 30, 6))),
  sparrow: cliff("Flutter harder with height", (t, h) => 442 + min(90, h / 3) * sin(t / 3)),
  parrot: cliff("Power up after takeoff", (t) => 363 + min(181, t * 2)),
  macaw: cliff("Catch lift with each long sweep", (t) => 409 + 144 * abs(sin(t / 14))),
  cockatoo: cliff("Beat fast near the ground", (t, h) => 407 + max(0, 183 - h) * pulse(t, 16, 10)),
  hummingbird: cliff("Rise with rapid wingbeats", (t) => 470 + 44 * cos(t / 1.7)),
  swallow: cliff("Gain speed with forward travel", (_, __, x) => 371 + min(188, x * 1.2)),
  dove: cliff("Lift in smooth pulses", (t) => 435 + 42 * sin(t / 7) + 24 * cos(t / 14)),
  pigeon: cliff("Pump through the middle of a climb", (_, h) => 402 + max(0, 140 - abs(h - 190))),
  gull: cliff("Ride alternating drafts", (t, _, x) => 441 + 77 * sin((t + x) / 19)),
  albatross: cliff(
    "Trade wingbeats for distance",
    (t, _, x) => 387 + min(137, x / 2) + 68 * pulse(t, 66, 19),
  ),
  heron: cliff("Unfold into a slow power stroke", (t) => 377 + 2 * (t % 82)),
  stork: cliff(
    "Extend the climb above takeoff",
    (t, h) => 413 + min(113, h / 4) + 46 * cos(t / 16),
  ),
  vulture: cliff("Circle up in warm currents", (_, h) => 472 + 83 * sin(h / 52)),
  dragonfly: cliff("Pulse upward with twin wings", (t) => 467 + 38 * cos(t / 2) + 24 * sin(t / 3)),
  butterfly: cliff("Catch air with uneven beats", (t) => 429 + 95 * sin(t / 8) * cos(t / 17)),
  moth: cliff("Flutter into a gentle climb", (t) => 392 + max(0, 110 - t) + 49 * sin(t / 4)),
  bee: cliff("Buzz harder on the rise", (t, h) => 403 + min(71, h / 3) + 31 * sin(t * 2)),
  hornet: cliff("Burst upward after gathering speed", (t) =>
    t < 36 ? 381 : 537 + 55 * cos(t / 3),
  ),
  wasp: cliff("Surge through the first stretch", (_, h) => 389 + max(0, 249 - h * 0.9)),
  ladybug: cliff("Spread your wings then accelerate", (t) => 385 + min(142, max(0, t - 30) * 2)),
  firefly: cliff("Flash upward at intervals", (t) => 382 + 214 * pulse(t, 54, 12)),
  dragon: cliff("Thrust harder with each beat", (t) => 414 + min(139, t) * pulse(t, 31, 19)),
  phoenix: cliff(
    "Flare up through the midpoint",
    (t, h) => 412 + max(0, 210 - abs(h - 252)) + 24 * sin(t / 6),
  ),
  griffin: cliff("Power through a steep ascent", (_, h, x) => 438 + min(132, max(0, h - x) / 2)),
  pegasus: cliff("Gallop into the sky", (t) => 406 + 91 * pulse(t, 32, 24) + 58 * pulse(t, 8, 4)),
  magpie: cliff("Catch a draft with forward motion", (_, h, x) => 450 + 69 * cos((h + x) / 49)),
  woodpecker: cliff(
    "Climb in rattling bursts",
    (t) => 397 + 137 * pulse(t, 45, 31) * pulse(t, 6, 4),
  ),
  toucan: cliff(
    "Ease from strong beats into a glide",
    (t, h) => 435 + max(0, 113 - h / 3) * cos(t / 9),
  ),
};

const roster = { ...ground, ...aquatic, ...aerial };
export type SuitName = keyof typeof roster;
export const suits = new Map<string, Suit>(Object.entries(roster));
export const suitNames = {
  hill: Object.keys(ground) as SuitName[],
  lake: Object.keys(aquatic) as SuitName[],
  cliff: Object.keys(aerial) as SuitName[],
};
