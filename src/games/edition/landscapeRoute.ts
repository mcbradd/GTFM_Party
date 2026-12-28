import { preference } from "./raceChoices";
import { suitNames } from "./raceSuits";
import { firesLine, flightTools, highTools, slot, type Tool } from "./raceTools";
import { crossingPiece, type river } from "./river";
import { creationWords } from "./words";

type Race = ReturnType<typeof river>;
type Buttons = { direction: number; up: boolean; use: boolean; nextDevice: boolean };

function obstacle(role: Tool) {
  return highTools.has(role) ? "cliff" : slot(role) === "water" ? "lake" : "hill";
}

function availableKit(scene: Race, seat: number, kind: ReturnType<typeof obstacle>) {
  const r = scene.racers[seat];
  return [...r.tools].find(
    ([role, item]) =>
      item.creator === seat && !r.solutions.has(item.useKey) && obstacle(role) === kind,
  );
}

// Draft in the order the obstacles occur. The authority still resolves
// competing claims, typing time and placement just as for other races.
export function suitPlans(scene: Race, kind: keyof typeof suitNames) {
  if (!scene.series) return [];
  const list = suitNames[kind];
  const start = scene.terrain.seed % list.length;
  return [...list.slice(start), ...list.slice(0, start)].map((name) => "equip " + name);
}
export function* landscapePlans(scene: Race, seat: number) {
  const r = scene.racers[seat];
  const { seed, challenges } = scene.terrain.landscape!;
  for (const { kind } of challenges) {
    if (
      r.solved.has(kind) ||
      (kind === "cliff" && r.safetyDecks.length) ||
      availableKit(scene, seat, kind)
    )
      continue;
    const phase = kind === "hill" ? "land" : kind === "lake" ? "river" : "face";
    // Leave footwear free for a stride kit. Skis use the same skating
    // action as skates without claiming two different word families.
    yield preference(seed, phase)
      .filter((word) => word.startsWith("equip ") && word !== "equip skates")
      .concat(suitPlans(scene, kind));
  }
}

function objective(scene: Race, seat: number) {
  const r = scene.racers[seat];
  const p = r.body.translation();
  const device = scene.requireSwitch && !r.switched ? scene.nearestDevice(p, r) : undefined;
  const target = device ?? scene.nextCollectible(p, r) ?? (r.collected ? undefined : scene.parcel);
  const goal = target ?? scene.flag;
  const { lake, ground, challenges } = scene.terrain.landscape!;
  const pending = challenges.find((c) => !r.solved.has(c.kind));
  // Land inside a challenge after dropping from a higher part of the
  // terrain. A long flight can reach the far side before a kit can act.
  const missed = pending && p.x >= pending.right - 28 && goal.x > p.x;
  // A drop from a prior summit can otherwise sail right over the
  // climb. Return to the low side to expose the face for a contact kit.
  const cliff =
    pending?.kind === "cliff"
      ? ground.find(
          (v, i) => i && v.x > pending.left && v.x < pending.right && ground[i - 1].x === v.x,
        )
      : undefined;
  const back = cliff && p.x >= cliff.x - 12 && goal.x > cliff.x;
  const dx = (back ? cliff.x - 65 : missed ? (pending.left + pending.right) / 2 : goal.x) - p.x;
  const direction = Math.sign(dx);
  const swimming = p.x > lake.left && p.x < lake.right && p.y + 24 > lake.water;
  // Look along the polyline in either direction. A missed maker objective
  // can put a cliff or lake between the runner and the return journey.
  const enterWater = p.x > lake.left && p.x < lake.right;
  const wall =
    !enterWater &&
    ground.some((v, i) => {
      const distance = (v.x - p.x) * direction;
      return (
        i > 0 &&
        v.x === ground[i - 1].x &&
        distance > 0 &&
        distance < 75 &&
        (ground[i - 1].y - v.y) * direction > 0 &&
        Math.min(v.y, ground[i - 1].y) < p.y + 24
      );
    });
  const inside = pending && p.x >= pending.left && p.x <= pending.right ? pending.kind : undefined;
  return { device, target, dx, direction, swimming, wall, height: p.y - goal.y, inside, pending };
}

function nextDeck(scene: Race, seat: number) {
  const r = scene.racers[seat],
    p = r.body.translation();
  if (!r.safetyDecks.length) return;
  const cliff = scene.terrain.landscape!.challenges.find((c) => c.kind === "cliff")!;
  if (p.x < cliff.left || p.x > r.safetyDecks[0].x + 78) return;
  const t = r.safetyDecks;
  // Retain the landing target during the whole arc, even above its top.
  const index = r.safetyStage;
  return t[index] ?? { x: t[0].x + 100, y: t.at(-1)!.y - 62 };
}

export function landscapeMove(
  scene: Race,
  seat: number,
  prior: Buttons & { fly?: boolean },
  ticks: number,
) {
  const r = scene.racers[seat];
  const move = {
    direction: 0,
    fly: false,
    up: false,
    down: false,
    use: false,
    take: false,
    nextDevice: false,
  };
  const own = scene.buildsBySeat[seat];
  if (r.finished || !own.length) return move;
  // A bell, a cliff or a long drop can follow the grid. Reserve enough
  // footing for the host's draft cooldown before approaching any of them.
  // Keep moving if every available family has already been claimed.
  const x = r.body.translation().x;
  const { challenges, start } = scene.terrain.landscape!;
  if (
    own.length < challenges.length &&
    x >= scene.startPoint.x + 72 &&
    x < start.x + start.width &&
    suggestion(scene, seat)
  )
    return move;
  const { target, device, direction, swimming, wall, dx, height, inside } = objective(scene, seat);
  const distance = Math.abs(dx);
  move.direction = distance < 6 ? 0 : direction;
  if (device && r.target && !device.plate) {
    if (r.target.creator !== undefined && r.deviceOptions.length > 1)
      move.nextDevice = !prior.nextDevice;
    else move.use = !prior.use && ticks % 12 === ((scene.terrain.seed + seat) % 6) * 2;
  } else if (target && (r.target?.lootContainer || r.target?.lootKind || r.target?.keyType))
    move.use = !prior.use;

  const velocity = r.body.linvel();
  const grounded = r.grace && Math.abs(velocity.y) < 16;
  const reach = target && distance < 44 && height > 35;
  const stuck = move.direction && prior.direction === move.direction && Math.abs(velocity.x) < 10;
  const deck = nextDeck(scene, seat);
  if (deck && (!target || dx > 85)) {
    const gap = deck.x - r.body.translation().x;
    move.direction = Math.abs(gap) > 3 ? Math.sign(gap) : 0;
    move.up = !!grounded && !prior.up && Math.abs(gap) < 105;
  } else if (swimming) move.up = true;
  else if (wall && (inside === "cliff" || prior.fly || scene.terrain.generation === 11))
    move.fly = true;
  else if (wall && grounded && !prior.up) move.up = true;
  else if (grounded && !prior.up && (reach || (stuck && !inside))) move.up = true;
  return move;
}

function suggestion(scene: Race, seat: number) {
  for (const options of landscapePlans(scene, seat)) {
    const phrase = options.find((word) => {
      const item = crossingPiece(word);
      return item && !scene.words.conflicts(creationWords(item, word)).length;
    });
    if (phrase) return phrase;
  }
}

export function landscapeHint(
  scene: Race,
  seat: number,
  controls: Pick<Buttons, "up">,
  action = "E",
) {
  const r = scene.racers[seat];
  const { device, direction, dx, height, swimming, wall, target, inside, pending } = objective(
    scene,
    seat,
  );
  const arrow = direction < 0 ? "←" : "→";
  if (r.tether) return r.tether.hit ? "Climbing rope" : "Firing " + r.tether.tool.word;
  if (r.tieGround) return r.cargo?.item.binding ? "Tie the free end" : "Tie here";
  if (!r.cargo && scene.ropeAt(r.body.translation(), r)) return "Stop + " + action + " Ride rope";
  if (r.rig && firesLine(r.rig.name) && (inside === "cliff" || wall))
    return "Face wall · Stop + " + action + " Fire";
  const high = [...r.tools.keys()].find((t) => highTools.has(t));
  if (device && r.target && !device.plate) return "Activate " + r.target.word;
  const pilot = high && flightTools.has(high);
  const deck = nextDeck(scene, seat);
  if (deck && (!target || dx > 85))
    return (deck.x < r.body.translation().x ? "←" : "→") + " + ↑ Jump to safety net";
  if (wall && !swimming) {
    if (pilot) return arrow + " + " + action + " Fly with " + r.tools.get(high)!.word;
    const kit = preference(scene.terrain.seed, "face")
      .concat(suitPlans(scene, "cliff"))
      .find((word) => !scene.words.conflicts(creationWords(crossingPiece(word)!, word)).length);
    return kit ? "Wall · Try " + kit : "Wall · Build a way up";
  }
  if (target && Math.abs(dx) < 44 && height > 35) return "↑ Jump";
  if (
    r.switched &&
    r.target?.creator === undefined &&
    r.target?.instrument &&
    r.grace &&
    Math.abs(r.body.linvel().x) < 10 &&
    !controls.up
  )
    return arrow + " + ↑ Jump over bell";
  if (pending) {
    const kit = availableKit(scene, seat, pending.kind);
    if (inside && kit) {
      const name = kit[1].word;
      if (inside === "cliff") return arrow + " Approach cliff · " + name;
      if (inside === "lake")
        return swimming ? arrow + " + ↑ Swim · ↓ Dive" : "Enter water with " + name;
      return arrow + " Run with " + name;
    }
    if (!kit && (inside || (!wall && !swimming))) {
      const phrase = suggestion(scene, seat);
      if (phrase) return "Try " + phrase;
    }
  }
  if (r.mode?.item.flying) return "↑ Fly · ↓ Land";
  if (swimming) return arrow + " + ↑ Swim · ↓ Dive";
  const at = r.body.translation();
  const near = scene.ecology.nodes.find(
    (n) =>
      !n.ruined && Math.abs(n.x - at.x) < n.width / 2 + 55 && at.y > n.y - n.height && at.y < n.y,
  );
  if (near) {
    if (near.burn) return arrow + " Fire spreads · Try water";
    if (pilot) return arrow + " Pass below · " + action + " for roof";
    return arrow + (near.kind === "tree" ? " Pass tree" : " Walk through");
  }
  return arrow + " " + Math.round(Math.abs(dx));
}
