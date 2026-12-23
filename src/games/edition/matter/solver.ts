import R from "@dimforge/rapier2d-deterministic-compat";

export type Point = { x: number; y: number };
export type Pose = Point & { angle: number; vx: number; vy: number; spin: number };
export type Box = Point & {
  id: number;
  width: number;
  height: number;
  angle?: number;
  vx?: number;
  vy?: number;
  spin?: number;
  dynamic?: boolean;
  mass?: number;
  sensor?: boolean;
};
export type Surface = {
  id: number;
  width: number;
  height: number;
  sensor: boolean;
  before: Pose;
  after: Pose;
};
export type Motion = {
  seat: number;
  dx: number;
  dy: number;
  pushes?: readonly (Point & { id: number })[];
};
export type Hit = { id: number; time: number; nx: number; ny: number; sensor: boolean };
export type SweepResult = Point & { hits: Hit[] };
export type Frame = {
  tick: number;
  surfaces: Surface[];
  seats: (SweepResult & { seat: number })[];
};
export type Field = { boxes: readonly Box[]; starts: readonly Point[]; gravity?: number };
export type Move = (request: Motion, start: Point, surfaces: readonly Surface[]) => SweepResult;
export const skin = 0.015;
export const dt = 1 / 60;
let initialized: Promise<void> | undefined;
export function initMatter() {
  initialized ??= R.init();
  return initialized;
}

function check(value: unknown): asserts value {
  if (!value) throw new RangeError("Invalid matter state");
}

function point(p: Point) {
  check(Number.isFinite(p.x) && Number.isFinite(p.y));
  return { x: p.x, y: p.y };
}
function dimensions(width: number, height: number) {
  check(Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0);
}

// TECH-04: a vertical 0.64 by 1.20 m capsule, independent of the artwork.
// Sweep against prop motion only. Other seats never enter this query.
const runner = new R.Capsule(0.28, 0.32);
export function sweep(start: Point, delta: Point, surfaces: readonly Surface[]): SweepResult {
  const pos = point(start);
  point(delta);
  const hits = new Map<number, Hit>();
  let slices = 1;
  const shapes = surfaces.map((surface) => {
    const { before, after, width, height } = surface;
    point(before);
    point(after);
    dimensions(width, height);
    let turn = (after.angle - before.angle) % (2 * Math.PI);
    if (turn > Math.PI) turn -= 2 * Math.PI;
    if (turn < -Math.PI) turn += 2 * Math.PI;
    // Limit each tip arc to one skin width. Within a slice approximate
    // rotation by the local displacement at the closest surface point.
    slices = Math.max(slices, Math.ceil((Math.abs(turn) * Math.hypot(width, height)) / (2 * skin)));
    return { surface, turn, shape: new R.Cuboid(width / 2, height / 2) };
  });
  check(slices <= 128);
  for (let slice = 0; slice < slices; slice++) {
    const end = (slice + 1) / slices;
    let time = slice / slices;
    let motion = { x: delta.x / slices, y: delta.y / slices };
    for (let pass = 0; pass < 4 && time < end; pass++) {
      const span = end - time;
      const contacts = [];
      for (const { surface, turn, shape } of shapes) {
        const { before, after, id, sensor } = surface;
        const dx = after.x - before.x,
          dy = after.y - before.y;
        const center = { x: before.x + time * dx, y: before.y + time * dy };
        const angle = before.angle + turn * time;
        const travel = { x: span * dx, y: span * dy };
        if (turn) {
          const nearest = shape.projectPoint(center, angle, pos, false).point;
          travel.x -= turn * span * (nearest.y - center.y);
          travel.y += turn * span * (nearest.x - center.x);
        }
        const cast = runner.castShape(
          pos,
          0,
          motion,
          shape,
          center,
          angle,
          travel,
          sensor ? 0 : skin,
          1,
          false,
        );
        if (!cast) continue;
        // normal1 is the capsule's local outward normal. Its orientation
        // is always zero, so reversing it gives the world support normal.
        const nx = -cast.normal1.x,
          ny = -cast.normal1.y;
        const fraction = cast.time_of_impact;
        check([nx, ny, fraction].every(Number.isFinite) && fraction >= 0 && fraction <= 1);
        const approach = (motion.x - travel.x) * nx + (motion.y - travel.y) * ny;
        if (approach >= -1e-7) continue;
        const hit = { id, time: time + span * fraction, nx, ny, sensor };
        contacts.push({ hit, fraction, approach });
      }
      contacts.sort((a, b) => a.fraction - b.fraction || a.hit.id - b.hit.id);
      const block = contacts.find((c) => !c.hit.sensor);
      const fraction = block?.fraction ?? 1;
      for (const { hit, fraction: f } of contacts) {
        if (f > fraction) break;
        if (!hits.has(hit.id)) hits.set(hit.id, hit);
      }
      pos.x += motion.x * fraction;
      pos.y += motion.y * fraction;
      if (!block) break;
      time = block.hit.time;
      motion = {
        x: (1 - fraction) * (motion.x - block.approach * block.hit.nx),
        y: (1 - fraction) * (motion.y - block.approach * block.hit.ny),
      };
    }
  }
  return { ...point(pos), hits: [...hits.values()] };
}
