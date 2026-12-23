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
        const initial =
          cast ?? (!sensor && runner.contactShape(pos, 0, shape, center, angle, skin + 0.0001));
        if (!initial) continue;
        // Wide, nearly touching faces can give noisy iterative cast normals.
        // Project the capsule's supporting segment onto the face at impact.
        // Keep Rapier's normal at a corner where that projection misses.
        let nx = -initial.normal1.x,
          ny = -initial.normal1.y;
        let fraction = cast?.time_of_impact ?? 0;
        const vx = motion.x - travel.x,
          vy = motion.y - travel.y;
        const rx = pos.x - center.x + fraction * vx,
          ry = pos.y - center.y + fraction * vy;
        const c = Math.fround(Math.cos(angle)),
          s = Math.fround(Math.sin(angle));
        let plane: number | undefined;
        for (const [x, y, length, width] of [
          [c, s, surface.width, surface.height],
          [-s, c, surface.height, surface.width],
        ]) {
          const axis = rx * x + ry * y;
          const offset = length / 2 + 0.28 * Math.abs(y) + 0.32 + (sensor ? 0 : skin);
          if (Math.abs(Math.abs(axis) - offset) > 0.005) continue;
          const along = (ry - 0.28 * Math.sign(y * axis)) * x - rx * y;
          if (Math.abs(along) > width / 2 + (y === 0 ? 0.28 : 0)) continue;
          nx = Math.sign(axis) * x;
          ny = Math.sign(axis) * y;
          plane = offset;
          break;
        }
        check([nx, ny, fraction].every(Number.isFinite) && fraction >= 0 && fraction <= 1);
        const approach = vx * nx + vy * ny;
        if (approach >= -1e-7) continue;
        if (plane !== undefined) {
          const gap = (pos.x - center.x) * nx + (pos.y - center.y) * ny - plane;
          fraction = Math.min(1, Math.max(0, -gap / approach));
        }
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

// Quantize only at command boundaries. Never round an integrated pose.
export function command(value: number) {
  check(Number.isFinite(value));
  const units = Math.round(value * 1024);
  check(Number.isInteger(units) && units >= -2147483648 && units <= 2147483647);
  return units / 1024;
}
export function angleCommand(angle: number) {
  const turn = Math.PI * 2;
  check(Number.isFinite(angle));
  const units = Math.round(((angle % turn) / turn) * 65536) & 65535;
  return (units * turn) / 65536;
}
function pose(body: R.RigidBody): Pose {
  const { x, y } = point(body.translation());
  const { x: vx, y: vy } = point(body.linvel());
  const angle = body.rotation(),
    spin = body.angvel();
  check(Number.isFinite(angle) && Number.isFinite(spin));
  return { x, y, angle, vx, vy, spin };
}
type Binding = { id: number; handle: number };
export type Snapshot = {
  version: 1;
  tick: number;
  bytes: Uint8Array;
  bindings: Binding[];
  seats: Point[];
};
const validId = (id: number) => Number.isSafeInteger(id) && id >= 0;

function runWorld(world: R.World, bindings: Binding[], starts: Point[], tick = 0) {
  check(starts.length === 6 && validId(tick));
  check(world.timestep === Math.fround(dt) && bindings.length === world.bodies.len());
  check(new Set(bindings.map((b) => b.handle)).size === bindings.length);
  point(world.gravity);
  const bodies = bindings.map(({ id, handle }, i) => {
    check(validId(id) && (!i || id > bindings[i - 1].id));
    const body = world.getRigidBody(handle);
    check(body && body.numColliders() === 1);
    const shape = body.collider(0);
    const extent = shape.halfExtents();
    check(extent);
    const { x, y } = extent;
    const width = x * 2,
      height = y * 2;
    dimensions(width, height);
    return { id, body, width, height, sensor: shape.isSensor() };
  });
  function surfaces(previous?: Surface[]): Surface[] {
    return bodies.map(({ id, body, width, height, sensor }, i) => {
      const after = pose(body);
      return { id, width, height, sensor, before: previous?.[i].after ?? after, after };
    });
  }
  const movable = new Set(bodies.filter((b) => b.body.isDynamic()).map((b) => b.id));
  let current: Frame = {
    tick,
    surfaces: surfaces(),
    seats: Array.from(starts, (p, seat) => ({ ...point(p), seat, hits: [] })),
  };
  let stopped = false;
  function dispose() {
    if (!stopped) world.free();
    stopped = true;
  }
  return {
    dispose,
    get tick() {
      return current.tick;
    },
    frame: () => structuredClone(current),
    snapshot(): Snapshot {
      check(!stopped);
      return {
        version: 1,
        tick: current.tick,
        bytes: world.takeSnapshot(),
        bindings: structuredClone(bindings),
        seats: current.seats.map(point),
      };
    },
    step(requests: readonly Motion[], move?: Move): Frame {
      check(!stopped && requests.length === 6 && validId(current.tick + 1));
      // Validate the entire tick before a force can touch a body. Sum in
      // integer-quantized units and apply once per body in creation order.
      const forces = new Map<number, Point>();
      const input = requests
        .toSorted((a, b) => a.seat - b.seat)
        .map((r, seat) => {
          check(r.seat === seat);
          for (const push of r.pushes ?? []) {
            check(movable.has(push.id));
            const f = forces.get(push.id) ?? { x: 0, y: 0 };
            f.x += command(push.x);
            f.y += command(push.y);
            forces.set(push.id, f);
          }
          const dx = command(r.dx),
            dy = command(r.dy);
          const scale = Math.max(1, Math.hypot(dx, dy) / (24 * dt));
          return { seat, dx: dx / scale, dy: dy / scale };
        });
      try {
        for (const { id, body, width, height } of bodies) {
          if (!body.isDynamic()) continue;
          const force = forces.get(id);
          if (force) body.applyImpulse({ x: force.x * dt, y: force.y * dt }, true);
          const v = body.linvel();
          const speed = Math.hypot(v.x, v.y);
          if (speed > 24) body.setLinvel({ x: (v.x * 24) / speed, y: (v.y * 24) / speed }, true);
          const spin = body.angvel(),
            limit = 48 / Math.hypot(width, height);
          if (Math.abs(spin) > limit) body.setAngvel(Math.sign(spin) * limit, true);
        }
        world.step();
        const field = surfaces(current.surfaces);
        const seats = input.map((r) => {
          const start = point(current.seats[r.seat]);
          const result = move ? move(r, start, field) : sweep(start, { x: r.dx, y: r.dy }, field);
          point(result);
          return { ...result, seat: r.seat };
        });
        current = { tick: current.tick + 1, surfaces: field, seats };
        return structuredClone(current);
      } catch (error) {
        // After stepping, never resume a world with partially applied travel.
        dispose();
        throw error;
      }
    },
  };
}

export async function createMatter(field: Field) {
  await initMatter();
  const gravity = command(field.gravity ?? 24);
  check(gravity >= 0 && field.starts.length === 6);
  const starts = field.starts.map((p) => ({ x: command(p.x), y: command(p.y) }));
  const world = new R.World({ x: 0, y: -gravity });
  try {
    world.timestep = dt;
    world.maxCcdSubsteps = 4;
    const bindings = field.boxes
      .toSorted((a, b) => a.id - b.id)
      .map((box, i, sorted) => {
        check(validId(box.id) && (!i || box.id !== sorted[i - 1].id));
        const width = command(box.width),
          height = command(box.height);
        dimensions(width, height);
        const desc = box.dynamic ? R.RigidBodyDesc.dynamic() : R.RigidBodyDesc.fixed();
        desc
          .setTranslation(command(box.x), command(box.y))
          .setRotation(angleCommand(box.angle ?? 0))
          .setLinvel(command(box.vx ?? 0), command(box.vy ?? 0))
          .setAngvel(command(box.spin ?? 0))
          .setCcdEnabled(!!box.dynamic);
        const body = world.createRigidBody(desc);
        const mass = command(box.mass ?? 1);
        check(mass > 0);
        world.createCollider(
          R.ColliderDesc.cuboid(width / 2, height / 2)
            .setSensor(!!box.sensor)
            .setMass(mass),
          body,
        );
        return { id: box.id, handle: body.handle };
      });
    return runWorld(world, bindings, starts);
  } catch (error) {
    world.free();
    throw error;
  }
}

// Local worker checkpoints only. Never deserialize an untrusted wire payload.
export async function restoreMatter(saved: Snapshot) {
  await initMatter();
  check(saved.version === 1 && saved.bytes instanceof Uint8Array && saved.bytes.length > 0);
  const world = R.World.restoreSnapshot(saved.bytes);
  check(world);
  try {
    return runWorld(world, structuredClone(saved.bindings), saved.seats, saved.tick);
  } catch (error) {
    world.free();
    throw error;
  }
}
