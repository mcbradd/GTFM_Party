import { type Box, createMatter, type Point, type Surface } from "../matter/solver.ts";
import { type Rider, startTravel, type TravelInput, travel } from "../matter/travel.ts";
import { checkOpening } from "./clearance.ts";
import type { Print, Stamp } from "./edit.ts";
import { type Activation, type ToolUses, toolFor } from "./tools.ts";

// Millwater M1 prototype. A marked switchback below the upper quay leaves
// a long, safe route open when nobody prints a shortcut. Positive Y is up.
export const ferry = {
  width: 96,
  height: 36,
  from: { x: 2, y: 24 + 630 / 1024 },
  to: { x: 94, y: 4.615 },
  decks: [
    { id: 1, x: 25, y: 23.5, width: 50, height: 1 },
    { id: 2, x: 43.5, y: 15.5, width: 27, height: 1 },
    { id: 3, x: 48, y: 3.5, width: 96, height: 1 },
    { id: 4, x: -0.5, y: 18, width: 1, height: 36 },
    { id: 5, x: 96.5, y: 18, width: 1, height: 36 },
    { id: 6, x: 48, y: 36.5, width: 96, height: 1 },
    // The switchback ends at a fender. A real spring clears its top.
    { id: 7, x: 56.5, y: 18.5, width: 1, height: 5 },
  ],
};
// Every sealed opening names this geometry. A preview may copy the
// stage, but changing its gates or decks cannot move a running field.
for (const part of [ferry, ferry.from, ferry.to, ferry.decks, ...ferry.decks]) Object.freeze(part);
// Match number is in the replay header. Resolve from the original stage
// each time so rematching never mutates a spectator's earlier rotation.
export function ferryForMatch(base: Awaited<ReturnType<typeof pinFerry>>, match: number) {
  const round = match % 12;
  if (round === 5 || round === 7 || round === 9) {
    // The approach, far side and fender each interrupt a different arc.
    const [x, y, suggestedX] =
      round === 5 ? [51, 30, 49] : round === 7 ? [54, 30, 47] : [56.5, 24, 50.5];
    return {
      ...base,
      suggestedX,
      decks: [
        ...base.decks,
        { id: 8, x: 52, y: 26.25, width: 2.5, height: 0.5 },
        { id: 9, x, y, width: 1.5, height: 0.5 },
      ],
    };
  }
  if (match % 2) return base;
  return {
    ...base,
    decks: [
      ...base.decks,
      match % 4 === 0
        ? { id: 8, x: 48, y: 29, width: 1.5, height: 0.5 }
        : { id: 8, x: 43, y: 30.25, width: 1, height: 0.5 },
      { id: 9, x: 52, y: 26.25, width: 2.5, height: 0.5 },
    ],
  };
}
export type FerryPrint = Print<Box>;
export function ferryPrint(stage: typeof ferry & { trace: Point[] }) {
  const check = checkOpening(stage);
  return (stamp: Stamp, edits: readonly FerryPrint[]) => {
    if (!toolFor(stamp.phrase)) return "Try spring";
    if (stamp.turn !== 0) return "Keep the tool level";
    const b = {
      id: 10 + edits.length,
      x: stamp.x / 1024,
      y: stamp.y / 1024,
      width: 1.75,
      height: 0.25,
    };
    return check([b], [...stage.decks, ...edits.map((e) => e.body)]) ?? b;
  };
}

export function ferryStep(
  rider: Rider,
  input: TravelInput,
  surfaces: readonly Surface[],
  contact?: () => void,
  sprint = false,
) {
  const next = travel(rider, input, surfaces, sprint);
  if (next.support && next.support.id >= 10 && !rider.support) {
    // Reuse the game's 570 px/s spring launch at 40 units/m.
    next.support = undefined;
    if (contact) {
      contact();
      next.vy = 0;
    } else next.vy = 570 / 40;
    next.grace = 0;
  }
  return next;
}
export function ferryExit(p: Point) {
  return p.x >= ferry.to.x && Math.abs(p.y - ferry.to.y) < 0.05;
}
export function ferryRoute(p: Rider, spring: boolean, target = 49): TravelInput {
  const middle = p.y < 17 && p.y > 11 && p.x < 57;
  return {
    axis: middle ? -1 : 1,
    jump: spring && p.y >= 24 && p.x >= target - 2.55 && p.x < target,
  };
}
export async function ferryWorld(edits: readonly FerryPrint[], decks = ferry.decks) {
  return createMatter({
    boxes: [...decks, ...edits.map((e) => e.body)],
    starts: Array(6).fill(ferry.from),
  });
}

// Replay ordinary controls. The trace records one position per physical
// tick, with no teleport to a deck, progress flag, or privileged jump.
export async function crossFerry(
  edits: readonly FerryPrint[],
  policies: readonly ("road" | "spring")[],
) {
  if (policies.length !== 6) throw Error("Expected six routes");
  const field = await ferryWorld(edits);
  try {
    const riders = policies.map(() => startTravel(ferry.from));
    const traces = policies.map(() => [{ ...ferry.from }]);
    const inputs = policies.map((_, seat) => ({ seat, dx: 0, dy: 0 }));
    for (let tick = 0; tick < 2400; tick++) {
      field.step(inputs, ({ seat }, _, surfaces) => {
        const prev = riders[seat];
        if (ferryExit(prev)) return prev;
        const next = ferryStep(prev, ferryRoute(prev, policies[seat] === "spring"), surfaces);
        riders[seat] = next;
        traces[seat].push({ x: next.x, y: next.y });
        return next;
      });
      if (riders.every(ferryExit)) return traces;
    }
    throw Error(`No shared crossing ${JSON.stringify(riders.map((r) => [r.x, r.y]))}`);
  } finally {
    field.dispose();
  }
}
export async function pinFerry() {
  const [trace] = await crossFerry([], Array(6).fill("road"));
  const stage = { ...ferry, trace, suggestedX: 49 };
  checkOpening(stage);
  return stage;
}

// One transient effect for this turn. The rehearsal receives its own ledger.
// A winner is selected only after all riders see the same contact surface.
export function ferryEffects(uses: ToolUses, contest: number) {
  const contacts: number[] = [];
  let activation: Activation | undefined;
  let elapsed = 0,
    drops = 0;
  return {
    get activation() {
      return activation;
    },
    get contact() {
      return contacts.length > 0;
    },
    step(seat: number, prev: Rider, input: TravelInput, surfaces: readonly Surface[]) {
      const tool = activation?.seat === seat ? activation.tool : undefined;
      // A spent pad vanishes in both the simulation and the disposable proof.
      const deck = activation
        ? surfaces.filter((s) => s.id < 10 && !(tool === "drill" && !drops && s.id === 2))
        : surfaces;
      if (tool) elapsed++;
      let rider = prev;
      if (tool === "glider" && !drops && prev.vy < -1.6) rider = { ...prev, vy: -1.6 };
      if (tool === "anchor" && drops < 2 && !prev.support && prev.vy <= 0)
        rider = { ...prev, vy: Math.max(-22, prev.vy - 1.6) };
      const next = ferryStep(
        rider,
        input,
        deck,
        () => contacts.push(seat),
        tool === "boots" && elapsed <= 420,
      );
      if (tool && tool !== "drill" && !prev.support && next.support) drops++;
      if (tool === "drill" && next.y < 14.35) drops = 1;
      return next;
    },
    resolve(riders: Rider[], edits: readonly FerryPrint[]) {
      if (activation || !contacts.length) return false;
      const tool = toolFor(edits[0]?.stamp.phrase);
      if (!tool || uses[tool] !== undefined) throw Error("Invalid tool contact");
      const rank = (i: number) => (i - contest + 6) % 6;
      const seat = contacts.reduce((a, b) => (rank(a) < rank(b) ? a : b));
      activation = { tool, seat };
      uses[tool] = seat;
      contacts.length = 0;
      const winner = riders[seat];
      if (tool === "spring") winner.vy = 570 / 40;
      if (tool === "fan") winner.vx = 20;
      return true;
    },
  };
}
