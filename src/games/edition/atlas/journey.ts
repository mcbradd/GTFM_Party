import type { Quote } from "./estuary.ts";
import { estuarySites, type Lane } from "./survey.ts";

export type Pace = "Standard" | "Express";
export const isPace = (value: unknown): value is Pace =>
  value === "Standard" || value === "Express";

// Authority milliseconds. Arrival is always another 1.2s, even on Express.
// Never total local frame times. A suspended renderer catches up on its next draw.
const paceEnds = { Standard: [350, 3550, 4550, 5000], Express: [150, 1450, 1850, 2000] } as const;
export function journeyFrame(pace: Pace, zero: number, now: number) {
  if (
    !isPace(pace) ||
    !Number.isSafeInteger(zero) ||
    zero < 0 ||
    !Number.isFinite(now) ||
    !Number.isSafeInteger(zero + 6200)
  )
    throw new RangeError("Journey clock");
  const [travel, settle, unfold, arrive] = paceEnds[pace];
  const elapsed = now - zero;
  const readyAt = zero + arrive + 1200;
  const phase =
    elapsed < 0
      ? "waiting"
      : elapsed < travel
        ? "reveal"
        : elapsed < settle
          ? "travel"
          : elapsed < unfold
            ? "settle"
            : elapsed < arrive
              ? "unfold"
              : now < readyAt
                ? "arrival"
                : "ready";
  const progress = Math.min(1, Math.max(0, (elapsed - travel) / (settle - travel)));
  return { phase, progress, readyAt } as const;
}

type Point = { x: number; y: number };
// Pilot survey, 720 by 420. Upper shore, two island districts and towpath.
// In each district the same eight stations follow the lane ring l-a-s-d,
// with the four wayside and service loops outside it.
export const centers: Readonly<Record<string, readonly [number, number]>> = Object.freeze({
  S: [111, 91],
  B: [330, 88],
  O: [584, 88],
  C: [228, 210],
  M: [470, 217],
  Y: [109, 325],
  F: [355, 334],
  T: [598, 322],
});
const station: Record<string, [number, number]> = {
  l: [-32, -10],
  a: [-8, 17],
  s: [32, 5],
  d: [10, -19],
  b: [-65, 16],
  c: [27, 37],
  w: [-19, -30],
  p: [64, -21],
};
export function stopPoint(id: string): Point {
  if (!Object.hasOwn(estuarySites, id)) throw Error("Unknown Estuary stop");
  const [x, y] = centers[id[1]];
  const [dx, dy] = station[id[2]];
  // Turn the bottom shore toward the channel.
  const facing = "YFT".includes(id[1]) ? -1 : 1;
  return { x: x + dx, y: y + dy * facing };
}
// The board and its passengers sample exactly the same quadratic. Always
// derive the bend from the registered orientation, including on a return.
export function laneCurve(lane: Lane): [Point, Point, Point] {
  const a = stopPoint(lane.from),
    b = stopPoint(lane.to);
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const bend =
    (lane.id % 2 ? 1 : -1) * Math.min(lane.kind === "road" ? 20 : 54, Math.hypot(dx, dy) * 0.18);
  const length = Math.hypot(dx, dy);
  const x = Math.round((a.x + b.x) / 2 - (bend * dy) / length);
  const y = Math.round((a.y + b.y) / 2 + (bend * dx) / length);
  return [a, { x, y }, b];
}
export function travelPoint(
  route: Pick<Quote, "legs" | "path" | "steps">,
  progress: number,
): Point {
  if (!route.steps || progress <= 0) return stopPoint(route.path[0]);
  let remaining = progress * route.steps;
  for (const leg of route.legs) {
    if (remaining < leg.steps) {
      const [a, c, b] = laneCurve(leg);
      const t = leg.direction ? remaining / leg.steps : 1 - remaining / leg.steps,
        s = 1 - t;
      return {
        x: a.x * s * s + 2 * c.x * s * t + b.x * t * t,
        y: a.y * s * s + 2 * c.y * s * t + b.y * t * t,
      };
    }
    remaining -= leg.steps;
  }
  return stopPoint(route.path[route.path.length - 1]);
}
