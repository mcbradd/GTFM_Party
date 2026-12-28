import { drawWord } from "../contracts/c1.ts";
import { dt, type Point } from "../matter/solver.ts";
import type { Rider } from "../matter/travel.ts";
import { crossing, floating } from "./crossing.ts";
import { chairs, type FenUses, validOwner } from "./estuary.ts";
import type { Mark } from "./survey.ts";

export const hollow = {
  width: 96,
  height: 36,
  from: { x: 94, y: 29 + 630 / 1024 },
  to: { x: 2, y: 4.615 },
  decks: [
    { id: 1, x: 87, y: 28.5, width: 18, height: 1 },
    { id: 2, x: 68, y: 24.5, width: 24, height: 1 },
    { id: 3, x: 58.5, y: 15.5, width: 27, height: 1 },
    { id: 4, x: 48, y: 3.5, width: 96, height: 1 },
    { id: 5, x: -0.5, y: 18, width: 1, height: 36 },
    { id: 6, x: 96.5, y: 18, width: 1, height: 36 },
    { id: 7, x: 48, y: 36.5, width: 96, height: 1 },
    { id: 8, x: 45.5, y: 19.5, width: 1, height: 7 },
  ],
};
for (const part of [hollow, hollow.from, hollow.to, hollow.decks, ...hollow.decks])
  Object.freeze(part);
export const bark = Object.freeze({ id: 9, width: 5, height: 0.5, y: 24.75 });
export const reed = Object.freeze({ id: 10, width: 4.5, height: 0.4, y: 22.6 });
export const lampX = 89,
  shadeX = 83;
export const fenStock = Object.freeze({
  G: "mirrorOwner",
  L: "nectarOwner",
  S: "reedOwner",
} as const);
export const hollowExit = (r: Point) => r.x <= hollow.to.x && Math.abs(r.y - hollow.to.y) < 0.05;
export function hollowRoute(p: Rider, shortcut: boolean) {
  const root = p.y < 17 && p.y > 11 && p.x > 45;
  return {
    axis: root ? 1 : -1,
    jump:
      shortcut &&
      (p.support?.id === reed.id ? p.x <= 48.6 : p.held || (p.support?.id === 2 && p.x < 56.35)),
  };
}

export async function panelPlan(seed: number, kit: Mark) {
  if (!Object.hasOwn(fenStock, kit)) throw Error("Unknown Fen supply");
  const [branch, light, flight] = await Promise.all(
    (["terrain", "relationships", "behavior"] as const).map((stream) => drawWord(seed, stream, 0)),
  );
  return Object.freeze({
    seed,
    kit,
    bright: (light & 1) === 0,
    half: 540 + (light % 61),
    socketX: 68 + (branch % 12) / 4,
    speed: 3.6 + (flight % 41) / 100,
    pool: 45 + (branch % 5) / 10,
  });
}
export type PanelPlan = Awaited<ReturnType<typeof panelPlan>>;
export type PanelIsolation = { pane?: "opaque"; swarm?: false; cable?: false; panel?: false };
export const move = (x: number, to: number, amount: number) =>
  x + Math.max(-amount, Math.min(amount, to - x));
const near = 51;
const perch = 48;
export const rest = 39,
  reach = 50.2;
export function fenLight(plan: PanelPlan, tick: number) {
  const { bright, half, pool } = plan;
  const sweep = ((tick + 0.5 + 1.5 * half) % (2 * half)) / half;
  const edge = pool + (bright ? 1 : -1) * 4 * (Math.abs(sweep - 1) - 0.5);
  return { edge, lit: edge > pool };
}
export function hasReed(kit: Mark, launched: boolean) {
  return kit === "S" && launched;
}
export function occupiesReed(r: Rider, x: number) {
  return (
    Math.abs(r.x - x) <= reed.width / 2 + 0.42 && Math.abs(r.y - reed.y) <= reed.height / 2 + 0.7
  );
}

type Switches = Pick<FenUses, "lampOwner" | "shadeOwner">;
const fresh = { lampOwner: null, shadeOwner: null };

// The two trays move the same carriage by different amounts. A swarm
// crossing between them bears no weight. Only the marked pool counts.
export function panelChannel(
  plan: PanelPlan,
  previous: Switches = fresh,
  isolation: PanelIsolation = {},
) {
  const { kit, pool, speed, bright } = plan;
  let { lampOwner, shadeOwner } = previous;
  if (!validOwner(lampOwner) || !validOwner(shadeOwner)) throw Error("Unknown prior light owner");
  let lamp = false,
    shade = false,
    launched = false;
  let tick = 0,
    swarm = perch,
    panelX = rest,
    reedX = 50.55,
    edge = pool,
    lit = bright;
  let load = 0,
    nearLoad = 0;
  const read = () => ({
    tick,
    lampOwner,
    shadeOwner,
    lamp,
    shade,
    launched,
    swarm,
    panelX,
    reedX,
    lit,
    edge,
    load,
    nearLoad,
  });
  function step(light: number | null, cover: number | null, supply: boolean) {
    if (!validOwner(light) || !validOwner(cover)) throw Error("Unknown light operator");
    if (light !== null && lampOwner === null) {
      lamp = true;
      lampOwner = light;
    }
    if (cover !== null && lamp && shadeOwner === null) {
      shade = true;
      shadeOwner = cover;
    }
    launched ||= supply;
    // A sweeping aperture crosses the main glow twice per full period.
    // Sample the midpoint of the step so a tie never changes the phase.
    ({ edge, lit } = fenLight(plan, tick++));
    const lure = lamp && !shade && isolation.pane !== "opaque";
    const target =
      launched && kit === "L"
        ? pool
        : lure
          ? near
          : lit || (launched && kit === "G")
            ? pool
            : perch;
    if (isolation.swarm !== false) swarm = move(swarm, target, speed * dt);
    const weight = (x: number) => Math.max(0, Math.round(1000 * (1 - Math.abs(swarm - x) / 0.6)));
    load = weight(pool);
    nearLoad = weight(near);
    const pull =
      isolation.cable === false ? 0 : (load * (reach - rest) + nearLoad * (49.98 - rest)) / 1000;
    panelX = move(panelX, rest + pull, 5 * dt);
    if (launched && kit === "S") reedX = move(reedX, 50.15, 0.15 * dt);
    return read();
  }
  return { step, read };
}

export async function panelRun(
  plan: PanelPlan,
  maker: number,
  spent: number | null,
  previous: Switches = fresh,
  isolation: PanelIsolation = {},
) {
  const machine = panelChannel(plan, previous, isolation);
  return crossing(hollow, hollowExit, maker, spent, machine.read(), (s, owner, grip, blocked) => {
    const winner = owner === null ? grip(plan.socketX, 2) : null;
    const cast = winner !== null && !(plan.kit === "S" && blocked((r) => occupiesReed(r, s.reedX)));
    const next = machine.step(grip(lampX), s.lamp ? grip(shadeX) : null, cast);
    const decks = isolation.panel === false ? [] : [floating(bark, s.panelX, next.panelX)];
    if (hasReed(plan.kit, next.launched)) decks.push(floating(reed, s.reedX, next.reedX));
    return { next, decks, owner: cast ? winner : null };
  });
}

export async function hollowRoad() {
  const run = await crossing(hollow, hollowExit, 0, null, {}, () => ({
    next: {},
    decks: [],
    owner: null,
  }));
  const trace = [{ ...hollow.from }];
  try {
    let f = run.read();
    while (!f.closed) {
      f = run.step(chairs.map((i) => hollowRoute(f.riders[i], false)));
      const { x, y } = f.riders[0];
      trace.push({ x, y });
    }
    return { ...hollow, trace, suggestedX: 56.2 };
  } finally {
    run.dispose();
  }
}
