import { quickFinish } from "../maker/finish.ts";
import { ferry, ferryExit, ferryWorld } from "../maker/opening.ts";
import { dt, type Surface } from "../matter/solver.ts";
import { startTravel, type TravelInput, travel } from "../matter/travel.ts";
import { chairs } from "./estuary.ts";
import { type ForkPlan, forkChannel, type Isolation, punt, raft } from "./fork.ts";

export { raft } from "./fork.ts";

export type ForkInput = TravelInput & { pull?: boolean };
function floating(deck: typeof raft | typeof punt, before: number, after: number): Surface {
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

// A fresh pull at the socket spends the voted class for all six seats.
// Traversing a shared surface does not activate or claim it again.
export async function forkRun(
  plan: ForkPlan,
  maker: number,
  spent: number | null,
  isolation: Isolation = {},
) {
  const channel = forkChannel(plan, isolation, spent !== null);
  return millRun(plan, maker, spent, channel.read(), (pull) => channel.step(pull !== null));
}

type DeckState = { raftX: number; puntX: number | null; launched: boolean };
type Grip = (at: number) => number | null;

// Both Millwater machines use one deck solver, tick order and grip test.
// A machine may reject a request without consuming the supply.
export async function millRun<S extends DeckState>(
  plan: ForkPlan,
  maker: number,
  spent: number | null,
  initial: S,
  advance: (pull: number | null, grip: Grip) => S,
) {
  const finish = quickFinish(maker);
  if (spent !== null && !chairs.includes(spent)) throw Error("Unknown prior supply owner");
  const field = await ferryWorld([]);
  const motions = chairs.map((seat) => ({ seat, dx: 0, dy: 0 }));
  const riders = chairs.map(() => startTravel(ferry.from));
  const held = chairs.map(() => false);
  const done = chairs.map(() => false);
  let owner = spent;
  let tick = 0;
  let water = initial;
  let disposed = false;
  function read() {
    return {
      tick,
      water: { ...water },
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
  function step(commands: readonly ForkInput[]) {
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
    // The punt enters the shared channel only at cast-off. Use the same
    // rider clearance as the road check. A rejected pull costs nothing.
    const dockBlocked =
      plan.kit === "S" &&
      owner === null &&
      riders.some(
        (r, i) =>
          !done[i] &&
          Math.abs(r.x - punt.dock) <= punt.width / 2 + 0.42 &&
          Math.abs(r.y - punt.y) <= punt.height / 2 + 0.7,
      );
    function grip(at: number) {
      for (let rank = 0; rank < 6; rank++) {
        const i = (maker + rank) % 6;
        if (
          inputs[i].pull &&
          !held[i] &&
          !done[i] &&
          riders[i].support?.id === 1 &&
          Math.abs(riders[i].x - at) <= 0.55
        )
          return i;
      }
      return null;
    }
    const winner = !dockBlocked && owner === null ? grip(plan.socketX) : null;
    const next = advance(winner, grip);
    for (const i of chairs) held[i] = inputs[i].pull;
    const decks = [floating(raft, water.raftX, next.raftX)];
    if (next.launched && water.puntX !== null && next.puntX !== null)
      decks.push(floating(punt, water.puntX, next.puntX));
    try {
      field.step(motions, ({ seat }, _, surfaces) => {
        if (done[seat]) return riders[seat];
        const racer = travel(riders[seat], inputs[seat], [...surfaces, ...decks]);
        riders[seat] = racer;
        done[seat] = ferryExit(racer);
        return racer;
      });
      if (finish.capture(tick, done) === false) throw Error("Nonconsecutive ferry step");
      if (next.launched) owner ??= winner;
      water = next;
      tick++;
      return read();
    } catch (error) {
      dispose();
      throw error;
    }
  }
  return { read, step, dispose };
}
export type ForkFrame = ReturnType<Awaited<ReturnType<typeof forkRun>>["read"]>;
