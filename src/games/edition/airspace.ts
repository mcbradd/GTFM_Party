import { archRadius, foundation } from "./foundations";

// Preserve module initialization order.

import R from "@dimforge/rapier2d-deterministic-compat";
import { ceiling, pitch, type Shelf } from "./collapse";
import type { Point, Prop } from "./river";

// Preserve module initialization order.

import type { Binding } from "./attachments";
import type { generateTerrain } from "./terrain";

// More than the tallest adjacent rise (including its height variation),
// less than two full storeys. A fresh craft cannot reset this allowance.
export const ascent = 600;
export { firesLine, hooks as rigs } from "./raceTools";
// Motor, hand-over-hand, and planted tools have different cadences.
export function climbSpeed(kit: string, tick: number) {
  if (kit === "ascender") return Math.min(290, 100 + tick * 4);
  if (kit.startsWith("ice ")) return tick % 60 < 17 ? 0 : 355;
  if (kit.startsWith("piton")) return tick % 90 < 30 ? 0 : 380;
  if (kit === "climbing claws" || kit === "crampons" || kit === "climbing spikes")
    return 263 + 110 * Math.sin((tick * Math.PI) / 12);
  if (kit === "climbing harness" || kit === "belay device") return 245;
  return 310;
}

export type LineHit = { point: Point; top: Point; item?: Prop; collider?: R.Collider };
export type Line = {
  attachmentPoint: "Multiple";
  rigidity: 3;
  origin: Point;
  tool: Prop;
  head: Point;
  aim: Point;
  hit?: LineHit;
  binding?: Binding;
  local?: Point;
  ticks: number;
};

type Terrain = ReturnType<typeof generateTerrain>;
export const gripTolerance = 14;
const pierOffset = (s: Shelf) => archRadius(s) - 15;
// Require a continuous grip from the takeoff to this particular cap.
// Use the solid cores drawn by foundations.ts, excluding arch openings,
// projecting beams and the eroded edges of the cliff.
export function hasGrip(t: Terrain, pos: Point, hook: Point) {
  return t.shelves.some(
    (s) =>
      s.kind !== "balcony" &&
      s.y === hook.y + 24 &&
      hook.x >= s.x &&
      hook.x <= s.x + s.width &&
      s.bearings.some((b) => {
        if (pos.y + 24 > b.floor + 2) return false;
        const dx = Math.abs(pos.x - b.x);
        switch (s.kind) {
          case "crag":
            return dx <= 63;
          case "stones":
            return dx <= 21;
          case "left":
          case "pine":
            return Math.abs(dx - 42) <= 17;
          default: {
            return Math.abs(dx - pierOffset(s)) <= gripTolerance;
          }
        }
      }),
  );
}

export function anchor(t: Terrain, pos: Point, direction: number) {
  let best: Point | undefined,
    score = Infinity;
  for (const p of t.shelves) {
    // A short jump never diverts a launch intended for the next main deck.
    // Fired lines still hit the first physical surface in castLine.
    if (p.kind === "balcony") continue;
    const rise = pos.y + 24 - p.y;
    if (rise < 70 || rise > ascent - 8) continue;
    const x = Math.min(p.x + p.width - 22, Math.max(p.x + 22, pos.x));
    const dx = x - pos.x;
    if (Math.abs(dx) > pitch + 50 || (direction && dx * direction < -12)) continue;
    const weight = rise + Math.abs(dx) * (direction ? 0.45 : 4) - (dx * direction > 30 ? 300 : 0);
    if (weight < score) {
      score = weight;
      best = { x, y: p.y - 24 };
    }
  }
  return best;
}

export type Pier = "left" | "right";
type Grips = Partial<Record<Pier, number>>;

// A neutral launch must resolve to this particular cap from a real floor.
// A wall in the background can extend below the walkable bank into a gap.
export function millGrips(t: Terrain, floorY: number, contact?: Point): Grips {
  const grips: Grips = {};
  for (const cap of t.shelves) {
    if (cap.kind !== "mill" && cap.kind !== "viaduct") continue;
    for (const b of cap.bearings) {
      const ground = b.foot === "bank" || b.foot === "bed";
      if ((ground ? t.bank : b.floor) !== floorY || floorY - cap.y > ascent) continue;
      for (const side of ["left", "right"] as const) {
        const center = b.x + (side === "left" ? -1 : 1) * pierOffset(cap);
        const at = contact ?? { x: center, y: floorY - 24 };
        const x = at.x;
        if (Math.abs(x - center) > gripTolerance || Math.abs(at.y + 24 - floorY) > 2) continue;
        if (ground) {
          const path = t.path;
          if (
            !path ||
            x < path.creek.right ||
            path.solids.some((s) => x >= s.x && x <= s.x + s.width)
          )
            continue;
        } else if (
          b.foot !== "viaduct" ||
          !t.shelves.some(
            (p) => p.kind === b.foot && p.y === floorY && x >= p.x && x <= p.x + p.width,
          )
        )
          continue;
        const hook = anchor(t, at, 0);
        if (
          hook &&
          hook.y + 24 === cap.y &&
          hook.x >= cap.x &&
          hook.x <= cap.x + cap.width &&
          Math.abs(hook.x - x) < 32 &&
          hasGrip(t, at, hook)
        )
          grips[side] = center;
      }
    }
  }
  return grips;
}

// Both faces are usable without a reservation. An existing local preference
// survives a small change at the midpoint but never a step into either band.
export function nearerPier(grips: Grips, x: number, preferred?: Pier): Pier | undefined {
  const { left, right } = grips;
  if (left === undefined) return right === undefined ? undefined : "right";
  if (right === undefined) return "left";
  const l = Math.max(0, Math.abs(x - left) - gripTolerance);
  const r = Math.max(0, Math.abs(x - right) - gripTolerance);
  if (!l) return "left";
  if (!r) return "right";
  if (preferred && Math.abs(l - r) <= gripTolerance) return preferred;
  return l === r ? undefined : l < r ? "left" : "right";
}

// Aircraft occupy the structural plane too. Keep the opening inside
// arches clear. A truss has cross-bracing, and cannot be flown through.
export function airspace(
  t: Terrain,
  bounds: { left: number; right: number },
  bank: number,
  water: number,
) {
  let shelf: Terrain["shelves"][number] | undefined;
  const boxes: {
    center: Point;
    shape: R.Cuboid;
    w: number;
    h: number;
    shelf?: Terrain["shelves"][number];
    liquid: boolean;
  }[] = [];
  function box(x: number, y: number, w: number, h: number, liquid = false) {
    boxes.push({
      center: { x: x + w / 2, y: y + h / 2 },
      shelf,
      liquid,
      shape: new R.Cuboid(w / 2, h / 2),
      w: w / 2,
      h: h / 2,
    });
  }
  box(bounds.left, ceiling - 80, bounds.right - bounds.left, 80);
  for (const edge of [bounds.left - 80, bounds.right]) box(edge, ceiling, 80, water - ceiling);
  const path = t.path;
  if (!path) throw Error("Flight requires extended terrain");
  const creek = path.creek;
  box(bounds.left, bank, t.near - bounds.left, 200);
  box(t.far, bank, creek.left - t.far, 200);
  box(creek.right, bank, bounds.right - creek.right, 200);

  box(bounds.left, water, bounds.right - bounds.left, creek.floor - water, true);
  box(bounds.left, creek.floor, bounds.right - bounds.left, 60);
  for (const p of [...path.solids, ...t.shoals]) box(p.x, p.y, p.width, p.bottom - p.y);
  for (const p of t.ledges) box(p.x, p.y, p.width, 24);
  const [gates, deck, channel] = t.ledges;
  box(gates.x, gates.y, gates.width, t.base - gates.y);
  const { house, wheel } = t;
  box(house.x, house.y, house.width, house.height);
  if (t.generation >= 9)
    box(wheel.x - wheel.size / 2, wheel.bottom - wheel.size, wheel.size, wheel.size);
  else box(channel.x - 4, channel.y, 100, deck.y + 55 - channel.y);
  for (const p of [channel, deck]) {
    const floor = p === channel ? deck : gates;
    for (const edge of [p.x, p.x + p.width - 64]) box(edge, p.y, 64, floor.y - p.y);
  }
  for (const p of t.shelves) {
    shelf = p;
    foundation(p, t.seed, box);
  }
  const still = { x: 0, y: 0 };
  // Sweep each segment, not just the end of the shot. All solid layers
  // participate. The first shape owns the contact, even on an oblique shot.
  function castLine(from: Point, to: Point, objects: Prop[], wet: boolean, dt: number) {
    const v = { x: to.x - from.x, y: to.y - from.y };
    const ray = new R.Ray(from, v);
    let first = 1;
    let hit: LineHit | undefined;
    for (const b of boxes) {
      if (wet && b.liquid) continue;
      if (
        Math.abs(b.center.x - from.x) > b.w + Math.abs(v.x) ||
        Math.abs(b.center.y - from.y) > b.h + Math.abs(v.y)
      )
        continue;
      const time = b.shape.castRay(ray, b.center, 0, first, true);
      if (time < 0 || (hit && time >= first)) continue;
      first = time;
      const point = ray.pointAt(time);
      // The cap belongs to the support we struck, not the shelf we aimed at.
      const cap = b.shelf;
      const top = cap
        ? { x: Math.max(cap.x + 18, Math.min(cap.x + cap.width - 18, point.x)), y: cap.y }
        : { x: point.x, y: b.center.y - b.h };
      hit = { point, top };
    }
    for (const item of objects) {
      if (item.pickupOnly || !item.body.isEnabled()) continue;
      const speed = item.body.linvel();
      const relative = new R.Ray(from, { x: v.x - speed.x * dt, y: v.y - speed.y * dt });
      for (let i = 0; i < item.body.numColliders(); i++) {
        const collider = item.body.collider(i);
        if (!collider.isEnabled() || collider.isSensor()) continue;
        const time = collider.castRay(relative, first, true);
        if (time < 0 || (hit && time >= first)) continue;
        first = time;
        const point = relative.pointAt(time);
        hit = { point, top: point, item, collider };
      }
    }
    return hit;
  }

  // Sweep the entire moving hull independently of the one-way pedestrian mask.
  function sweep(body: R.RigidBody, dt: number, objects: Prop[], ignore?: Prop) {
    const pos = body.translation(),
      v = body.linvel(),
      angle = body.rotation();
    const hull = body.collider(0).shape;
    const extent = ignore ? Math.hypot(ignore.w, ignore.h) / 2 : 28;
    const radius = extent + Math.hypot(v.x, v.y) * dt + 2;
    let time = dt,
      normal: (Point & { time: number }) | undefined;
    function test(shape: R.Shape, at: Point, rot: number, velocity: Point) {
      // A build may have been placed in front of a background support.
      // It cannot take off through the support even when already embedded.
      if (Math.abs(v.x) + Math.abs(v.y) > 1) {
        const inside = hull.contactShape(pos, angle, shape, at, rot, 0);
        if (inside && inside.distance < -1) {
          const speed = Math.hypot(v.x, v.y);
          normal = { x: v.x / speed, y: v.y / speed, time: 0 };
          time = 0;
          return;
        }
      }
      const hit = hull.castShape(pos, angle, v, shape, at, rot, velocity, 0, time, false);
      if (!hit) return;
      const { x, y } = hit.normal1;
      const nx = x * Math.cos(angle) - y * Math.sin(angle),
        ny = x * Math.sin(angle) + y * Math.cos(angle);
      if (nx * (v.x - velocity.x) + ny * (v.y - velocity.y) < 0.1) return;
      time = hit.time_of_impact;
      normal = { x: nx, y: ny, time };
    }
    for (const b of boxes) {
      if (
        Math.abs(b.center.x - pos.x) <= radius + b.w &&
        Math.abs(b.center.y - pos.y) <= radius + b.h
      )
        test(b.shape, b.center, 0, still);
    }
    for (const item of objects) {
      if (item === ignore || item.pickupOnly || item.passage || !item.body.isEnabled()) continue;
      const at = item.body.translation();
      const speed = item.body.linvel();
      if (
        Math.hypot(at.x - pos.x, at.y - pos.y) <=
        radius + Math.hypot(item.w, item.h) / 2 + Math.hypot(speed.x, speed.y) * dt
      )
        test(item.body.collider(0).shape, at, item.body.rotation(), speed);
    }
    return normal;
  }
  return { sweep, castLine };
}
