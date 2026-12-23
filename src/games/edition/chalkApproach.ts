import R from "@dimforge/rapier2d-deterministic-compat";
import { anchor, ascent, hasGrip } from "./airspace";
import { type millRoute, releaseHint } from "./millRoute";
import { firesLine, highTools } from "./raceTools";
import {
  bank,
  type FirstAscent,
  geometry,
  gravity,
  type Idea,
  jumpSpeed,
  type Point,
  type Prop,
  riseVelocity,
  type river,
  walkSpeed,
} from "./river";

type Scene = ReturnType<typeof river>;
type Runner = Scene["racers"][number];
type Controls = Parameters<typeof releaseHint>[0];
type Route = ReturnType<typeof millRoute>;
type Preview = { idea: Idea; at: Point; selected?: Prop };
type Body = { at: Point; shape: R.Shape; angle: number };
type Solid = Body & { left: number; right: number; top: number; word: string; moving: boolean };
const standing = bank - 24;
const jumpHeight = (jumpSpeed * jumpSpeed) / (2 * gravity);
const zero = { x: 0, y: 0 };

// The collector in river.ts visits world props and this seat's own crossings.
// A word claim, or an earlier view of this bag, is never a receipt.
export function chalkSupply(scene: Scene, seat: number) {
  const r = scene.racers[seat];
  if (r.finished || r.chalk?.doses || !r.body.isEnabled()) return;
  const available = (p: Prop) =>
    p.climbingChalk &&
    !p.spent &&
    !r.usedPickups.has(p) &&
    p.body.isValid() &&
    p.body.isEnabled() &&
    p.body.collider(0).isEnabled() &&
    scene.objectLayer(p) === r.layer;
  return scene.props.find(available) ?? scene.crossings[seat].find(available);
}

export function departure(scene: Scene) {
  const { path, mill } = scene.terrain;
  const log = path?.solids.find((s) => s.kind === "log");
  return Math.max(mill + 320, log ? log.x + log.width + 22 : -Infinity);
}

function physical(p: Prop): Body {
  return { at: p.body.translation(), angle: p.body.rotation(), shape: p.body.collider(0).shape };
}

// Build a read-only cross section of the final bank. A preview substitutes
// one body, and uses the same shape factory as placement without spawning it.
function bankPath(scene: Scene, r: Runner, from: number, to: number, edit?: Preview) {
  const { path } = scene.terrain;
  const lo = Math.min(from, to),
    hi = Math.max(from, to);
  const supported = !!path && lo >= path.creek.right + 14 && hi <= scene.bounds.right - 14;
  const solids: Solid[] = [];
  const add = (body: Body, w: number, h: number, word: string, moving = false) => {
    const { at, angle } = body;
    const c = Math.abs(Math.cos(angle)),
      s = Math.abs(Math.sin(angle));
    const width = (w * c + h * s) / 2,
      height = (h * c + w * s) / 2;
    if (at.x + width < lo - 14 || at.x - width > hi + 14 || at.y - height >= bank) return;
    solids.push({
      ...body,
      left: at.x - width,
      right: at.x + width,
      top: at.y - height,
      word,
      moving,
    });
  };
  for (const s of path?.solids ?? []) {
    if (s.x + s.width < lo - 14 || s.x > hi + 14) continue;
    const h = s.bottom - s.y;
    add(
      {
        at: { x: s.x + s.width / 2, y: s.y + h / 2 },
        angle: 0,
        shape: new R.Cuboid(s.width / 2, h / 2),
      },
      s.width,
      h,
      s.kind,
    );
  }
  for (const p of [...scene.props, ...scene.crossings[scene.racers.indexOf(r)]]) {
    if (p === edit?.selected || p.pickupOnly || !p.body.isValid() || !p.body.isEnabled()) continue;
    const at = p.body.translation();
    if (at.x + p.w + p.h < lo - 14 || at.x - p.w - p.h > hi + 14 || scene.objectLayer(p)) continue;
    for (let i = 0; i < p.body.numColliders(); i++) {
      const shape = p.body.collider(i),
        groups = shape.collisionGroups();
      if (
        !shape.isEnabled() ||
        shape.isSensor() ||
        !((groups >>> 16) & r.groups) ||
        !(groups & (r.groups >>> 16))
      )
        continue;
      const v = p.body.linvel();
      add(
        { at: shape.translation(), shape: shape.shape, angle: shape.rotation() },
        p.w,
        p.h,
        p.word,
        Math.abs(v.x) > 5 || Math.abs(v.y) > 16 || Math.abs(p.body.angvel()) > 0.1,
      );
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
    !!capsule.castShape(
      a,
      0,
      { x: end.x - a.x, y: end.y - a.y },
      b.shape,
      b.at,
      b.angle,
      zero,
      0,
      1,
      true,
    );
  const onBank = (x: number) => ({ x, y: standing });
  const between = solids.filter((s) => crosses(s, onBank(from), onBank(to)));
  const obstacle = between[0];
  // Sweep the whole headroom, including thin beams between the start
  // and the apex. Only a single, low, stationary obstacle can be cleared.
  const envelope = new R.Capsule(10 + jumpHeight / 2, 14);
  const blocked =
    !supported ||
    between.length > 1 ||
    solids.some((s) =>
      between.includes(s)
        ? s.moving || s.top < bank - jumpHeight + 2
        : envelope.castShape(
            { x: from, y: standing - jumpHeight / 2 },
            0,
            { x: to - from, y: 0 },
            s.shape,
            s.at,
            s.angle,
            zero,
            0,
            1,
            true,
          ),
    );
  const clear = (x: number, lift: number) =>
    !solids.some((s) => crosses(s, onBank(x), { x, y: standing - lift }));
  const pickup = (b: Body, x: number, lift: number) =>
    touches(b, x, standing - lift) && clear(x, lift);
  const support = (b: Body) => {
    const ray = new R.Ray(b.at, { x: 0, y: 1 });
    let floor = bank;
    for (const s of solids) {
      const hit = s.shape.castRay(ray, s.at, s.angle, bank - b.at.y, true);
      if (hit >= 0) floor = Math.min(floor, b.at.y + hit);
    }
    return floor;
  };
  const reachable = (b: Body) =>
    !blocked && clear(b.at.x, 0) && (pickup(b, b.at.x, 0) || pickup(b, b.at.x, jumpHeight - 2));
  // One-way shelves permit the upward crossing. Sweep the whole capsule
  // between two stances against solids in this seat's collision mask.
  const clearRise = (a: Point, b: Point) => {
    const shape = new R.Capsule(10 + Math.abs(a.y - b.y) / 2, 14);
    const y = (a.y + b.y) / 2;
    const at = { x: a.x, y };
    return !solids.some(
      (s) =>
        shape.intersectsShape(at, 0, s.shape, s.at, s.angle) ||
        (a.x !== b.x &&
          shape.castShape(at, 0, { x: b.x - a.x, y: 0 }, s.shape, s.at, s.angle, zero, 0, 1, true)),
    );
  };
  return { blocked, obstacle, pickup, clear, support, reachable, clearRise, touches };
}

function firstCap(scene: Scene) {
  return scene.terrain.shelves.find(
    (s) => s.kind === "viaduct" && s.bearings.some((b) => b.foot === "bank" || b.foot === "bed"),
  );
}

function onCap(cap: NonNullable<ReturnType<typeof firstCap>>, x: number) {
  return x >= cap.x + 14 && x <= cap.x + cap.width - 14;
}

function normalLaunch(scene: Scene, r: Runner, x: number) {
  const at = { x, y: standing };
  if (scene.ropeAt(at, r)) return "Rope";
  const tool = [...r.tools.keys()].find((k) => highTools.has(k));
  if (!(tool || r.rig)) return;
  const hook = anchor(scene.terrain, at, 0);
  if (!hook || Math.abs(hook.x - x) >= 32) return;
  if (r.rig && firesLine(r.rig.name)) return "Fire";
  if (tool === "climb" || r.rig) return hasGrip(scene.terrain, at, hook) ? "Climb" : undefined;
  return "Launch";
}

function onApproach(scene: Scene, r: Runner, p: Point) {
  return (
    !r.finished &&
    !r.layer &&
    r.rested === bank &&
    !r.rising &&
    !r.tether &&
    !r.mode &&
    !r.powered &&
    !r.cargo &&
    !r.liftTicks &&
    p.x >= scene.terrain.mill &&
    p.y <= bank &&
    p.y > bank - 140
  );
}

function obstacleDistance(s: Solid, from: number, sign: number) {
  return ((sign > 0 ? s.left : s.right) - from) * sign;
}

function jumpWindow(edge: number | undefined, r: Runner) {
  // Aim for the crest near the middle of a stone. A late jump can
  // slide up its near face. Do not wait for a collision to start.
  const peak = (walkSpeed * (r.sprint ? 1.5 : 1) * jumpSpeed) / gravity;
  return edge !== undefined && edge > 0 && edge <= (2 * peak) / 3;
}

export function releaseChalk(scene: Scene, seat: number, route: Route) {
  if (!route.pursuing) return;
  const r = scene.racers[seat];
  if (!onApproach(scene, r, r.body.translation()) || chalkSupply(scene, seat) !== route.pursuing)
    route.pursuing = undefined;
}

export function approachChalk(
  scene: Scene,
  seat: number,
  route: Route,
  tick: number,
  controls: Controls,
) {
  const r = scene.racers[seat],
    p = r.body.translation();
  if (!onApproach(scene, r, p) || r.typing) return;
  const item = chalkSupply(scene, seat);
  if (!item) return;
  const budget = route.pursuits.get(item);
  if (budget && (budget.steps >= 480 || tick - budget.first >= 1200)) return;
  const bag = physical(item),
    x = bag.at.x,
    dx = x - p.x;
  const aim = departure(scene);
  // Keep the ordinary run until a turn, a jump or a correction matters.
  if (!budget && (p.x < Math.min(x - 40, aim - 100) || r.ascending)) return;
  const path = bankPath(scene, r, p.x, x);
  if (!path.reachable(bag)) return;
  const sign = Math.sign(dx);
  const edge = path.obstacle && obstacleDistance(path.obstacle, p.x, sign);
  const high = !path.pickup(bag, x, 0);
  const ready = scene.launchReady(r, p) && !r.ascending && !r.jumpBuffer && !r.stride;
  if (
    ready &&
    (!budget || Math.abs(p.x - aim) < 10) &&
    normalLaunch(scene, r, p.x) &&
    (path.pickup(bag, p.x, 0) || path.pickup(bag, p.x, 32))
  )
    return;
  if (!budget) {
    if (
      !path.obstacle &&
      [aim - 10, aim + 10].every(
        (x) => path.pickup(bag, x, 0) || (normalLaunch(scene, r, x) && path.pickup(bag, x, 32)),
      )
    )
      return;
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
  const direction =
    reach && ready && Math.abs(dx) < 4
      ? Math.sign(controls.direction) || 1
      : Math.abs(dx) < 4
        ? 0
        : sign;
  return {
    direction,
    up:
      !!direction &&
      ready &&
      !controls.up &&
      (leap || reach) &&
      Math.sign(controls.direction) === direction,
  };
}

export type ChalkPlacement = {
  label: string;
  center: number;
  bag?: Point;
  floor?: number;
  upright?: boolean;
  denied?: boolean;
};

export function chalkPlacement(
  scene: Scene,
  edit?: Preview,
  selecting = false,
  denied = false,
): ChalkPlacement | undefined {
  const placed = scene.props.find((item) => item.climbingChalk && item !== edit?.selected);
  const moved = edit?.idea.climbingChalk;
  if (!selecting && !placed && !moved) return;
  const center = departure(scene);
  const r = scene.racers[0];
  const deck = firstCap(scene);
  if (!deck || !scene.terrain.path || !r) return;
  const bag = moved
    ? { at: edit.at, shape: geometry(edit.idea), angle: 0 }
    : placed
      ? physical(placed)
      : undefined;
  if (denied) return { center, label: "Cannot place · Check approach", denied };
  if (
    !bag ||
    bag.at.x < scene.terrain.mill ||
    bag.at.y < deck.y ||
    bag.at.x < scene.terrain.path.creek.right
  ) {
    return { center, label: (bag?.at.x ?? 0) > center ? "← Mill bank" : "Mill bank →" };
  }
  const path = bankPath(scene, r, center, bag.at.x, edit);
  const floor = path.support(bag);
  let label = "Chalk · Check approach";
  const offset = bag.at.x - center;
  const idea = moved ? edit!.idea : placed!;
  if (
    !path.pickup(bag, bag.at.x, 0) &&
    bag.at.y < standing &&
    (Math.abs(offset) <= reach(scene, idea) || bag.at.y < standing - jumpHeight - 24 - idea.h / 2)
  ) {
    const side = offset < 0 ? "Chalk left" : offset > 0 ? "Chalk right" : "Chalk";
    const samples = [center - 10, center, center + 10];
    const clear =
      onCap(deck, bag.at.x) &&
      samples.every((x) => {
        const p = { x, y: standing };
        const hook = anchor(scene.terrain, p, 0);
        return (
          x >= scene.terrain.path!.creek.right + 14 &&
          onCap(deck, x) &&
          hook?.y === deck.y - 24 &&
          Math.abs(hook.x - x) < 32 &&
          bankPath(scene, r, x, x, edit).clearRise(p, { x, y: hook.y })
        );
      });
    const hits = samples.filter((x) => path.touches(bag, x, bag.at.y)).length;
    label = !clear
      ? side + " · Check approach"
      : hits === samples.length
        ? "Chalk · above launch"
        : side + (hits ? " · start matters" : " · lines may miss");
    return { center, label, bag: bag.at, floor, upright: true };
  }
  if (path.reachable(bag)) {
    if (path.obstacle) label = "Chalk · beyond " + path.obstacle.word;
    else if (path.pickup(bag, bag.at.x, 0))
      label = bag.at.x <= center + 10 ? "Chalk · on the run" : "Chalk · past launch";
    else if ([center - 10, center + 10].every((x) => path.pickup(bag, x, 32)))
      label = "Chalk · above launch";
    else if (path.pickup(bag, bag.at.x, 32)) label = "Chalk · raised pickup";
  }
  return { center, label, bag: bag.at, floor };
}

function distance(target: string, dx: number, dy: number) {
  const horizontal = Math.round(Math.abs(dx));
  const height = Math.round(dy);
  return (
    target +
    (horizontal ? (dx < 0 ? " ← " : " → ") + horizontal : " here") +
    (height > 10 ? " · " + height + " above" : height < -15 ? " · " + -height + " below" : "")
  );
}

// Ten scheduled ticks plus the slower display and a response. The player's
// release travels through the same queue. A late edge can cost another window.
export const inputDelay = 10;
const edgeTicks = inputDelay + 9;
const windowTicks = 12;
const band = 12;
const reach = (scene: Scene, item: Pick<Idea, "w">) =>
  14 + item.w / 2 + windowTicks * walkSpeed * scene.dt;
type Motion = Pick<NonNullable<Runner["rising"]>, "hook" | "start" | "tick" | "tool" | "rise">;

function risePlan(scene: Scene, r: Runner, p: Point, item: Prop, motion: Motion) {
  const deck = firstCap(scene),
    bag = physical(item);
  const dx = bag.at.x - p.x;
  if (
    !deck ||
    !onCap(deck, p.x) ||
    motion.hook.y !== deck.y - 24 ||
    bag.at.y < deck.y ||
    bag.at.y >= standing ||
    Math.abs(dx) > reach(scene, item)
  )
    return;
  const path = bankPath(scene, r, p.x, bag.at.x);
  const up = { x: p.x, y: motion.hook.y };
  if (!path.clearRise(p, up)) return;
  if (path.touches(bag, p.x, Math.min(p.y, bag.at.y))) return { direction: 0, safe: true };
  if (p.y <= bag.at.y) return;
  const sign = Math.sign(dx);
  const speed = scene.dt * walkSpeed;
  const finish = p.x + sign * Math.max(0, Math.abs(dx) - band + speed);
  if (!onCap(deck, finish) || !path.clearRise(p, { x: finish, y: up.y })) return;

  // Predict only to the bag, using the active motion's own clock. Compression
  // on the bank does not consume height. A late bag may leave no usable lead.
  const { start, tool, rise } = motion;
  let y = p.y,
    vy = r.body.linvel().y;
  const heights = [y];
  for (let t = motion.tick; y > bag.at.y && t <= 320; t++) {
    vy = riseVelocity(tool, rise, start - y, t, vy);
    if (t > 36 && vy > 0 && tool !== "flap") break;
    vy += gravity * scene.dt;
    y = Math.min(standing, y + vy * scene.dt);
    heights.push(y);
  }
  const steps = heights.length - 1;
  const x = p.x + sign * Math.min(Math.abs(dx), steps * speed);
  if (!path.touches(bag, x, y)) return;
  const late = p.x + sign * (Math.max(Math.abs(dx), speed * edgeTicks) + speed * windowTicks);
  const until = steps - 2 * edgeTicks;
  let wait = 0;
  let safe = until >= 0 && onCap(deck, late);
  if (safe) {
    // A distant low obstacle may already be below our feet by the time
    // the earliest scheduled press reaches it. Sweep each slice in turn.
    const space = bankPath(scene, r, p.x, late);
    if (!space.clearRise(p, { x: late, y: up.y })) {
      // Delay the cue through compression if that gives sufficient headroom.
      // Check the envelope of all later starts, including an extra late edge.
      const clears = () => {
        for (let i = inputDelay + wait + 1; i < heights.length; i++) {
          const travel = Math.min(Math.abs(late - p.x), (i - inputDelay - wait) * speed);
          if (
            !space.clearRise(
              { x: p.x, y: heights[i - 1] },
              { x: p.x + sign * travel, y: heights[i] },
            )
          )
            return false;
        }
        return space.clearRise({ x: p.x, y }, { x: late, y: up.y });
      };
      while (wait <= Math.min(until, windowTicks) && !clears()) wait++;
      safe = wait <= Math.min(until, windowTicks);
    }
  }
  return { direction: sign, safe, wait, until };
}

// Ordered movement owns the window. Neither a browser frame nor a queued
// jump may start, reverse or reopen it. A late first supply can still bind.
export function sampleAscent(scene: Scene, seat: number, tick: number, direction: number) {
  const r = scene.racers[seat],
    a = r.firstAscent;
  if (!a || a.end) return;
  const end = (why: FirstAscent["end"]) => {
    a.end = why;
    a.stop = tick;
  };
  if (a.supplied) return end("supplied");
  if (r.chalk) {
    a.first ??= tick;
    a.target ??= r.chalk.item;
    return end(a.target === r.chalk.item ? "contact" : "lost");
  }
  const motion = r.rising;
  if (
    r.finished ||
    r.mode ||
    r.cargo ||
    r.layer ||
    r.rested !== bank ||
    r.descending ||
    a.item !== (r.tether?.tool ?? motion?.item)
  )
    return end("ended");
  const item = chalkSupply(scene, seat);
  if (a.target && a.target !== item) return end("lost");
  if (!item) return;
  const p = r.body.translation(),
    at = item.body.translation();
  if (!a.target) {
    a.first = tick;
    a.target = item;
  }
  if (p.y < at.y) {
    const above = { x: at.x, y: p.y };
    if (p.y < at.y - 40 || !item.body.collider(0).contactShape(r.shape.shape, above, 0, 1))
      return end("past");
  }
  if (!motion || a.tool === "line" || a.tool === "climb" || a.tool === "step") return;
  if (a.direction === undefined) {
    const plan = risePlan(scene, r, p, item, motion);
    if (!plan) return end("unsafe");
    a.direction = plan.direction;
    a.advice = !plan.safe ? undefined : plan.direction ? "steer" : "straight";
    if (a.advice === "steer") {
      a.steerAt = tick + plan.wait!;
      a.steerUntil = tick + plan.until!;
    }
  }
  const dx = at.x - p.x;
  const step = scene.dt * walkSpeed;
  const remaining = a.direction * dx;
  if (a.neutral === undefined && (remaining <= band || remaining <= step)) a.neutral = tick;
  // A new solid, a moved load or deliberate player departure can invalidate
  // the route. Check the remaining envelope without ever choosing a new side.
  const cap = firstCap(scene);
  const x = a.neutral === undefined ? p.x + a.direction * (remaining - band + step) : p.x;
  if (
    !cap ||
    !onCap(cap, p.x) ||
    !onCap(cap, x) ||
    !bankPath(scene, r, p.x, x).clearRise(p, { x, y: motion.hook.y })
  )
    return end("unsafe");
  if (
    a.advice === "steer" &&
    (a.neutral !== undefined ||
      (direction && (Math.sign(direction) !== a.direction || remaining <= step * edgeTicks)))
  )
    a.advice = "release";
}

export function ascentDirection(r: Runner) {
  const a = r.firstAscent;
  if (!a || a.end || a.direction === undefined || !r.rising || r.rising.item !== a.item) return;
  return a.neutral !== undefined ? 0 : a.direction;
}

export function riseAdvice(scene: Scene, seat: number) {
  const r = scene.racers[seat],
    a = r.firstAscent;
  if (!a || a.end || !a.target || a.target !== chalkSupply(scene, seat)) return;
  if (r.tether) {
    const name =
      a.item.creator !== undefined && a.item.creator !== seat
        ? "Shared rope"
        : r.tether.hit
          ? "Rope"
          : "Fire line";
    return r.tether.hit
      ? "Climbing · " + name + " · no steering"
      : "Firing · " + a.item.word + " · no steering";
  }
  if (!r.rising) return;
  if (a.tool === "step") return "Steps · keep straight";
  if (a.tool === "climb") return "Stay on pier";
  if (
    !a.advice ||
    (a.advice === "steer" &&
      (a.tick + r.rising.tick - 1 < a.steerAt! || a.tick + r.rising.tick - 1 > a.steerUntil!))
  )
    return;
  const cue =
    a.advice === "steer"
      ? "steer " + (a.direction! > 0 ? "right" : "left")
      : a.advice === "release"
        ? "release sides"
        : "stay straight";
  return a.item.word + " · Chalk · " + cue;
}

function launchAdvice(scene: Scene, seat: number, item: Prop, controls: Controls, where: string) {
  const r = scene.racers[seat],
    p = r.body.translation();
  const at = item.body.translation(),
    dx = at.x - p.x;
  if (r.firstAscent || at.y >= standing || Math.abs(dx) > reach(scene, item)) return;
  const release = releaseHint(controls);
  const rope = scene.ropeAt(p, r);
  const action = (verb: string) => (release ? release + " · " : "↑ ") + verb;
  if (rope)
    return (
      action(
        rope.tool.creator !== undefined && rope.tool.creator !== seat ? "Shared rope" : "Rope",
      ) +
      " · no steering · " +
      where
    );
  const hook = anchor(scene.terrain, p, 0);
  if (!hook || r.rested - hook.y - 24 > ascent) return;
  if (r.rig && firesLine(r.rig.name)) return action("Fire line") + " · no steering · " + where;
  const tool = r.rig ? "climb" : [...r.tools.keys()].find((k) => highTools.has(k));
  if (!tool || Math.abs(hook.x - p.x) >= 32) return;
  if (tool === "climb")
    return hasGrip(scene.terrain, p, hook)
      ? action("Stay on pier") + " · " + where
      : "Find pier · " + where;
  if (tool === "step") return action("Steps") + " · keep straight · " + where;
  const plan = risePlan(scene, r, p, item, { tool, tick: 0, hook, start: p.y, rise: p.y - hook.y });
  if (!plan?.safe) return (release ? release + " · " : "") + where + " · Align first";
  const then = plan.direction
    ? "then " + (plan.direction > 0 ? "right" : "left") + " to chalk"
    : "stay straight";
  return (release || "↑ Launch · " + then) + " · " + where;
}

// A player may launch wherever they choose. Test their current departure,
// never the CPU stopping range. In flight preserve the active action.
export function chalkAdvice(scene: Scene, seat: number, controls: Controls, millX: number) {
  const r = scene.racers[seat],
    p = r.body.translation();
  if (!onApproach(scene, r, p)) return;
  const item = chalkSupply(scene, seat);
  const bag = item && physical(item);
  const x = bag?.at.x ?? millX;
  const dx = x - p.x,
    sign = Math.sign(dx);
  if (!bag && (!r.chalk || Math.abs(dx) < 10)) return;
  const path = bankPath(scene, r, p.x, x);
  if (!bag && !path.obstacle) return;
  const where = distance(bag ? "Chalk" : "Mill", dx, bag ? p.y - bag.at.y : 0);
  const ready = scene.launchReady(r, p) && !r.ascending && !r.jumpBuffer && !r.stride;
  const launch = normalLaunch(scene, r, p.x);
  const onLine = launch === "Rope";
  const reaches = bag && launch && path.pickup(bag, p.x, 32);
  if (
    item &&
    bag &&
    ready &&
    Math.abs(standing - p.y) <= 2 &&
    (reaches || onLine || !path.reachable(bag))
  ) {
    const advice = launchAdvice(scene, seat, item, controls, where);
    if (advice) return advice;
  }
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
