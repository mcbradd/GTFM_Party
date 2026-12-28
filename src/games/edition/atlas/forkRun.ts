import { ferry, ferryExit } from "../maker/opening.ts";
import { type CrossingInput, crossing, floating, type Grip } from "./crossing.ts";
import { type ForkPlan, forkChannel, type Isolation, punt, raft } from "./fork.ts";

export { raft } from "./fork.ts";

export type ForkInput = CrossingInput;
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

// All Millwater machines use one deck solver, tick order and grip test.
// A machine may reject a request without consuming the supply.
export async function millRun<S extends DeckState>(
  plan: ForkPlan,
  maker: number,
  spent: number | null,
  initial: S,
  advance: (pull: number | null, grip: Grip) => S,
) {
  const run = await crossing(
    ferry,
    ferryExit,
    maker,
    spent,
    initial,
    (water, owner, grip, blocked) => {
      // The punt enters the shared channel only at cast-off. Use the same
      // rider clearance as the road check. A rejected pull costs nothing.
      const dockBlocked =
        plan.kit === "S" &&
        owner === null &&
        blocked(
          (r) =>
            Math.abs(r.x - punt.dock) <= punt.width / 2 + 0.42 &&
            Math.abs(r.y - punt.y) <= punt.height / 2 + 0.7,
        );
      const winner = !dockBlocked && owner === null ? grip(plan.socketX) : null;
      const next = advance(winner, grip);

      const decks = [floating(raft, water.raftX, next.raftX)];
      if (next.launched && water.puntX !== null && next.puntX !== null)
        decks.push(floating(punt, water.puntX, next.puntX));

      return { next, decks, owner: next.launched ? winner : null };
    },
  );
  function frame({ state, ...rest }: ReturnType<typeof run.read>) {
    return { ...rest, water: state };
  }
  return {
    read: () => frame(run.read()),
    step: (inputs: readonly ForkInput[]) => frame(run.step(inputs)),
    dispose: run.dispose,
  };
}
export type ForkFrame = ReturnType<Awaited<ReturnType<typeof forkRun>>["read"]>;
