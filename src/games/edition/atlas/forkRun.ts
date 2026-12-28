import { quickFinish } from "../maker/finish.ts";
import { ferry, ferryExit, ferryWorld } from "../maker/opening.ts";
import { dt, type Surface } from "../matter/solver.ts";
import { startTravel, type TravelInput, travel } from "../matter/travel.ts";
import { chairs } from "./estuary.ts";
import { type ForkPlan, forkChannel, type Isolation } from "./fork.ts";

export type ForkInput = TravelInput & { pull?: boolean };
export const raft = Object.freeze({ id: 8, width: 7.2, height: 0.5, y: 23.75 });
function floating(before: number, after: number): Surface {
  const pose = (x: number) => ({
    x,
    y: raft.y,
    vx: (after - before) / dt,
    vy: 0,
    angle: 0,
    spin: 0,
  });
  return { ...raft, sensor: false, before: pose(before), after: pose(after) };
}

// One public mechanism, six independent travel controllers. The hammer is
// claimed only on a fresh pull at its socket. The raft is ordinary terrain.
export async function forkRun(
  plan: ForkPlan,
  maker: number,
  spent: number | null,
  isolation: Isolation = {},
) {
  const finish = quickFinish(maker);
  if (spent !== null && !chairs.includes(spent)) throw Error("Unknown prior hammer owner");
  const channel = forkChannel(plan, isolation);
  const field = await ferryWorld([]);
  const motions = chairs.map((seat) => ({ seat, dx: 0, dy: 0 }));
  const riders = chairs.map(() => startTravel(ferry.from));
  const held = chairs.map(() => false);
  const done = chairs.map(() => false);
  let owner = spent;
  let tick = 0;
  let water = channel.read();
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
    let winner: number | null = null;
    for (let rank = 0; rank < 6; rank++) {
      const i = (maker + rank) % 6;
      const pull = inputs[i].pull;
      if (
        pull &&
        !held[i] &&
        owner === null &&
        winner === null &&
        !done[i] &&
        riders[i].support?.id === 1 &&
        Math.abs(riders[i].x - plan.hammerX) <= 0.55
      )
        winner = i;
      held[i] = pull;
    }
    const next = channel.step(winner !== null);
    const deck = floating(water.raftX, next.raftX);
    try {
      field.step(motions, ({ seat }, _, surfaces) => {
        if (done[seat]) return riders[seat];
        const racer = travel(riders[seat], inputs[seat], [...surfaces, deck]);
        riders[seat] = racer;
        done[seat] = ferryExit(racer);
        return racer;
      });
      if (finish.capture(tick, done) === false) throw Error("Nonconsecutive ferry step");
      owner ??= winner;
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
