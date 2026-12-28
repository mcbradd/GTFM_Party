import { dt } from "../matter/solver.ts";
import { validOwner } from "./estuary.ts";
import { bowSpacing, type ForkPlan, punt, willowSoak } from "./fork.ts";
import { millRun } from "./forkRun.ts";

export const rackX = 6;
export const reach = 6;
const soak = 3.75,
  carry = 2;
const stroke = 2;
const ratio = reach / stroke;
const capacity = 9;
type Isolation = { flow?: false; twig?: false; line?: false };
type Pulls = { rack?: number | null; supply?: number | null };

export function spillChannel(
  plan: ForkPlan,
  remove: Isolation = {},
  spent = false,
  previous: number | null = null,
) {
  if (!validOwner(previous)) throw Error("Invalid rack owner");
  const current = remove.flow === false ? 0 : plan.speed;
  const travel = current * dt;
  const near = plan.mooring,
    far = near + reach;
  let rackSeat = previous;
  let wet = 0,
    beaver = 0,
    seal = 0,
    willow = 0,
    wheel = 0;
  let launched = false,
    dislodged = false;
  let water = 0,
    drop = 0,
    draining = false;
  let raftX = far,
    puntX: number | null = plan.kit === "S" && !spent ? punt.dock : null;
  const hasTwig = () => !dislodged && rackSeat === null && remove.twig !== false;
  function read() {
    return {
      rackSeat,
      dislodged,
      wet,
      beaver,
      seal,
      willow,
      wheel,
      launched,
      water,
      drop,
      draining,
      raftX,
      puntX,
      perMille: Math.round(seal * 1000),
    };
  }
  function step({ rack = null, supply = null }: Pulls = {}) {
    // Only the uncollected twig can be diverted. A grip on the last
    // approach step wins before collection. After that the rack is empty.
    if (rack !== null && hasTwig() && wet < 1) rackSeat = rack;
    if (supply !== null && !spent && !launched && (plan.kit === "S" || seal > 0)) launched = true;
    wheel = (wheel + travel / 2) % (2 * Math.PI);
    if (hasTwig()) {
      if (wet < 1) wet = Math.min(1, wet + travel / soak);
      else if (beaver < 1) beaver = Math.min(1, beaver + travel / carry);
      else seal = Math.min(1, seal + travel);
    }
    if (launched && plan.kit === "L") willow = Math.min(1, willow + travel / willowSoak);
    if (!dislodged && launched && (plan.kit === "G" || willow === 1)) {
      dislodged = true;
      seal = 0;
    }
    // Flow is measured in equivalent metres through the bucket inlet.
    // The open spill fills a bucket at the top of the hoist. Its weight
    // beats the counterweight only when full. At the bottom it tips, then
    // the empty bucket rises. The drum takes up three metres per metre.
    if (draining) {
      if (water > 0) water = Math.max(0, water - dt * capacity * 2);
      else {
        drop = Math.max(0, drop - dt);
        if (drop === 0) draining = false;
      }
    } else if (water < capacity) water = Math.min(capacity, water + travel * (1 - seal));
    else {
      drop = Math.min(stroke, drop + dt);
      if (drop === stroke) draining = true;
    }
    const cable = remove.line !== false ? drop * ratio : 0;
    raftX = Math.min(raftX + travel, far - cable);
    if (puntX !== null && launched) {
      puntX = Math.max(near + bowSpacing, puntX - travel);
      raftX = Math.min(raftX, Math.max(near, puntX - bowSpacing));
    }
    return read();
  }
  return { read, step };
}

export async function spillRun(
  plan: ForkPlan,
  maker: number,
  spent: number | null,
  remove: Isolation = {},
  previous: number | null = null,
) {
  const channel = spillChannel(plan, remove, spent !== null, previous);
  return millRun(plan, maker, spent, channel.read(), (supply, grip) =>
    channel.step({ rack: grip(rackX), supply }),
  );
}
