import { quickFinish } from "../maker/finish.ts";
import { type Box, createMatter, dt, type Point, type Surface } from "../matter/solver.ts";
import { type Rider, startTravel, type TravelInput, travel } from "../matter/travel.ts";
import { chairs, validOwner } from "./estuary.ts";
export type CrossingInput = TravelInput & { pull?: boolean };
export function floating(deck: Omit<Box, "x">, before: number, after: number): Surface {
  const pose = (x: number) => ({
    x,
    y: deck.y,
    vx: (after - before) / dt,
    vy: 0,
    angle: 0,
    spin: 0,
  });
  const { id, width, height } = deck;
  return { id, width, height, sensor: false, before: pose(before), after: pose(after) };
}

// Vertical supports use the same pre-step and post-step poses in the
// sweeps and in travel's underfoot test. No impulse is applied to a rider.
export function rising(deck: Omit<Box, "y">, before: number, after: number): Surface {
  const pose = (y: number) => ({
    x: deck.x,
    y,
    vx: 0,
    vy: (after - before) / dt,
    angle: 0,
    spin: 0,
  });
  const { id, width, height } = deck;
  return { id, width, height, sensor: false, before: pose(before), after: pose(after) };
}

export type Grip = (at: number, support?: number) => number | null;

// Every field shares support eligibility, edge detection, seat priority,
// moving surface transport and the same nonexclusive finish.
export async function crossing<S>(
  stage: { decks: Box[]; from: Point },
  exit: (p: Point) => boolean,
  maker: number,
  spent: number | null,
  initial: S,
  update: (
    state: S,
    owner: number | null,
    grip: Grip,
    blocked: (test: (r: Rider) => boolean) => boolean,
  ) => { next: S; decks: Surface[]; owner: number | null },
) {
  const finish = quickFinish(maker);
  if (!validOwner(spent)) throw Error("Unknown prior supply owner");
  const field = await createMatter({ boxes: stage.decks, starts: chairs.map(() => stage.from) });
  const motions = chairs.map((seat) => ({ seat, dx: 0, dy: 0 }));
  const riders = chairs.map(() => startTravel(stage.from));
  const held = chairs.map(() => false);
  const done = chairs.map(() => false);
  let owner = spent;
  let tick = 0;
  let state = initial;
  let disposed = false;
  function read() {
    return {
      tick,
      state: { ...state },
      riders: structuredClone(riders),
      owner,
      closed: !!finish.receipt,
      ticks: finish.ticks,
    };
  }
  function dispose() {
    if (!disposed) field.dispose();
    disposed = true;
  }
  function step(commands: readonly CrossingInput[]) {
    if (disposed || finish.receipt) throw Error("Closed field");
    if (!Array.isArray(commands) || commands.length !== 6) throw Error("Six controls required");
    const inputs = chairs.map((i) => {
      const { axis, jump, pull = false } = commands[i];
      if (
        !Number.isFinite(axis) ||
        Math.abs(axis) > 1 ||
        typeof jump !== "boolean" ||
        typeof pull !== "boolean"
      )
        throw Error("Invalid input");
      return { axis, jump, pull };
    });
    function grip(at: number, support = 1) {
      for (let rank = 0; rank < 6; rank++) {
        const i = (maker + rank) % 6;
        if (
          inputs[i].pull &&
          !held[i] &&
          !done[i] &&
          riders[i].support?.id === support &&
          Math.abs(riders[i].x - at) <= 0.55
        )
          return i;
      }
      return null;
    }

    const {
      next,
      decks,
      owner: claimed,
    } = update(state, owner, grip, (test) => riders.some((r, i) => !done[i] && test(r)));
    for (const i of chairs) held[i] = inputs[i].pull;
    try {
      field.step(motions, ({ seat }, _, surfaces) => {
        if (done[seat]) return riders[seat];
        const racer = travel(riders[seat], inputs[seat], [...surfaces, ...decks]);
        riders[seat] = racer;
        done[seat] = exit(racer);
        return racer;
      });
      if (finish.capture(tick, done) === false) throw Error("Nonconsecutive field step");
      owner ??= claimed;
      state = next;
      tick++;
      return read();
    } catch (error) {
      dispose();
      throw error;
    }
  }
  return { read, step, dispose };
}
