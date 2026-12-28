import { type Budget, createBudget, release, reserve } from "../matter/budget.ts";
import { type Box, type Point, type Surface, skin } from "../matter/solver.ts";
import type { Rider } from "../matter/travel.ts";
import { resolveClaims } from "../online/claims.ts";
import { planEscape } from "../online/safety.ts";
import { type FerryPrint, ferryPrint, ferryStep, type pinFerry } from "./opening.ts";
import { type StampRefusal, type StampRequest, stampBank } from "./stampBank.ts";
import { toolFor } from "./tools.ts";

export type RunPrint = StampRequest & { id: number; body?: Box };
export type RunResult = { accepted: RunPrint[]; refused: StampRefusal[] };
type Stage = Awaited<ReturnType<typeof pinFerry>>;
type Entry = { print: FerryPrint; owner: number; slot: number; kind: "make" | "run" };
type Candidate = { request: StampRequest; body: Box; reach: number; resources: string[] };
type Layout = { entries: Entry[]; budget: Budget };
const active = Array<boolean>(6).fill(false);

// Pin Ferry has level, fixed rectangles. Clip the full aim segment against
// each deck and prior print, including parallel and grazing rays.
function intersects(from: Point, to: Point, b: Box) {
  let lo = 0,
    hi = 1;
  for (const a of ["x", "y"] as const) {
    const half = (a === "x" ? b.width : b.height) / 2;
    const d = to[a] - from[a],
      center = b[a] - from[a];
    if (!d) {
      if (Math.abs(center) > half) return false;
      continue;
    }
    const t = (center - half) / d,
      u = (center + half) / d;
    lo = Math.max(lo, Math.min(t, u));
    hi = Math.min(hi, Math.max(t, u));
  }
  return lo <= hi;
}

function near(p: Point, b: Box, margin: number) {
  const x = Math.max(0, Math.abs(b.x - p.x) - b.width / 2);
  const y = Math.max(0, Math.abs(b.y - p.y) - b.height / 2 - 0.28);
  return x * x + y * y <= (0.32 + skin + margin) ** 2;
}

// A voluntary future jump remains legal. Do not materialize a spring in
// a runner's current movement, or lift their upcoming landing. Simulate
// held motion once per racer from the unchanged pre-command field.
function guard(tick: number, riders: readonly Rider[], solids: Box[]) {
  const surfaces: Surface[] = solids.map(({ id, x, y, width, height }) => {
    const pose = { x, y, vx: 0, vy: 0, spin: 0, angle: 0 };
    return { id, width, height, sensor: false, before: pose, after: pose };
  });
  function project(start: Rider) {
    let p = start;
    const path: Rider[] = [];
    const input = {
      axis: Math.max(-1, Math.min(1, start.vx / 5.4)),
      jump: start.held,
      grip: !!start.grip,
    };
    for (let i = 0; i < 60 && tick + i < 2400; i++) {
      const next = ferryStep(p, input, surfaces);
      path.push(next);
      if (next.vx === 0 && !input.axis && next.support && !next.buffer) break;
      p = next;
    }
    return path;
  }
  const paths: Rider[][] = [];
  return (body: Box) => {
    for (const [seat, rider] of riders.entries()) {
      // The fixed, flat decks cannot impart upward velocity. Without
      // a queued jump or an existing pad below head height, coasting
      // runners can only stay level or fall away from an overhead print.
      const overhead = (b: Box) => b.y - b.height / 2 > rider.y + 0.6 + skin + 0.002;
      if (
        rider.vy <= 0 &&
        !rider.buffer &&
        !rider.grip &&
        overhead(body) &&
        solids.every((b) => b.id < 10 || overhead(b))
      )
        continue;
      paths[seat] ??= project(rider);
      const index = paths[seat].findIndex((p) => near(p, body, 0.001));
      if (index < 0) continue;
      // No delayed force is available for an immediate physical change.
      // G10 rejects the uncovered exposure before anything is purchased.
      const force = tick + index;
      return planEscape(
        [],
        [{ ordinal: body.id, warning: tick, force, through: force, exposed: [{ seat, lead: 0 }] }],
        () => [],
      ).refusal;
    }
  };
}

function apply(layout: Layout, { request, body }: Candidate): Layout | string {
  const { entries, budget } = layout;
  const { seat, slot, action } = request;
  if ("lift" in action) {
    const entry = entries.find((e) => e.print.body.id === body.id);
    if (!entry) return "stale";
    const next = release(budget, entry.kind, seat, entry.slot);
    if (next === budget) return "occupied";
    return { entries: entries.filter((e) => e !== entry), budget: next };
  }
  const result = reserve(budget, { kind: "run", seat, slot, boxes: [body], joints: 0 });
  if (!result.ok) return result.reason;
  return {
    entries: [...entries, { kind: "run", print: { stamp: action, body }, owner: seat, slot }],
    budget: result.state,
  };
}

export function ferryPlacement(
  stage: Stage,
  sheet: { maker: number; edits: readonly FerryPrint[] },
  contest: number,
  unique = false,
) {
  const { maker } = sheet;
  if (
    !Number.isInteger(maker) ||
    maker < 0 ||
    maker >= 6 ||
    !Number.isSafeInteger(contest) ||
    contest < 0
  )
    throw new RangeError("Invalid ferry round");
  const inspect = ferryPrint(stage);
  const bank = stampBank();
  const entries: Entry[] = [];
  let budget = createBudget({ fixed: stage.decks });
  for (const [slot, print] of structuredClone(sheet.edits).entries()) {
    const body = inspect(
      print.stamp,
      entries.map((e) => e.print),
    );
    if (typeof body === "string" || body.id !== print.body.id)
      throw new Error("Invalid opening print");
    const reservation = reserve(budget, {
      kind: "make",
      seat: maker,
      slot,
      boxes: [body],
      joints: 0,
    });
    if (!reservation.ok) throw new Error("Invalid opening allocation");
    budget = reservation.state;
    entries.push({ kind: "make", print: { stamp: print.stamp, body }, owner: maker, slot });
  }
  let layout: Layout = { entries, budget };
  function resolve(tick: number, riders: readonly Rider[], requests: StampRequest[]): RunResult {
    const edits = layout.entries.map((e) => e.print);
    const solids = [...stage.decks, ...edits.map((e) => e.body)];
    const candidates = new Map<number, Candidate>();
    const refused: StampRefusal[] = [];
    let safety: ReturnType<typeof guard> | undefined;
    function prepare(request: StampRequest) {
      const { action, seat, slot } = request;
      let body: Box;
      const resources: string[] = [];
      if ("lift" in action) {
        const entry = layout.entries.find((e) => e.print.body.id === action.lift);
        if (!entry || action.generation !== 1) return "stale";
        if (entry.owner !== seat) return "owner";
        body = entry.print.body;
        if (riders.some((r) => r.support?.id === body.id || r.grip?.id === body.id))
          return "occupied";
        resources.push(`body:${body.id}`);
      } else {
        if (unique && edits.length)
          return toolFor(edits[0].stamp.phrase) === "spring"
            ? "Spring already placed"
            : "Tool already placed";
        if (unique) resources.push("ferry:tool");
        const b = inspect(action, edits);
        if (typeof b === "string") return b;
        if (Math.max(b.width, b.height) > 4) return "extent";
        body = { ...b, id: 16 + 3 * seat + slot };
        if (riders.some((r) => near(r, body, 0.45))) return "occupied";
      }
      const origin = riders[seat];
      const reach = Math.hypot(origin.x - body.x, origin.y - body.y);
      if (reach > 4.5) return "range";
      if (solids.some((b) => b.id !== body.id && intersects(origin, body, b))) return "blocked";
      safety ??= guard(tick, riders, solids);
      const reason = safety(body);
      if (reason) return reason;
      candidates.set(seat, { request, body, reach, resources });
    }
    for (const request of requests) {
      const reason = prepare(request);
      if (reason) refused.push({ seat: request.seat, seq: request.seq, reason });
    }
    const list = [...candidates.values()];
    // Pair keys preserve partial overlaps without merging a chain of
    // non-overlapping requests into a single exclusive resource.
    for (const [i, a] of list.entries()) {
      for (const b of list.slice(i + 1)) {
        if (
          Math.abs(a.body.x - b.body.x) * 2 >= a.body.width + b.body.width ||
          Math.abs(a.body.y - b.body.y) * 2 >= a.body.height + b.body.height
        )
          continue;
        const key = `${a.request.seat}:${b.request.seat}`;
        a.resources.push(key);
        b.resources.push(key);
      }
    }
    const get = (seat: number) => {
      const item = candidates.get(seat);
      if (!item) throw Error("Missing print");
      return item;
    };
    const claims = list.map(({ request: { seat, seq }, reach, resources }) => ({
      seat,
      seq,
      reach,
      resources,
    }));
    const decision = resolveClaims(contest, tick, claims, ({ seat }, prior) => {
      let staged = layout;
      const choice = get(seat);
      for (const p of prior) {
        const earlier = get(p.seat);
        if (
          !("lift" in earlier.request.action) &&
          intersects(riders[seat], choice.body, earlier.body)
        )
          return "blocked";
        const next = apply(staged, earlier);
        if (typeof next === "string") return next;
        staged = next;
      }
      const next = apply(staged, choice);
      if (typeof next === "string") return next;
    });
    if (!decision) throw Error("Invalid claim batch");
    let staged = layout;
    const accepted: RunPrint[] = [];
    for (const { seat } of decision.accepted) {
      const choice = get(seat);
      const next = apply(staged, choice);
      if (typeof next === "string") throw Error("Inconsistent stamp decision");
      staged = next;
      const { request, body } = choice;
      accepted.push({ ...request, id: body.id, ...("lift" in request.action ? {} : { body }) });
    }
    layout = staged;
    return { accepted: structuredClone(accepted), refused: [...refused, ...decision.refused] };
  }
  return {
    request: bank.request,
    read: () => ({
      edits: structuredClone(layout.entries.map((e) => e.print)),
      seats: bank.read(),
    }),
    advance(
      tick: number,
      riders: readonly Rider[],
      finished: readonly boolean[] = active,
    ): RunResult {
      if (riders.length !== 6) throw new RangeError("Expected six runners");
      return bank.advance(tick, finished, (requests) => resolve(tick, riders, requests));
    },
  };
}
