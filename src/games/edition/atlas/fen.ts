import { dt } from "../matter/solver.ts";
import { crossing, floating, rising } from "./crossing.ts";
import { validOwner } from "./estuary.ts";
import {
  fenLight,
  hasReed,
  hollow,
  hollowExit,
  move,
  occupiesReed,
  type PanelPlan,
  reed,
} from "./panel.ts";

export const pad = Object.freeze({ id: 11, x: 49.5, width: 4.6, height: 0.4 });
export const petal = Object.freeze({ id: 12, y: 24.75, width: 4.9, height: 0.5 });
export const rinseX = 86,
  shutterX = 85;
export const padLow = 19.9,
  padHigh = 23.6,
  notch = 21.7;
export const stemX = 43,
  openX = 50.3;
export type PadRemoval = { rain?: false; rinse?: false; escape?: false; pad?: false };
export type BloomRemoval = { shadow?: false; shutter?: false; growth?: false; petal?: false };

function checkOwner(seat: number | null) {
  if (!validOwner(seat)) throw Error("Unknown prior Fen operator");
  return seat;
}

// A shower loosens the sap. The hopper follows the flies to a dry root,
// then returns for the next meal. Its weight and retained water bend the
// pad. The reading is actual depth below the notch, in millimetres.
export function padChannel(plan: PanelPlan, prior: number | null = null, remove: PadRemoval = {}) {
  let rinseOwner = checkOwner(prior),
    launched = false;
  const { pool, kit, speed } = plan;
  let tick = 0,
    edge = pool,
    lit = plan.bright,
    water = 0,
    sap = 1000,
    soak = 0;
  let hopper: number = pad.x,
    flies: number = pad.x,
    padY = padLow + 0.4,
    ballast = 1,
    float = 0;
  let tank = 0,
    ice = 0;
  const read = () => ({
    tick,
    rinseOwner,
    launched,
    edge,
    lit,
    tank,
    ice,
    water,
    sap,
    soak,
    flies,
    hopper,
    ballast,
    padY,
    float,
    depth: Math.round(1000 * (notch - padY)) || 0,
  });
  function step(operator: number | null, cast: boolean) {
    if (checkOwner(operator) !== null && rinseOwner === null) {
      rinseOwner = operator;
      if (remove.rinse !== false) tank = 520;
    }
    if (cast && !launched && kit === "G") ice = 420;
    launched ||= cast;
    const light = fenLight(plan, tick++);
    edge = light.edge;
    lit = light.lit;
    // The mirror melts a cache of ice. A nectar stem wicks water and
    // attracts the meal to the root. The reed float lifts a loaded pad.
    const melt = ice > 0 && lit;
    const wick = kit === "L" && launched;
    const spray = tank > 0 || melt || (!lit && remove.rain !== false);
    if (tank > 0) tank--;
    if (melt) ice--;
    water = move(water, spray ? 1 : 0, dt * 3);
    sap = Math.max(0, sap - (wick ? 14 : 0) - Math.round(13 * water));
    soak = move(soak, water, dt * 0.55);
    flies = move(flies, water > 0.2 || wick ? pool : pad.x, dt * speed * 2);
    if (sap === 0 && remove.escape !== false) hopper = move(hopper, flies, dt * speed * 2);
    ballast = Math.max(0, 1 - Math.abs(hopper - pad.x) / 1.5);
    if (kit === "S" && launched) float = move(float, 1, dt * 0.95);
    const pressure = Math.max(0, ballast - float);
    const target = Math.max(padLow, padHigh - 3.3 * pressure - 0.4 * soak);
    padY = move(padY, target, dt * (target > padY ? 3.6 : 2.4));
    return read();
  }
  return { read, step };
}
export async function padRun(
  plan: PanelPlan,
  maker: number,
  spent: number | null,
  prior: number | null = null,
  remove: PadRemoval = {},
) {
  const channel = padChannel(plan, prior, remove);
  return crossing(hollow, hollowExit, maker, spent, channel.read(), (s, owner, grip) => {
    const winner = owner === null ? grip(plan.socketX, 2) : null;
    const next = channel.step(grip(rinseX), winner !== null);
    const decks = remove.pad === false ? [] : [rising(pad, s.padY, next.padY)];
    return { next, decks, owner: winner };
  });
}

// Sun closes the flower. The shutter narrows the gap permanently for
// this crossing. A reflected beam hits the opposite wall instead, or
// nectar draws a cloud across the bloom. The petal follows its growth.
export function bloomChannel(
  plan: PanelPlan,
  prior: number | null = null,
  remove: BloomRemoval = {},
) {
  let shutterOwner = checkOwner(prior),
    launched = false;
  const { pool, kit, speed } = plan;
  let tick = 0,
    edge = pool,
    lit = plan.bright,
    aperture = 1,
    mirror = 0,
    swarm = pool + 4;
  let exposure = lit ? 1 : 0,
    growth = 0,
    petalX = stemX,
    reedX = 50.55,
    narrow = false;
  const read = () => ({
    tick,
    shutterOwner,
    launched,
    edge,
    lit,
    aperture,
    mirror,
    swarm,
    exposure,
    growth,
    petalX,
    reedX,
    narrow,
    opening: Math.round(1000 * growth),
  });
  function step(operator: number | null, cast: boolean) {
    if (checkOwner(operator) !== null && shutterOwner === null) {
      shutterOwner = operator;
      narrow = remove.shutter !== false;
    }
    launched ||= cast;
    const light = fenLight(plan, tick++);
    edge = light.edge;
    lit = light.lit;
    aperture = move(aperture, narrow ? 0.15 : 1, dt * 0.8);
    if (launched && kit === "G") mirror = move(mirror, 1, dt * 1.5);
    if (launched && kit === "L") swarm = move(swarm, pool, dt * speed);
    if (launched && kit === "S") reedX = move(reedX, 50.15, dt * 0.15);
    const clear = Math.min(1, Math.abs(swarm - pool));
    const beam = Math.max(0, Math.min(1, (edge - pool) * 4));
    exposure = remove.shadow === false ? 1 : beam * aperture * (1 - mirror) * clear;
    if (remove.growth !== false)
      growth = move(growth, exposure < 0.28 ? 1 : 0, dt * (exposure < 0.28 ? 0.78 : 0.95));
    petalX = move(petalX, stemX + (openX - stemX) * growth, dt * 5.4);
    return read();
  }
  return { read, step };
}
export async function bloomRun(
  plan: PanelPlan,
  maker: number,
  spent: number | null,
  prior: number | null = null,
  remove: BloomRemoval = {},
) {
  const channel = bloomChannel(plan, prior, remove);
  return crossing(hollow, hollowExit, maker, spent, channel.read(), (s, owner, grip, blocked) => {
    const winner = owner === null ? grip(plan.socketX, 2) : null;
    const cast = winner !== null && !(plan.kit === "S" && blocked((r) => occupiesReed(r, s.reedX)));
    const next = channel.step(grip(shutterX), cast);
    const decks = remove.petal === false ? [] : [floating(petal, s.petalX, next.petalX)];
    if (hasReed(plan.kit, next.launched)) decks.push(floating(reed, s.reedX, next.reedX));
    return { next, decks, owner: cast ? winner : null };
  });
}
