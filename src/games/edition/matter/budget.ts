import { angleCommand, type Box, command } from "./solver.ts";

// TECH-04: six separate swept capsules are always present. The remaining
// moving bodies and joints are partitioned before any player can spend.
type Opening = Readonly<{
  fixed?: readonly Box[];
  sensors?: readonly Box[];
  ambient?: readonly Box[];
  joints?: number;
}>;
export type Allocation = Readonly<{
  kind: "make" | "run" | "reaction";
  seat: number;
  slot: number;
  boxes: readonly Box[];
  joints: number;
  source?: number;
}>;
type Held = Allocation & { readonly depth: number };
export type Budget = Readonly<Required<Opening> & { reservations: readonly Held[] }>;
type Receipt =
  | { ok: true; state: Budget }
  | {
      ok: false;
      state: Budget;
      reason: "invalid" | "duplicate" | "overlap" | "capacity" | "source";
    };

const within = (n: number, max: number) => Number.isSafeInteger(n) && n >= 0 && n <= max;

function geometry(input: readonly Box[], sensor = false) {
  return Object.freeze(
    Array.from(input, (b) => {
      if (b.sensor !== undefined && b.sensor !== sensor) throw new RangeError("Wrong hull pool");
      const width = command(b.width),
        height = command(b.height);
      if (!within(b.id, Number.MAX_SAFE_INTEGER) || width <= 0 || height <= 0)
        throw new RangeError("Invalid hull");
      const box: Box = {
        id: b.id,
        width,
        height,
        x: command(b.x),
        y: command(b.y),
        angle: angleCommand(b.angle ?? 0),
        sensor,
      };
      if (b.dynamic !== undefined) box.dynamic = b.dynamic;
      for (const k of ["mass", "spin", "vx", "vy"] as const)
        if (b[k] !== undefined) box[k] = command(b[k]);
      if (box.mass !== undefined && box.mass <= 0) throw new RangeError("Invalid mass");
      return Object.freeze(box);
    }),
  );
}

// Separating axes for the four box faces. Touching can support a body.
// Positive overlap on every axis would put a second solid in the same gap.
function overlaps(a: Box, b: Box) {
  const axes = (box: Box) => {
    const c = Math.fround(Math.cos(box.angle ?? 0)),
      s = Math.fround(Math.sin(box.angle ?? 0));
    return [
      { x: c, y: s, r: box.width / 2 },
      { x: -s, y: c, r: box.height / 2 },
    ];
  };
  const all = [...axes(a), ...axes(b)];
  return all.every(({ x, y }) => {
    const distance = Math.abs((a.x - b.x) * x + (a.y - b.y) * y);
    const extent = all.reduce(
      (total, axis) => total + axis.r * Math.abs(x * axis.x + y * axis.y),
      0,
    );
    return distance + 1e-7 < extent;
  });
}

export function createBudget({
  fixed = [],
  sensors = [],
  ambient = [],
  joints = 0,
}: Opening = {}): Budget {
  if (fixed.length > 256 || sensors.length > 64 || ambient.length > 24 || !within(joints, 16))
    throw new RangeError("Opening exceeds field limits");
  const ids = new Set([...fixed, ...sensors, ...ambient].map((b) => b.id));
  if (fixed.some((b) => b.dynamic) || sensors.some((b) => b.dynamic))
    throw new RangeError("Moving plate primitive");
  if (ids.size !== fixed.length + sensors.length + ambient.length)
    throw new RangeError("Duplicate body");
  return Object.freeze({
    fixed: geometry(fixed),
    sensors: geometry(sensors, true),
    ambient: geometry(ambient),
    joints,
    reservations: Object.freeze([]),
  });
}

export function remaining(state: Budget) {
  const run = Array<number>(6).fill(4);
  let bodies = 72 - 6 - state.ambient.length,
    joints = 64 - state.joints,
    make = 12,
    reactions = 6;
  for (const r of state.reservations) {
    const n = r.boxes.length;
    bodies -= n;
    joints -= r.joints;
    if (r.kind === "make") make -= n;
    else if (r.kind === "run") run[r.seat] -= n;
    else reactions -= n;
  }
  return { run, bodies, joints, make, reactions };
}

// Apply in accepted G09 order against one staged snapshot. A failed
// transaction returns the identical prior state, including source capacity.
export function reserve(state: Budget, request: Allocation): Receipt {
  const refuse = (reason: Extract<Receipt, { ok: false }>["reason"]): Receipt => ({
    ok: false,
    state,
    reason,
  });
  const { kind, seat, slot, source, joints } = request;
  if (
    !within(seat, 5) ||
    !["run", "make", "reaction"].includes(kind) ||
    !within(slot, kind === "run" ? 2 : 5) ||
    !within(joints, kind === "reaction" ? 0 : 2)
  )
    return refuse("invalid");
  const n = request.boxes.length;
  const space = remaining(state);
  const capacity =
    kind === "run"
      ? space.run[seat]
      : kind === "make"
        ? Math.min(2, space.make)
        : Math.min(1, space.reactions);
  if (!n && !joints) return refuse("invalid");
  if (n > capacity || joints > space.joints || n > space.bodies) return refuse("capacity");
  const held = state.reservations;
  if (held.some((r) => r.kind === kind && r.slot === slot && (kind !== "run" || r.seat === seat)))
    return refuse("duplicate");
  let boxes: readonly Box[];
  try {
    boxes = geometry(request.boxes);
  } catch {
    return refuse("invalid");
  }
  const staged = [...state.fixed, ...state.ambient, ...held.flatMap((r) => r.boxes)];
  let depth = 0;
  if (kind === "reaction") {
    if (
      source === undefined ||
      !staged.some((b) => b.id === source) ||
      held.some((r) => r.source === source)
    )
      return refuse("source");
    const parent = held.find((r) => r.boxes.some((b) => b.id === source));
    depth = 1 + (parent?.depth ?? 0);
    if (depth > 3) return refuse("source");
  } else if (source !== undefined) return refuse("invalid");
  for (const box of boxes) {
    if (staged.some((b) => b.id === box.id) || state.sensors.some((b) => b.id === box.id))
      return refuse("duplicate");
    if (staged.some((b) => overlaps(b, box))) return refuse("overlap");
    staged.push(box);
  }
  const entry = Object.freeze({ kind, seat, slot, source, joints, boxes, depth });
  return {
    ok: true,
    state: Object.freeze({ ...state, reservations: Object.freeze([...held, entry]) }),
  };
}

// The world checks riders and attachments before releasing a body. This
// only recycles physical capacity, never a spent action or a second child.
export function release(
  state: Budget,
  kind: Allocation["kind"],
  seat: number,
  slot: number,
): Budget {
  const held = state.reservations;
  const match = held.find((r) => r.kind === kind && r.seat === seat && r.slot === slot);
  if (!match || held.some((r) => match.boxes.some((b) => b.id === r.source))) return state;
  return Object.freeze({ ...state, reservations: Object.freeze(held.filter((r) => r !== match)) });
}
