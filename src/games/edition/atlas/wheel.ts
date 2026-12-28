import { dt } from "../matter/solver.ts";
import { validOwner, type WheelUses } from "./estuary.ts";
import { bowSpacing, type ForkPlan, punt, willowSoak } from "./fork.ts";
import { millRun } from "./forkRun.ts";

// Three separate quay contacts. The beam fits the return wheel once.
// The iron pin at the far end holds the ferry against the current.
export const pegX = 10;
export const pinX = 48;
export const stroke = 6;
const radius = 2;
const drum = 1.5;
type Isolation = { flow?: false; fish?: false; line?: false };
type Actions = { peg?: number | null; pin?: number | null; supply?: number | null };

export function wheelChannel(
  plan: ForkPlan,
  isolate: Isolation = {},
  spent = false,
  previous?: WheelUses,
) {
  if (
    previous !== undefined &&
    (!previous || !validOwner(previous.pegOwner) || !validOwner(previous.pinOwner))
  )
    throw Error("Invalid wheel owner");
  const current = isolate.flow === false ? 0 : plan.speed;
  const travel = current * dt;
  const near = plan.mooring,
    far = near + stroke;
  let raftX = near + 2.5;
  let wheel = 0,
    spin = 0,
    taut = false;
  // A removed pin leaves the ferry floating on later trips. The old
  // wedge cannot be driven into the new return stroke a second time.
  let pegSeat = previous?.pegOwner ?? null,
    pinSeat = previous?.pinOwner ?? null;
  let jammed = false,
    launched = false,
    willow = 0;
  let puntX: number | null = plan.kit === "S" && !spent ? punt.dock : null;
  // The shoal follows the spill into a recirculating cove. The sentry
  // walks after it at a limited speed, leaving the pin within reach.
  let fishX = pinX + plan.start,
    heading = 1,
    sentryX = pinX;
  const clear = () => sentryX - pinX >= 2;
  function read() {
    return {
      fishX: isolate.fish === false ? null : fishX,
      sentryX,
      clear: clear(),
      pegSeat,
      pinSeat,
      jammed,
      launched,
      willow,
      puntX,
      raftX,
      taut,
      wheel,
      spin,
      milliRadiansPerSecond: Math.round(spin * 1000),
    };
  }
  function step({ peg = null, pin = null, supply = null }: Actions = {}) {
    // Decide against the preceding pose. A fresh wedge and a hammer
    // request on the very same tick cannot both act on the same beam.
    if (pinSeat === null && clear()) pinSeat = pin;
    if (!spent && !launched && supply !== null && (jammed || plan.kit === "S")) {
      launched = true;
      if (plan.kit === "G") jammed = false;
    }
    if (peg !== null && pegSeat === null) {
      pegSeat = peg;
      jammed = true;
    }
    if (isolate.fish !== false) {
      const edge = pinX + (heading === 1 ? 7 : 4);
      fishX += heading * Math.min(travel, Math.abs(edge - fishX));
      if (fishX === edge) heading *= -1;
      sentryX += Math.max(-1.6 * dt, Math.min(1.6 * dt, fishX - sentryX));
    }
    if (launched && plan.kit === "L") {
      willow = Math.min(1, willow + travel / willowSoak);
      if (willow === 1) jammed = false;
    }
    // Linear paddle drag accelerates the rim toward the stream speed.
    // A peg stalls the shaft. The cable winds only on the return stroke.
    spin = jammed ? 0 : spin + (current / radius - spin) * 3 * dt;
    wheel = (wheel + dt * spin) % (2 * Math.PI);
    if (pinSeat !== null) {
      if (taut) {
        raftX = Math.max(near, raftX - drum * spin * dt);
        if (raftX === near) taut = false;
      } else {
        raftX = Math.min(far, raftX + travel);
        if (raftX === far && isolate.line !== false) taut = true;
      }
    }
    // A cast-off punt pushes only at bow contact. The pin stops both
    // hulls until pulled. No contact can spin the jammed return wheel.
    if (launched && puntX !== null) {
      const drift = Math.max(near + bowSpacing, puntX - travel);
      if (pinSeat !== null) raftX = Math.min(raftX, Math.max(near, drift - bowSpacing));
      puntX = Math.max(raftX + bowSpacing, drift);
      if (raftX === near) taut = false;
    }
    return read();
  }
  return { read, step };
}

export async function wheelRun(
  plan: ForkPlan,
  maker: number,
  spent: number | null,
  isolate: Isolation = {},
  previous?: WheelUses,
) {
  const channel = wheelChannel(plan, isolate, spent !== null, previous);
  return millRun(plan, maker, spent, channel.read(), (supply, grip) =>
    channel.step({ peg: grip(pegX), pin: grip(pinX), supply }),
  );
}
export type WheelFrame = ReturnType<Awaited<ReturnType<typeof wheelRun>>["read"]>;
