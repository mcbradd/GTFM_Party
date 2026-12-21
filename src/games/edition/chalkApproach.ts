import R from "@dimforge/rapier2d-deterministic-compat";
import { anchor, hasGrip } from "./airspace";
import { type millRoute, releaseHint } from "./millRoute";
import { firesLine, highTools } from "./raceTools";
import { bank, geometry, gravity, jumpSpeed, walkSpeed, type Idea, type Point, type Prop, type river } from "./river";

type Scene = ReturnType<typeof river>;
type Runner = Scene["racers"][number];
type Controls = Parameters<typeof releaseHint>[0];
type Route = ReturnType<typeof millRoute>;
type Preview = { idea: Idea; at: Point; selected?: Prop };
type Body = { at: Point; shape: R.Shape; angle: number };
type Solid = Body & { left: number; right: number; top: number; word: string; moving: boolean };
const standing = bank - 24;
const jumpHeight = jumpSpeed * jumpSpeed / (2 * gravity);
const zero = { x: 0, y: 0 };

// The collector in river.ts visits world props and this seat's own crossings.
// A word claim, or an earlier view of this bag, is never a receipt.
export function chalkSupply(scene: Scene, seat: number) {
  const r = scene.racers[seat];
  if (r.finished || r.chalk?.doses || !r.body.isEnabled()) return;
  const available = (p: Prop) => p.climbingChalk && !p.spent && !r.usedPickups.has(p) &&
    p.body.isValid() && p.body.isEnabled() && p.body.collider(0).isEnabled() &&
    scene.objectLayer(p) === r.layer;
  return scene.props.find(available) ?? scene.crossings[seat].find(available);
}

export function departure(scene: Scene) {
  const { path, mill } = scene.terrain;
  const log = path?.solids.find(s => s.kind === "log");
  return Math.max(mill + 320, log ? log.x + log.width + 22 : -Infinity);
}

function physical(p: Prop): Body {
  return { at: p.body.translation(), angle: p.body.rotation(), shape: p.body.collider(0).shape };
}

// Build a read-only cross section of the final bank. A preview substitutes
// one body, and uses the same shape factory as placement without spawning it.
function bankPath(scene: Scene, r: Runner, from: number, to: number, edit?: Preview) {
  const { path } = scene.terrain;
  const lo = Math.min(from, to), hi = Math.max(from, to);
  const supported = !!path && lo >= path.creek.right + 14 && hi <= scene.bounds.right - 14;
  const solids: Solid[] = [];
  const add = (body: Body, w: number, h: number, word: string, moving = false) => {
    const { at, angle } = body;
    const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
    const width = (w * c + h * s) / 2, height = (h * c + w * s) / 2;
    if (at.x + width < lo - 14 || at.x - width > hi + 14 || at.y - height >= bank) return;
    solids.push({ ...body, left: at.x - width, right: at.x + width, top: at.y - height, word, moving });
  };
  for (const s of path?.solids ?? []) {
    if (s.x + s.width < lo - 14 || s.x > hi + 14) continue;
    const h = s.bottom - s.y;
    add({ at: { x: s.x + s.width / 2, y: s.y + h / 2 }, angle: 0,
      shape: new R.Cuboid(s.width / 2, h / 2) }, s.width, h, s.kind);
  }
  for (const p of [...scene.props, ...scene.crossings[scene.racers.indexOf(r)]]) {
    if (p === edit?.selected || p.pickupOnly || !p.body.isValid() || !p.body.isEnabled()) continue;
    const at = p.body.translation();
    if (at.x + p.w + p.h < lo - 14 || at.x - p.w - p.h > hi + 14 || scene.objectLayer(p)) continue;
    for (let i = 0; i < p.body.numColliders(); i++) {
      const shape = p.body.collider(i), groups = shape.collisionGroups();
      if (!shape.isEnabled() || shape.isSensor() ||
        !((groups >>> 16) & r.groups) || !(groups & (r.groups >>> 16))) continue;
      const v = p.body.linvel();
      add({ at: shape.translation(), shape: shape.shape, angle: shape.rotation() },
        p.w, p.h, p.word, Math.abs(v.x) > 5 || Math.abs(v.y) > 16 || Math.abs(p.body.angvel()) > 0.1);
    }
  }
  if (edit && !edit.idea.pickupOnly && !edit.idea.passage) {
    const { at, idea } = edit;
    add({ at, shape: geometry(idea), angle: 0 }, idea.w, idea.h, idea.word);
  }
  const capsule = r.shape.shape;
  const touches = (b: Body, x: number, y: number) =>
    !!b.shape.contactShape(b.at, b.angle, capsule, { x, y }, 0, 1);
  const crosses = (b: Solid, a: Point, end: Point) =>
    !!capsule.castShape(a, 0, { x: end.x - a.x, y: end.y - a.y },
      b.shape, b.at, b.angle, zero, 0, 1, true);
  const onBank = (x: number) => ({ x, y: standing });
  const between = solids.filter(s => crosses(s, onBank(from), onBank(to)));
  const obstacle = between[0];
  // Sweep the whole headroom, including thin beams between the start
  // and the apex. Only a single, low, stationary obstacle can be cleared.
  const envelope = new R.Capsule(10 + jumpHeight / 2, 14);
  const blocked = !supported || between.length > 1 || solids.some(s =>
    between.includes(s) ? s.moving || s.top < bank - jumpHeight + 2 :
      envelope.castShape({ x: from, y: standing - jumpHeight / 2 }, 0,
        { x: to - from, y: 0 }, s.shape, s.at, s.angle, zero, 0, 1, true));
  const clear = (x: number, lift: number) => !solids.some(s =>
    crosses(s, onBank(x), { x, y: standing - lift }));
  const pickup = (b: Body, x: number, lift: number) => touches(b, x, standing - lift) && clear(x, lift);
  const support = (b: Body) => {
    const ray = new R.Ray(b.at, { x: 0, y: 1 });
    let floor = bank;
    for (const s of solids) {
      const hit = s.shape.castRay(ray, s.at, s.angle, bank - b.at.y, true);
      if (hit >= 0) floor = Math.min(floor, b.at.y + hit);
    }
    return floor;
  };
  const reachable = (b: Body) => !blocked && clear(b.at.x, 0) &&
    (pickup(b, b.at.x, 0) || pickup(b, b.at.x, jumpHeight - 2));
  return { blocked, obstacle, pickup, clear, support, reachable };
}

function normalLaunch(scene: Scene, r: Runner, x: number) {
  const at = { x, y: standing };
  if (scene.ropeAt(at, r)) return "Rope";
  const tool = [...r.tools.keys()].find(k => highTools.has(k));
  if (!(tool || r.rig)) return;
  const hook = anchor(scene.terrain, at, 0);
  if (!hook || Math.abs(hook.x - x) >= 32) return;
  if (r.rig && firesLine(r.rig.name)) return "Fire";
  if (tool === "climb" || r.rig) return hasGrip(scene.terrain, at, hook) ? "Climb" : undefined;
  return "Launch";
}

function onApproach(scene: Scene, r: Runner, p: Point) {
  return !r.finished && !r.layer && r.rested === bank && !r.rising && !r.tether && !r.mode &&
    !r.powered && !r.cargo && !r.liftTicks && p.x >= scene.terrain.mill && p.y <= bank && p.y > bank - 140;
}

function obstacleDistance(s: Solid, from: number, sign: number) {
  return ((sign > 0 ? s.left : s.right) - from) * sign;
}

function jumpWindow(edge: number | undefined, r: Runner) {
  // Aim for the crest near the middle of a stone. A late jump can
  // slide up its near face. Do not wait for a collision to start.
  const peak = walkSpeed * (r.sprint ? 1.5 : 1) * jumpSpeed / gravity;
  return edge !== undefined && edge > 0 && edge <= 2 * peak / 3;
}

export function releaseChalk(scene: Scene, seat: number, route: Route) {
  if (!route.pursuing) return;
  const r = scene.racers[seat];
  if (!onApproach(scene, r, r.body.translation()) || chalkSupply(scene, seat) !== route.pursuing)
    route.pursuing = undefined;
}

export function approachChalk(scene: Scene, seat: number, route: Route, tick: number, controls: Controls) {
  const r = scene.racers[seat], p = r.body.translation();
  if (!onApproach(scene, r, p) || r.typing) return;
  const item = chalkSupply(scene, seat);
  if (!item) return;
  const budget = route.pursuits.get(item);
  if (budget && (budget.steps >= 480 || tick - budget.first >= 1200)) return;
  const bag = physical(item), x = bag.at.x, dx = x - p.x;
  const aim = departure(scene);
  // Keep the ordinary run until a turn, a jump or a correction matters.
  if (!budget && (p.x < Math.min(x - 40, aim - 100) || r.ascending)) return;
  const path = bankPath(scene, r, p.x, x);
  if (!path.reachable(bag)) return;
  const sign = Math.sign(dx);
  const edge = path.obstacle && obstacleDistance(path.obstacle, p.x, sign);
  const high = !path.pickup(bag, x, 0);
  const ready = scene.launchReady(r, p) && !r.ascending && !r.jumpBuffer && !r.stride;
  if (ready && (!budget || Math.abs(p.x - aim) < 10) && normalLaunch(scene, r, p.x) &&
      (path.pickup(bag, p.x, 0) || path.pickup(bag, p.x, 32))) return;
  if (!budget) {
    if (!path.obstacle && [aim - 10, aim + 10].every(x =>
      path.pickup(bag, x, 0) || (normalLaunch(scene, r, x) && path.pickup(bag, x, 32)))) return;
    const stopped = Math.abs(p.x - aim) < 10;
    if (!stopped && (edge === undefined || edge > 85) && (!high || Math.abs(dx) > 35)) return;
  }
  const attempt = budget ?? { first: tick, steps: 0 };
  route.pursuits.set(item, attempt);
  attempt.steps++;
  route.pursuing = item;
  // Ensure lateral steering is present both before and on the jump edge.
  // A neutral press would take a line or consume the runner's height kit.
  const leap = jumpWindow(edge, r);
  const reach = high && Math.abs(dx) <= 35 && path.clear(p.x, jumpHeight);
  const direction = (reach && ready && Math.abs(dx) < 4 ? Math.sign(controls.direction) || 1
    : Math.abs(dx) < 4 ? 0 : sign);
  return { direction, up: !!direction && ready && !controls.up && (leap || reach) &&
    Math.sign(controls.direction) === direction };
}

export type ChalkPlacement = {
  label: string;
  center: number;
  bag?: Point;
  floor?: number;
  denied?: boolean;
};

export function chalkPlacement(scene: Scene, edit?: Preview, selecting = false, denied = false): ChalkPlacement | undefined {
  const placed = scene.props.find(item => item.climbingChalk && item !== edit?.selected);
  const moved = edit?.idea.climbingChalk;
  if (!selecting && !placed && !moved) return;
  const center = departure(scene);
  const r = scene.racers[0];
  const deck = scene.terrain.shelves.find(s => s.kind === "viaduct" &&
    s.bearings.some(b => b.foot === "bank" || b.foot === "bed"));
  if (!deck || !scene.terrain.path || !r) return;
  const bag = moved ? { at: edit.at, shape: geometry(edit.idea), angle: 0 }
    : placed ? physical(placed) : undefined;
  if (denied) return { center, label: "Cannot place · Check approach", denied };
  if (!bag || bag.at.x < scene.terrain.mill || bag.at.y < deck.y ||
      bag.at.x < scene.terrain.path.creek.right) {
    return { center, label: (bag?.at.x ?? 0) > center ? "← Mill bank" : "Mill bank →" };
  }
  const path = bankPath(scene, r, center, bag.at.x, edit);
  const floor = path.support(bag);
  let label = "Chalk · Check approach";
  if (path.reachable(bag)) {
    if (path.obstacle) label = "Chalk · beyond " + path.obstacle.word;
    else if (path.pickup(bag, bag.at.x, 0))
      label = bag.at.x <= center + 10 ? "Chalk · on the run" : "Chalk · past launch";
    else if ([center - 10, center + 10].every(x => path.pickup(bag, x, 32))) label = "Chalk · above launch";
    else if (path.pickup(bag, bag.at.x, 32)) label = "Chalk · raised pickup";
  }
  return { center, label, bag: bag.at, floor };
}

function distance(target: string, dx: number, dy: number) {
  const horizontal = Math.round(Math.abs(dx));
  const height = Math.round(dy);
  return target + (horizontal ? (dx < 0 ? " ← " : " → ") + horizontal : " here") +
    (height > 10 ? " · " + height + " above" : height < -15 ? " · " + -height + " below" : "");
}

// A player may launch wherever they choose. Test their current departure,
// never the CPU stopping range. In flight preserve the active action.
export function chalkAdvice(scene: Scene, seat: number, controls: Controls, millX: number) {
  const r = scene.racers[seat], p = r.body.translation();
  if (!onApproach(scene, r, p)) return;
  const item = chalkSupply(scene, seat);
  const bag = item && physical(item);
  const x = bag?.at.x ?? millX;
  const dx = x - p.x, sign = Math.sign(dx);
  if (!bag && (!r.chalk || Math.abs(dx) < 10)) return;
  const path = bankPath(scene, r, p.x, x);
  if (!bag && !path.obstacle) return;
  const where = distance(bag ? "Chalk" : "Mill", dx, bag ? p.y - bag.at.y : 0);
  const ready = scene.launchReady(r, p) && !r.ascending && !r.jumpBuffer && !r.stride;
  const launch = normalLaunch(scene, r, p.x);
  const onLine = launch === "Rope";
  const reaches = bag && launch && path.pickup(bag, p.x, 32);
  if (ready && Math.abs(standing - p.y) <= 2 && (reaches || onLine)) {
    const action = releaseHint(controls) || "↑ " + launch;
    return action + " · " + where;
  }
  const block = path.obstacle;
  const location = where + (block ? " · " + block.word : "");
  if (path.blocked || !path.clear(x, 0) || (bag && !path.reachable(bag))) return location;
  const edge = block && obstacleDistance(block, p.x, sign);
  const raised = bag && !path.pickup(bag, x, 0);
  const jump = jumpWindow(edge, r) || (raised && Math.abs(dx) <= 35 && path.clear(p.x, jumpHeight));
  if (jump && ready) {
    const arrow = (sign || Math.sign(controls.direction) || 1) < 0 ? "←" : "→";
    if (controls.up || controls.jumpButton || controls.down)
      return location + " · " + releaseHint({ ...controls, direction: 0 });
    if (!controls.direction || (sign && sign !== Math.sign(controls.direction)))
      return location + " · Hold " + arrow;
    return location + " · Jump " + arrow;
  }
  return location;
}
