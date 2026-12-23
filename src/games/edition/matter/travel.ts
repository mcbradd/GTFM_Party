import {
  dt,
  type Point,
  type Pose,
  type Surface,
  type SweepResult,
  skin,
  sweep,
} from "./solver.ts";

export type TravelInput = { axis: number; jump: boolean; grip?: boolean };
type Contact = { id: number; local: Point; normal: Point };
export type Rider = SweepResult & {
  vx: number;
  vy: number;
  pace: number;
  support?: Contact;
  grip?: Contact;
  carry: Point;
  displacement: Point;
  grace: number;
  buffer: number;
  held: boolean;
  jumped: boolean;
  lift?: number;
  carrierY: number;
};

export function startTravel({ x, y }: Point): Rider {
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new RangeError("Invalid travel start");
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    pace: 0,
    carry: { x: 0, y: 0 },
    displacement: { x: 0, y: 0 },
    hits: [],
    grace: 0,
    buffer: 0,
    held: false,
    jumped: false,
    carrierY: 0,
  };
}

// cos(42 degrees), allowing for the solver's float32 normals.
const walkable = 0.74313;
const radius = 0.32 + skin;
const halfSegment = 0.28;
const difference = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y });

// Fold to [-pi/2, pi/2] before evaluating. Fixed coefficients keep support
// transforms independent of platform libm; error < 1e-9 across a turn.
function sine(angle: number) {
  let x = angle % (2 * Math.PI);
  if (x > Math.PI) x -= 2 * Math.PI;
  if (x < -Math.PI) x += 2 * Math.PI;
  if (x > Math.PI / 2) x = Math.PI - x;
  if (x < -Math.PI / 2) x = -Math.PI - x;
  let polynomial = 1;
  for (let n = 15; n >= 3; n -= 2) polynomial = 1 - (x * x * polynomial) / (n * (n - 1));
  return x * polynomial;
}
function rotate(point: Point, angle: number) {
  const s = sine(angle),
    c = sine(angle + Math.PI / 2);
  return { x: c * point.x - s * point.y, y: s * point.x + c * point.y };
}
function transform(local: Point, pose: Pose) {
  const offset = rotate(local, pose.angle);
  return { x: pose.x + offset.x, y: pose.y + offset.y };
}
function motion(contact: Contact, body: Surface) {
  return difference(transform(contact.local, body.after), transform(contact.local, body.before));
}

// Only test support at a *single* pose. Replaying the deck's motion during
// the probe would apply its translation and rotation to the rider twice.
function ground(p: Point, surfaces: readonly Surface[], reach: number, when: "before" | "after") {
  const solids = surfaces
    .filter((s) => !s.sensor)
    .map((s) => ({ ...s, before: s[when], after: s[when] }));
  const hit = sweep(p, { x: 0, y: -reach }, solids).hits[0];
  if (!hit) return;
  const body = solids.find((s) => s.id === hit.id);
  if (!body) return;
  let y = p.y - hit.time * reach;
  let normal = { x: hit.nx, y: hit.ny };
  // Near zero separation a cast normal can be noisy, especially on very
  // long thin decks. On the face interior use the exact contact plane.
  const pose = body.after;
  const up = rotate({ x: 0, y: 1 }, pose.angle);
  if (up.y > 0.5) {
    const plane = pose.y + halfSegment + (body.height / 2 + radius - (p.x - pose.x) * up.x) / up.y;
    const face = (p.x - pose.x - up.x * (radius + body.height / 2)) / up.y;
    if (Math.abs(face) <= body.width / 2 && plane <= p.y + skin && plane >= p.y - reach - 1e-7) {
      normal = up;
      y = plane;
    }
  }
  if (normal.y < walkable) return;
  const point = { x: p.x - radius * normal.x, y: y - halfSegment - radius * normal.y };
  const local = rotate(difference(point, body.after), -body.after.angle);
  return { y, contact: { id: hit.id, local, normal } };
}

// A hand can hold a nearby top corner, never the middle of a wall.
function ledge(p: Point, body: Surface, side: number): Contact | undefined {
  const pos = rotate(difference(p, body.after), -body.after.angle);
  const local = { x: (side * body.width) / 2, y: body.height / 2 };
  const normal = rotate({ x: side, y: 0 }, body.after.angle);
  if (
    Math.abs(pos.x - local.x - side * radius) > skin ||
    local.y < pos.y ||
    local.y - pos.y > 0.6 ||
    Math.abs(normal.y) > 0.25
  )
    return;
  return { id: body.id, local, normal };
}

function approach(value: number, target: number, acceleration: number) {
  return value + Math.max(-acceleration * dt, Math.min(acceleration * dt, target - value));
}

// One independent controller per seat, after the shared rigid-body step.
// Velocities are world m/s. Pace is relative to the current walking plane.
export function travel(prev: Rider, input: TravelInput, surfaces: readonly Surface[]): Rider {
  if (
    !Number.isFinite(input.axis) ||
    Math.abs(input.axis) > 1 ||
    typeof input.jump !== "boolean" ||
    (input.grip !== undefined && typeof input.grip !== "boolean")
  )
    throw new RangeError("Invalid travel input");
  const support =
    prev.support ??
    (!prev.grip && prev.vy === 0 ? ground(prev, surfaces, 0.002, "before")?.contact : undefined);
  const anchor = support ?? prev.grip;
  const body = anchor && surfaces.find((s) => s.id === anchor.id && !s.sensor);
  const carry = anchor && body ? motion(anchor, body) : { x: 0, y: 0 };
  const hanging = !!(prev.grip && body && input.grip);
  const walking = !!(support && body);
  const buffer = input.jump && !prev.held ? 8 : prev.buffer;
  const jumped = buffer > 0 && (!!body || prev.grace > 0);
  const target = input.axis * 5.4;
  const pace = walking ? approach(prev.pace, target, 30) : 0;
  const carrierY = body ? carry.y / dt : prev.carrierY;
  let vx = approach(prev.vx, target, 20),
    vy = prev.vy - 24 * dt;
  let lift = prev.lift;
  if (support && body) {
    // The capsule stays vertical. As its contact plane turns, the centre
    // of the lower cap must rotate around the planted foot as well.
    const normal = jumped
      ? support.normal
      : rotate(support.normal, body.after.angle - body.before.angle);
    const shift = difference(normal, support.normal);
    vx = (carry.x + radius * shift.x) / dt + normal.y * pace;
    vy = (carry.y + radius * shift.y) / dt - normal.x * pace;
  } else if (hanging || (prev.grip && body && jumped)) {
    vx = carry.x / dt;
    vy = carrierY;
  }
  if (jumped) {
    lift = carrierY;
    vy = lift + 9;
  } else if (lift !== undefined && !input.jump) {
    vy = Math.min(vy, lift + 4.5);
    lift = undefined;
  }
  const scale = 24 / Math.max(24, Math.sqrt(vx * vx + vy * vy));
  vx *= scale;
  vy *= scale;
  // A tangent path above a translating face cannot enter its supporting
  // half-space. Avoid a near-zero-length cast there: float32 normal noise
  // would otherwise turn level travel into a series of false impacts.
  let obstacles = surfaces;
  if (walking && support && body && body.before.angle === body.after.angle) {
    const n = support.normal;
    const inward = (vx * dt - carry.x) * n.x + (vy * dt - carry.y) * n.y;
    if (inward >= -1e-8) obstacles = surfaces.filter((s) => s !== body);
  }
  let move = sweep(prev, { x: vx * dt, y: vy * dt }, obstacles);
  // A shape cast slides along a steep wall too. Stop the uphill component
  // at first contact instead of turning horizontal input into a wall climb.
  const steep = move.hits.find((h) => !h.sensor && h.ny < walkable && h.ny > 0 && h.nx * vx < 0);
  if (steep && vy <= 0 && move.y > prev.y + 0.00001) {
    vx *= steep.time;
    move = sweep(prev, { x: vx * dt, y: vy * dt }, obstacles);
  }
  const landing =
    jumped || (!walking && vy > 0)
      ? undefined
      : ground(move, surfaces, prev.support && vy <= 0 ? 0.1 : walking ? skin : 0.002, "after");
  let grip: Contact | undefined;
  if (!landing && !jumped && input.grip) {
    if (prev.grip && body) grip = ledge(move, body, Math.sign(prev.grip.local.x));
    else if (vy <= 0) {
      const hit = move.hits.find(
        (h) => !h.sensor && Math.abs(h.ny) < 0.25 && input.axis * h.nx < 0,
      );
      const wall = hit && surfaces.find((s) => s.id === hit.id);
      if (wall && hit) grip = ledge(move, wall, Math.sign(hit.nx));
    }
  }
  const y = landing?.y ?? move.y;
  if (grip || landing) {
    lift = undefined;
    if (!walking || grip) vy = carry.y / dt;
    if (grip) vx = carry.x / dt;
  }
  for (const hit of move.hits) {
    if (hit.sensor) continue;
    if (hit.ny < -0.5 && vy > 0) vy = 0;
    if (Math.abs(hit.ny) < 0.25 && vx * hit.nx < 0) vx = 0;
  }
  return {
    x: move.x,
    y,
    vx,
    vy,
    pace: landing ? (walking ? pace : vx * landing.contact.normal.y) : 0,
    hits: move.hits,
    carry,
    displacement: { x: move.x - prev.x, y: y - prev.y },
    support: landing?.contact,
    grip,
    held: input.jump,
    jumped,
    lift,
    carrierY,
    grace: landing || grip ? 6 : jumped ? 0 : Math.max(0, prev.grace - 1),
    buffer: jumped ? 0 : Math.max(0, buffer - 1),
  };
}
