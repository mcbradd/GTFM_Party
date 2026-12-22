import { preference } from "./raceChoices";
import { firesLine, highTools, slot, type Tool } from "./raceTools";
import { crossingPiece, type river } from "./river";
import { creationWords } from "./words";

type Race = ReturnType<typeof river>;
type Buttons = { direction: number; up: boolean; use: boolean; nextDevice: boolean };

function obstacle(role: Tool) {
  return highTools.has(role) ? "cliff" : slot(role) === "water" ? "lake" : "hill";
}

function availableKit(scene: Race, seat: number, kind: ReturnType<typeof obstacle>) {
  const r = scene.racers[seat];
  return [...r.tools].find(([role, item]) => item.creator === seat &&
    !r.solutions.has(item.useKey) && obstacle(role) === kind);
}

// Draft in the order the obstacles occur. The authority still resolves
// competing claims, typing time and placement just as for other races.
export function* landscapePlans(scene: Race, seat: number) {
  const r = scene.racers[seat];
  const { seed, challenges } = scene.terrain.landscape!;
  for (const { kind } of challenges) {
    if (r.solved.has(kind) || availableKit(scene, seat, kind)) continue;
    const phase = kind === "hill" ? "land" : kind === "lake" ? "river" : "height";
    // Leave footwear free for a stride kit. Skis use the same skating
    // action as skates without claiming two different word families.
    yield preference(seed, phase).filter(word => word.startsWith("equip ") && word !== "equip skates");
  }
}

function objective(scene: Race, seat: number) {
  const r = scene.racers[seat];
  const p = r.body.translation();
  const device = scene.requireSwitch && !r.switched ? scene.nearestDevice(p, r) : undefined;
  const target = device ?? scene.nextCollectible(p, r) ?? (r.collected ? undefined : scene.parcel);
  const goal = target ?? scene.flag;
  const { lake, ground, challenges } = scene.terrain.landscape!;
  const pending = challenges.find(c => !r.solved.has(c.kind));
  // Land inside a challenge after dropping from a higher part of the
  // terrain. A long flight can reach the far side before a kit can act.
  const missed = pending && p.x >= pending.right - 28 && goal.x > p.x;
  const dx = (missed ? (pending.left + pending.right) / 2 : goal.x) - p.x;
  const direction = Math.sign(dx);
  const swimming = p.x > lake.left && p.x < lake.right && p.y > lake.water - 20;
  // Look along the polyline in either direction. A missed maker objective
  // can put a cliff or lake between the runner and the return journey.
  const wall = ground.some((v, i) => {
    const distance = (v.x - p.x) * direction;
    return i > 0 && v.x === ground[i - 1].x && distance > 0 && distance < 75 &&
      (ground[i - 1].y - v.y) * direction > 0 && Math.min(v.y, ground[i - 1].y) < p.y + 24;
  });
  const inside = pending && p.x >= pending.left && p.x <= pending.right ? pending.kind : undefined;
  return { device, target, dx, direction, swimming, wall, height: p.y - goal.y, inside, pending };
}

export function landscapeMove(scene: Race, seat: number, prior: Buttons, ticks: number) {
  const r = scene.racers[seat];
  const move = { direction: 0, up: false, down: false, use: false, take: false, nextDevice: false };
  const own = scene.buildsBySeat[seat];
  if (r.finished || !own.length) return move;
  // A bell, a cliff or a long drop can follow the grid. Reserve enough
  // footing for the host's draft cooldown before approaching any of them.
  // Keep moving if every available family has already been claimed.
  const x = r.body.translation().x;
  const { challenges, start } = scene.terrain.landscape!;
  if (own.length < challenges.length && x >= scene.startPoint.x + 72 && x < start.x + start.width &&
      suggestion(scene, seat)) return move;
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
  // Release and press once when we get a real footing under the cliff.
  // Hold while climbing a face or swimming. Avoid jumping over the lake.
  if (inside === "cliff" && grounded) move.up = !prior.up;
  else if (wall || swimming) move.up = true;
  else if (grounded && !prior.up && (reach || (stuck && !inside))) move.up = true;
  return move;
}

function suggestion(scene: Race, seat: number) {
  for (const options of landscapePlans(scene, seat)) {
    const phrase = options.find(word => {
      const item = crossingPiece(word);
      return item && !scene.words.conflicts(creationWords(item, word)).length;
    });
    if (phrase) return phrase;
  }
}

export function landscapeHint(scene: Race, seat: number, controls: Pick<Buttons, "up">) {
  const r = scene.racers[seat];
  const { device, direction, dx, height, swimming, wall, target, inside, pending } = objective(scene, seat);
  const arrow = direction < 0 ? "←" : "→";
  if (r.tether) return r.tether.hit ? "Climbing rope" : "Firing " + r.tether.tool.word;
  if (r.tieGround) return r.cargo?.item.binding ? "Tie the free end" : "Tie here";
  if (!r.cargo && scene.ropeAt(r.body.translation(), r)) return "Stop + ↑ Climb rope";
  if (r.rig && firesLine(r.rig.name) && (inside === "cliff" || wall)) return "Face wall · Stop + ↑ Fire";
  if (wall && r.rig) return arrow + " + ↑ Grip with " + r.rig.word;
  if (wall && r.chalk && ![...r.tools.keys()].some(t => highTools.has(t)))
    return arrow + " + ↑ Push off with chalk";
  if (device && r.target && !device.plate) return "Activate " + r.target.word;
  if (target && Math.abs(dx) < 44 && height > 35) return "↑ Jump";
  if (pending) {
    const kit = availableKit(scene, seat, pending.kind);
    if (inside && kit) {
      const name = kit[1].word;
      if (inside === "cliff") return controls.up ? "Release ↑ to jump again" : arrow + " + ↑ Jump with " + name;
      if (inside === "lake") return swimming ? arrow + " + ↑ Swim · ↓ Dive" : "Enter water with " + name;
      return arrow + " Run with " + name;
    }
    if (!kit && (inside || (!wall && !swimming))) {
      const phrase = suggestion(scene, seat);
      if (phrase) return "Try " + phrase;
    }
  }
  if (r.mode?.item.flying) return "↑ Fly · ↓ Land";
  if (swimming) return arrow + " + ↑ Swim · ↓ Dive";
  if (wall) return arrow + " + ↑ Climb";
  const at = r.body.translation();
  const near = scene.ecology.nodes.find(n => !n.ruined && Math.abs(n.x - at.x) < n.width / 2 + 55 &&
    at.y > n.y - n.height && at.y < n.y);
  if (near) {
    if (near.burn) return arrow + " Fire spreads · Try water";
    return arrow + (near.kind === "tree" ? " Hold ↑ to climb tree" : " Walk through · Hold ↑ for roof");
  }
  return arrow + " " + Math.round(Math.abs(dx));
}
