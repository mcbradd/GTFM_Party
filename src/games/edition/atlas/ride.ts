import { pinFerry } from "../maker/opening.ts";
import { phaseTicks, quickWindow } from "../online/admission.ts";
import type { CrossingInput } from "./crossing.ts";
import { type Board, chairs } from "./estuary.ts";
import type { Receipt } from "./field.ts";
import { forkPlan } from "./fork.ts";
import type { openOrders } from "./orders.ts";
import { fenStock, hollowRoad, panelPlan } from "./panel.ts";

export type Orders = Awaited<ReturnType<typeof openOrders>>;
export type Arrival = NonNullable<ReturnType<Orders["reveal"]>>;
const launchers = {
  M1A: "startWheel",
  M1B: "startFork",
  M1C: "startSpill",
  F5A: "startPanel",
  F5B: "startPad",
  F5C: "startBloom",
} as const;
type Machine = keyof typeof launchers;
let ferry: ReturnType<typeof pinFerry> | undefined,
  hollow: ReturnType<typeof hollowRoad> | undefined;
export async function prepareRide(o: Orders, b: Board, a: Arrival) {
  const receipt = await o.stageTrip();
  const key = receipt.key.slice(0, 3) as Machine;
  const kit = a.supply.winner,
    fen = a.landing.plate === "F5";
  const name = (
    fen
      ? { G: "Mirror", L: "Nectar", S: "Reed raft" }
      : { G: "Hammer", L: "Willow", S: "Mooring line" }
  )[kit];
  const owner =
    b[fen ? fenStock[kit] : ({ G: "hammerOwner", L: "willowOwner", S: "puntOwner" } as const)[kit]];
  const maker = a.maker;
  const readyAt = o.publicState().readyAt;
  const confirmed = new Map<number, Receipt>();
  const placements: number[] = [];
  let original: number | undefined;
  let stage: Awaited<ReturnType<typeof pinFerry>> | undefined;
  let started = false;
  return {
    receipt,
    key,
    kit,
    fen,
    name,
    owner,
    maker,
    board: b,
    get stage() {
      if (!stage) throw Error("Course not loaded");
      return stage;
    },
    get socket() {
      return placements.at(-1) ?? original;
    },
    get edits() {
      return placements.length;
    },
    get confirmed() {
      return confirmed.size;
    },
    confirm(seat: number, r: Receipt) {
      if (confirmed.has(seat) || !o.confirmField(seat, r)) return false;
      confirmed.set(seat, structuredClone(r));
      return true;
    },
    async open() {
      const scene = o.beginMake(readyAt);
      if (!scene) throw Error("Unconfirmed crossing");
      if (fen) {
        hollow ??= hollowRoad();
        stage = await hollow;
      } else {
        ferry ??= pinFerry();
        stage = await ferry;
      }
      original = (await (fen ? panelPlan : forkPlan)(scene.seed, scene.kit)).socketX;
    },
    edit(seat: number, x: number | null) {
      if (started || original === undefined || !o.placeSupply(seat, readyAt, x)) return false;
      if (x === null) placements.pop();
      else placements.push(x);
      return true;
    },
    async launch() {
      if (started || original === undefined) throw Error("No fresh crossing");
      started = true;
      return o[launchers[key]](readyAt);
    },
  };
}
export type Ride = Awaited<ReturnType<typeof prepareRide>>;
export type Run = Awaited<ReturnType<Ride["launch"]>>;
export type Frame = ReturnType<Run["read"]>;
export type Result = NonNullable<ReturnType<Run["result"]>>;
export function encode(input: CrossingInput) {
  return input.axis + 1 + (input.jump ? 3 : 0) + (input.pull ? 6 : 0);
}
export function decode(code: number): CrossingInput {
  if (!Number.isInteger(code) || code < 0 || code >= 12) throw Error("Invalid movement");
  return { axis: (code % 3) - 1, jump: code % 6 >= 3, pull: code >= 6 };
}
// One ordered sample per seat and tick. Silence keeps the previous buttons
// held. Inventing an intervening release could grant a second jump.
export function rideStream(start: number) {
  const window = quickWindow("run", start);
  if (!window) throw Error("No run clock");
  const held = chairs.map(() => 1 as number);
  const latest = chairs.map(() => -1 as number);
  const changes = chairs.map(() => new Map<number, number>());
  let next = 0;
  return {
    cutoff: window.cutoff,
    sample: window.sample,
    accept(seat: number, tick: number, code: number, now: number) {
      if (
        !chairs.includes(seat) ||
        tick <= latest[seat] ||
        window.admit(seat, tick, now) !== "admit"
      )
        return false;
      decode(code);
      latest[seat] = tick;
      changes[seat].set(tick, code);
      return true;
    },
    take(now: number) {
      if (next === phaseTicks.run || !window.seal(next, now)) return;
      const tick = next++;
      for (const i of chairs) {
        held[i] = changes[i].get(tick) ?? held[i];
        changes[i].delete(tick);
      }
      return held.slice();
    },
  };
}
export function replayRows(run: Run, previous: Frame, tick: number, rows: number[][]) {
  if (
    tick !== previous.tick ||
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 12 ||
    rows.some((r) => !Array.isArray(r) || r.length !== 6)
  )
    throw Error("Discontinuous ride");
  const frames = rows.map((r) => r.map(decode));
  let current = previous;
  for (const inputs of frames) current = run.step(inputs);
  return current;
}
