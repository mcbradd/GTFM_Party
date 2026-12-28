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
  if (!hit || hit.ny < walkable) return;
  const body = solids.find((s) => s.id === hit.id);
  if (!body) return;
  const y = p.y - hit.time * reach;
  const normal = { x: hit.nx, y: hit.ny };
  const point = { x: p.x - radius * normal.x, y: y - halfSegment - radius * normal.y };
  const local = rotate(difference(point, body.after), -body.after.angle);
  return { y, contact: { id: hit.id, local, normal } };
}

// A rounded cap can still roll off a corner after its foot has left the
// deck. Only a real face below the foot can launch the next jump. Check
// the same face at both ends of a rotating platform's step.
function footing(p: Point, body: Surface) {
  const cap = rotate(difference({ x: p.x, y: p.y - halfSegment }, body.before), -body.before.angle);
  const width = body.width / 2,
    height = body.height / 2;
  const local = {
    x: Math.max(-width, Math.min(width, cap.x)),
    y: Math.max(-height, Math.min(height, cap.y)),
  };
  const { x, y } = difference(cap, local);
  const distance = Math.sqrt(x * x + y * y);
  if (Math.abs(distance - radius) > 0.002) return;
  const bearing = { x: x / distance, y: y / distance };
  const normal = rotate(bearing, body.before.angle);
  if (normal.y < walkable) return;
  const face = (x === 0 || y === 0) && rotate(bearing, body.after.angle).y >= walkable;
  return { id: body.id, local, normal, face };
}

function approach(value: number, target: number, acceleration: number) {
  return value + Math.max(-acceleration * dt, Math.min(acceleration * dt, target - value));
}

// One independent controller per seat, after the shared rigid-body step.
// Velocities are world m/s. Pace is relative to the current walking plane.
export function travel(
  prev: Rider,
  input: TravelInput,
  surfaces: readonly Surface[],
  sprint = false,
): Rider {
  if (
    !Number.isFinite(input.axis) ||
    Math.abs(input.axis) > 1 ||
    typeof input.jump !== "boolean" ||
    (input.grip !== undefined && typeof input.grip !== "boolean")
  )
    throw new RangeError("Invalid travel input");
  // A prior contact is a reason to probe, never a grant. Old grip and
  // grace fields remain readable for compatibility and have no effect.
  const candidate =
    prev.support ?? (prev.vy === 0 ? ground(prev, surfaces, 0.002, "before")?.contact : undefined);
  const body = candidate && surfaces.find((s) => s.id === candidate.id && !s.sensor);
  const contact = body && footing(prev, body);
  // Keep the downhill roll as the feet leave a deck. A corner cannot
  // redirect an incoming rider up onto that same deck.
  const support =
    contact && (contact.face || (prev.support && contact.normal.x * prev.pace > 0))
      ? contact
      : undefined;
  const carry = support && body ? motion(support, body) : { x: 0, y: 0 };
  const walking = !!(support && body);
  const buffer = input.jump && !prev.held ? 8 : prev.buffer;
  const jumped = buffer > 0 && !!support?.face;
  const target = input.axis * (walking && sprint ? 8.1 : 5.4);
  const pace = walking ? approach(prev.pace, target, 30) : 0;
  const carrierY = walking ? carry.y / dt : prev.carrierY;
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
    const slope = normal.x * pace;
    vy = (carry.y + radius * shift.y) / dt - (support.face ? slope : Math.max(0, slope));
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
  let move = sweep(prev, { x: vx * dt, y: vy * dt }, surfaces);
  // A shape cast slides along a steep wall too. Stop the uphill component
  // at first contact instead of turning horizontal input into a wall climb.
  if (move.y > prev.y + Math.max(0, vy * dt) + 0.00001) {
    const block = move.hits.find((h) => {
      if (h.sensor || h.ny <= 0 || h.nx * vx >= 0) return false;
      if (h.ny < walkable) return true;
      const hit = surfaces.find((s) => s.id === h.id);
      if (!hit) return true;
      // The sweep samples intermediate deck poses. A genuine face may
      // have turned by up to this step's angular displacement.
      const n = rotate({ x: h.nx, y: h.ny }, -hit.before.angle);
      const turn = Math.abs(hit.after.angle - hit.before.angle);
      return Math.min(Math.abs(n.x), Math.abs(n.y)) > turn + 0.00001;
    });
    if (block) {
      vx *= block.time;
      move = sweep(prev, { x: vx * dt, y: vy * dt }, surfaces);
    }
  }
  const snap = prev.support && vy <= 0 && (walking || !buffer);
  const landing =
    jumped || (!walking && vy > 0)
      ? undefined
      : ground(move, surfaces, snap ? 0.1 : walking ? skin : 0.002, "after");
  const y = landing?.y ?? move.y;
  if (landing) {
    lift = undefined;
    if (!walking) vy = carry.y / dt;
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
    held: input.jump,
    jumped,
    lift,
    carrierY,
    grace: 0,
    buffer: jumped ? 0 : Math.max(0, buffer - 1),
  };
}
