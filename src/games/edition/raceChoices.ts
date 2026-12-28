import { randomRoll } from "./random";

export { randomRoll } from "./random";

import counts from "./spoken.json";

// Preserve module initialization order.

import { required } from "./collapse";
import { bank, crossingPiece, type river } from "./river";
import { creationWords } from "./words";

// Preserve module initialization order.

import { firesLine, highTools, slot, type Tool, tools } from "./raceTools";

function equipped(...roles: (keyof typeof tools)[]) {
  return roles.flatMap((role) => tools[role].map((word) => "equip " + word));
}
export const choices = {
  land: [
    ...equipped("roll", "stride", "pedal", "skate", "sail", "race", "brake"),
    "coffee",
    "cheese",
    "milk",
    "banana",
    "pizza",
    "sandwich",
    "apple",
    "bread",
    "tea",
    "orange",
    "wings",
    "umbrella",
    "parachute",
  ],
  river: [
    ...equipped("ferry", "paddle", "swim", "surf", "float", "dive", "waterjet"),
    "speedboat",
    "kayak",
    "long zip line",
  ],
  // CPU routes aim at cap centers, which can be open arches.
  height: [
    ...equipped("bounce", "spring", "fan", "vault", "lift", "thrust", "flap", "rotor", "drone"),
    "grappling gun",
  ],
  // Tall continuous faces have no intermediate footing for a second vault.
  face: equipped("rotor", "drone", "fan", "flap", "lift", "thrust"),
  span: ["plank", "bridge", "road", "railway", "platform", "tree trunk", "beam", "runway"],
};

// Weighted draws without replacement. Use observed phrases and one pseudo-count
// so even unattested game words remain possible.
export function frequency(word: string) {
  const term = word.replace(/^(?:equip|fixed|long) /, "");
  return 1 + (counts[term as keyof typeof counts] ?? 0);
}
type Phase = keyof typeof choices;
const pools = new Map<Phase, string[][]>();

// Resolve through the same parser and component rules as a host submission.
// Cache only static membership. Availability still changes on every build.
function families(phase: Phase) {
  const cached = pools.get(phase);
  if (cached) return cached;
  const groups = new Map<string, string[]>();
  for (const phrase of choices[phase]) {
    const piece = crossingPiece(phrase);
    if (!piece) continue;
    const keys = [...creationWords(piece, phrase).keys()];
    const family = keys.find((k) => k.startsWith("noun:effect/")) ?? keys[0];
    const group = groups.get(family) ?? [];
    group.push(phrase);
    groups.set(family, group);
  }
  const pool = [...groups.values()];
  pools.set(phase, pool);
  return pool;
}

export function preference(seed: number, phase: Phase) {
  const index = Object.keys(choices).indexOf(phase);
  const match = Math.floor(seed / 6);
  const turn = seed % 6;
  // Deal from a common shuffled family order for all six maker turns.
  // Advance the opening by half a field each round, so the unused families
  // get early picks next time. Only weight speech within a family.
  const shuffle = randomRoll(match * 773 + index);
  const order = families(phase)
    .map((group) => ({ group, rank: shuffle() }))
    .sort((a, b) => a.rank - b.rank);
  const start = (turn * 3) % order.length;
  return [...order.slice(start), ...order.slice(0, start)].flatMap(({ group }) => {
    // Rotate through siblings before repeating a phrase, even when a
    // different seat wins the family on the following turn.
    const random = randomRoll(match * 97 + choices[phase].indexOf(group[0]) * 7 + index);
    const words = group
      .map((word) => ({ word, rank: -Math.log(1 - random()) / frequency(word) }))
      .sort((a, b) => a.rank - b.rank)
      .map((entry) => entry.word);
    const first = turn % words.length;
    return [...words.slice(first), ...words.slice(0, first)];
  });
}

type Race = ReturnType<typeof river>;

export function hasAscentKit(r: Race["racers"][number]) {
  return (
    !!(r.rig && firesLine(r.rig.name)) ||
    [...r.tools.keys()].some((role) => highTools.has(role) && role !== "step" && role !== "climb")
  );
}

// Bound CPU planning only. Human requests and recovery advice remain
// available for the whole race, however many creations have been accepted.
export const cpuBuildLimit = 7;
// CPU movement may see only shared claims. A host's pending requests and
// refusals never change whether the first ascent is still available.
let landClaims: Map<string, string>[] | undefined;
export function hasLandOption(scene: Race, seat: number) {
  // A successful placement can use up the last claim or build but put
  // the pickup on the deck above. Contact still requires that ascent.
  const own = scene.buildsBySeat[seat],
    r = scene.racers[seat];
  if (
    own.some(
      (item) =>
        item.pickupOnly &&
        !item.spent &&
        !r.usedPickups.has(item) &&
        !r.assists.has(item.useKey) &&
        scene.objectLayer(item) > r.layer,
    )
  )
    return true;
  if (own.length >= cpuBuildLimit) return false;
  landClaims ??= choices.land.flatMap((phrase) => {
    const piece = crossingPiece(phrase);
    return piece ? [creationWords(piece, phrase)] : [];
  });
  return landClaims.some((words) => !scene.words.conflicts(words).length);
}

// Only these roles have an effect from a grounded step in travel().
export const groundRoles = ["skate", "pedal", "stride", "roll", "race"] as const;
const groundChoices = [
  ...new Set(["equip skis", "equip bicycle", "equip boots", ...equipped(...groundRoles)]),
];
export function recoveryChoices(scene: Race, seat: number) {
  const used = scene.racers[seat].assists;
  return groundChoices.filter((phrase) => !used.has(phrase.slice(6)));
}

// These ordinary equipment words can still work on the jumps to the flag
// when rivals have claimed every ground tool. Never suggest a walk with one.
const jumpEquipment = new Set(equipped("brake", "sail"));
const brakeEquipment = new Set(equipped("brake"));
export function jumpChoices(scene: Race, seat: number) {
  const { assists, layer } = scene.racers[seat];
  const options = layer === scene.terrain.ledges.length ? brakeEquipment : jumpEquipment;
  return preference(scene.terrain.seed, "land").filter(
    (phrase) => options.has(phrase) && !assists.has(phrase.slice(6)),
  );
}

// Yield fallbacks in travel order. A placement refusal or a rival's
// earlier claim can exhaust a whole phase without spending a build.
export function* buildPriorities(scene: Race, seat: number, lane: number, opening: boolean) {
  const { terrain } = scene;
  const creek = terrain.path?.creek;
  const onFoot = lane === terrain.seed % 2 && creek && creek.right - creek.left < 760;
  const own = scene.buildsBySeat[seat];
  const runner = scene.racers[seat];
  const pick = (phase: Phase) => preference(terrain.seed, phase);
  const swim = () => pick("river").filter((word) => word.startsWith("equip "));
  if (!own.length) {
    const bridge = randomRoll(terrain.seed)() < 0.5;
    if (opening && bridge) yield pick("span");
    if (!bridge && lane === 2) yield swim();
    yield pick("land");
    return;
  }

  const { x, y } = runner.body.translation();
  const kit = own.find(
    (item) => firesLine(item.name) || (item.fieldTool && highTools.has(item.fieldTool)),
  );
  // A shared span may arrive later. Use a swimming tool while actually
  // in the water instead of betting on an uncovered second crossing.
  if (
    x > terrain.near &&
    x < terrain.far - 60 &&
    y > bank &&
    !own.some((item) => item.fieldTool && slot(item.fieldTool) === "water")
  )
    yield swim();
  // Secure a crossing before reserving a launch on the last short log.
  if (
    creek &&
    x > creek.left - 160 &&
    x < creek.left &&
    own.length < required &&
    !own.some((item) => item.fieldTool && slot(item.fieldTool) === "water")
  ) {
    if (onFoot) yield pick("land");
    yield pick("river");
  }
  if (x > terrain.far + 20 + lane * 25 && !kit) yield pick("height");
  // Reassess a missed or diverted launch at the bank. A claim never
  // substitutes for the tool itself. A deployed line can also be ridden.
  if (
    kit &&
    x > terrain.mill &&
    runner.rested === bank &&
    !hasAscentKit(runner) &&
    !scene.ropeAt({ x, y }, runner) &&
    scene.launchReady(runner, { x, y })
  )
    yield pick("height");
  if (!creek) return;
  // Reserve credit for a future launch. Count a missed crossing only
  // after the actual physics effect, and recover before leaving the bank.
  const pending = kit && !runner.assists.has(kit.useKey);
  if (runner.assists.size + (pending ? 1 : 0) >= required) return;
  if (
    x > creek.left + 100 &&
    x < creek.right - 110 &&
    y > bank &&
    ![...runner.tools.keys()].some((tool) => slot(tool) === "water")
  )
    yield swim();
  else if (x > creek.right + 35) yield pick("land");
}
