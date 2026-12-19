import { raceScores } from "../core/raceScores.ts";
import { type Composition, crew, lands } from "./edition.ts";
import type { Stamp } from "./printing.ts";
import { type Frame, hz, type Story, specials, supplies, type World, world } from "./world.ts";

export const maps = [
  [
    [104, 153],
    [335, 200],
    [586, 121],
    [857, 136],
    [881, 344],
    [636, 395],
    [377, 333],
    [118, 386],
  ],
  [
    [105, 395],
    [363, 366],
    [647, 385],
    [878, 352],
    [883, 133],
    [615, 135],
    [369, 166],
    [114, 126],
  ],
  [
    [106, 267],
    [308, 132],
    [577, 106],
    [848, 136],
    [896, 352],
    [673, 398],
    [400, 385],
    [503, 251],
  ],
];
export const systems = [
  "High water opens a port",
  "The counterweight lifts a district",
  "Power jumps one freight stop",
];
export function fares(route: number, round: number) {
  const links = lands.map((_, i) => [i, (i + 1) % 8, 1 + Number((i + round) % 4 === 2)]);
  if (route === 0) links.push([1 + (round % 2), 6 - (round % 2), 1]);
  if (route === 1) links.push([round % 4, 7 - (round % 4), 1], [1, 6, 2], [2, 5, 2]);
  if (route === 2) links.push([7, (round + 1) % 6, 1], [7, (round + 3) % 6, 2]);
  return links.filter(
    ([a, b], i) =>
      !links.slice(0, i).some(([s, t]) => (a === s && b === t) || (a === t && b === s)),
  );
}
export function forecast(route: number, round: number) {
  const now = fares(route, round),
    next = fares(route, round + 1);
  const [a, b] =
    next.find(
      ([x, y, cost]) => !now.some(([s, t, f]) => x === s && y === t && f === cost) && cost === 1,
    ) ?? next[0];
  return "Next · " + lands[a].split(" ")[0] + " to " + lands[b].split(" ")[0] + " costs 1";
}
export type Plan = {
  at: number;
  order: number;
  fare: number;
  locked: boolean;
  supply: string;
  note: string;
};
export type Phase = "lobby" | "atlas" | "travel" | "make" | "ready" | "run" | "result";
export type Report = {
  finishes: (number | null)[];
  points: number[];
  story: Story;
  course: Composition;
};
export type Mode = "Journey" | "Studio" | "Fieldbook";
export type Snapshot = {
  phase: Phase;
  mode: Mode;
  route: number;
  round: number;
  length: number;
  maker: number;
  seats: number[];
  watchers: number;
  seconds: number;
  atlas: Plan[];
  scores: number[];
  history: Report[];
  stamps: number[];
  messages: string[];
  course?: Composition;
  frame?: Frame;
};
export function options(state: Snapshot, seat: number) {
  const { at, fare } = state.atlas[seat];
  const picks = [[at, 0]];
  for (const [start, end, cost] of fares(state.route, state.round)) {
    if (cost <= fare && (start === at || end === at))
      picks.push([start === at ? end : start, cost]);
  }
  return picks;
}
export function journey(
  version: string,
  length: number,
  route: number,
  mode: Mode = "Journey",
  initial?: Composition,
) {
  const state: Snapshot = {
    phase: "lobby",
    mode,
    route,
    round: 0,
    length,
    maker: 0,
    seats: [0],
    watchers: 0,
    seconds: 0,
    atlas: crew.map((_, i) => ({ at: i, order: i, fare: 3, locked: false, supply: "", note: "" })),
    scores: crew.map(() => 0),
    history: [],
    stamps: crew.map(() => 0),
    messages: crew.map(() => ""),
  };
  const isSolo = mode !== "Journey";
  const short = length === 6;
  let field: World | undefined;
  let tick = 0,
    duration = 0;
  let start: Composition | undefined;
  const keys = crew.map(() => 0);
  const pressed = crew.map(() => 0);
  const prints = new Map<number, Stamp>();
  let accepted: string[] = [];
  function phase(name: Phase, time: number) {
    state.phase = name;
    state.seconds = time;
    state.messages.fill("");
    tick = 0;
    duration = time * hz;
    keys.fill(0);
    pressed.fill(0);
    prints.clear();
  }
  const cpu = (seat: number) => !state.seats.includes(seat);
  function atlas() {
    phase("atlas", 20);
    state.frame = undefined;
    state.course = undefined;
    field?.dispose();
    field = undefined;
    for (const [i, p] of state.atlas.entries()) {
      p.locked = false;
      p.note = "";
      p.fare = Math.min(4, p.fare + 1);
      const choices = options(state, i);
      p.order =
        i === state.maker && !cpu(i) ? p.at : choices[(i + state.round + 1) % choices.length][0];
      if (cpu(i) && i === state.maker) {
        p.order =
          choices
            .slice(1)
            .find(([node]) => !state.history.some((r) => r.course.land === node))?.[0] ??
          choices.at(-1)![0];
      }
    }
  }
  function travel() {
    phase("travel", 3);
    const destinations = state.atlas.map((p) => p.order);
    for (const [i, p] of state.atlas.entries()) {
      const cost = options(state, i).find(([node]) => node === p.order)?.[1] ?? 0;
      p.at = p.order;
      p.fare -= cost;
      const shared = destinations.filter((n) => n === p.order).length > 1;
      p.supply = shared ? "tiny crate" : supplies[p.at];
      p.note =
        (cost ? "−" + cost + " Fare" : "Stay") + " · " + (shared ? "split load · " : "") + p.supply;
    }
  }
  function replace(course: Composition) {
    field?.dispose();
    field = world(course);
    state.course = field.course;
  }
  function make(course?: Composition) {
    const land = state.atlas[state.maker].at;
    // Encode the five scout orders in the seed. A saved composition can restore the
    // supply drop, lift timing and pickup positions without a copy of the whole Atlas.
    const scoutOrders = state.atlas.filter((_, i) => i !== state.maker);
    const seed = scoutOrders.reduce(
      (n, p) => n * 9 + (p.supply === "tiny crate" ? 8 : p.at),
      1 + state.round * 3 + route,
    );
    start = structuredClone(
      course ?? { land, variant: state.round % 6, seed, wooden: false, pieces: [], version },
    );
    phase("make", isSolo ? 0 : short ? 35 : 36);
    replace(start);
    state.stamps.fill(0);
    state.stamps[state.maker] = Math.max(0, 6 - start.pieces.length);
  }
  function ready() {
    if (!field) return;
    const recipe = field.course;
    phase("ready", 3);
    replace(recipe);
    state.stamps.fill(3);
    accepted = recipe.pieces.map((p) => p.phrase);
  }
  function finish() {
    if (!field) return;
    const finishes = [...field.finish];
    const points = raceScores(state.maker, finishes);
    const first = Math.min(...finishes.map((n) => n ?? Infinity));
    const winners = crew.filter((_, i) => finishes[i] === first);
    const story = field.story ?? {
      title: winners.length ? winners.join(" & ") + " first to press" : "No deliveries before dawn",
      detail:
        lands[field.course.land] +
        " · " +
        finishes.filter((n) => n !== null).length +
        " of " +
        (isSolo ? 1 : 6) +
        " delivered",
      phrase: field.course.pieces[0]?.phrase ?? "",
      star: finishes.indexOf(first),
      other: -1,
    };
    accepted.push(...field.attempted);
    state.history.push({ course: field.course, points, finishes, story });
    state.scores = state.scores.map((n, i) => n + points[i]);
    phase("result", 0);
  }
  function begin() {
    if (isSolo) make(initial);
    else atlas();
  }
  function next() {
    if (state.phase === "result") {
      if (isSolo) {
        state.history = [];
        state.scores.fill(0);
        make(state.course);
        return;
      }
      state.round++;
      if (state.round >= length) {
        state.history = [];
        state.scores.fill(0);
        state.round = 0;
        state.atlas.forEach((p, i) => {
          p.at = i;
          p.fare = 3;
          p.supply = "";
        });
      }
      state.maker = state.round % 6;
      atlas();
    } else if (state.phase === "lobby") begin();
  }
  function action(seat: number, data: unknown) {
    if (!state.seats.includes(seat) || !data || typeof data !== "object" || Array.isArray(data))
      return;
    const a = data as Record<string, unknown>;
    const { phase, round, maker } = state;
    if (a.phase !== phase || a.round !== round) return;
    if (phase === "atlas") {
      const plan = state.atlas[seat];
      if (!plan.locked && options(state, seat).some(([n]) => n === a.order))
        plan.order = Number(a.order);
      if (a.lock === true) plan.locked = true;
      return;
    }
    if (
      (phase === "make" && seat !== maker) ||
      !field ||
      !(phase === "run" || phase === "ready" || phase === "make")
    )
      return;
    if (Number.isInteger(a.keys) && Number(a.keys) >= 0 && Number(a.keys) < 256) {
      pressed[seat] |= Number(a.keys) & ~keys[seat];
      keys[seat] = Number(a.keys);
    }
    if (phase === "ready") return;
    if (phase === "make") {
      if (a.ready === true) {
        ready();
        return;
      }
      if (a.undo === true || a.reset === true || (a.wood === true && mode === "Studio")) {
        const course = field.course;
        if (a.undo === true && course.pieces.pop()) state.stamps[seat]++;
        if (a.wood === true && mode === "Studio") course.wooden = !course.wooden;
        replace(course);
        return;
      }
    }
    if (
      typeof a.phrase === "string" &&
      a.phrase.length > 0 &&
      a.phrase.length <= 64 &&
      Number.isFinite(a.x) &&
      Number.isFinite(a.y) &&
      Math.abs(Number(a.x)) <= 1000 &&
      Math.abs(Number(a.y)) <= 500
    ) {
      prints.set(seat, {
        x: Number(a.x),
        y: Number(a.y),
        phrase: a.phrase,
        facing: a.facing === -1 ? -1 : 1,
        target: Number.isInteger(a.target) ? Number(a.target) : undefined,
      });
    }
  }
  function advance() {
    if (["lobby", "result"].includes(state.phase)) return;
    tick++;
    state.seconds = duration ? Math.ceil((duration - tick) / hz) : 0;
    const maker = state.maker;
    switch (state.phase) {
      case "atlas":
        if (tick >= hz)
          state.atlas.forEach((p, i) => {
            if (cpu(i)) p.locked = true;
          });
        if (tick >= duration || state.atlas.every((p) => p.locked)) travel();
        break;
      case "travel":
        if (tick >= duration) make();
        break;
      case "ready":
        if (tick >= duration) {
          const held = [...keys];
          phase("run", short ? 20 : 40);
          keys.splice(0, 6, ...held);
        }
        break;
      case "make":
      case "run": {
        if (!field) return;
        const building = state.phase === "make";
        if (building && cpu(maker) && tick === hz) {
          prints.set(maker, { x: 300, y: 165, phrase: specials[field.course.land], facing: 1 });
        }
        if (!building && !isSolo && tick === hz) {
          for (const i of crew.keys())
            if (cpu(i) && i === (maker + 1) % 6) {
              const x = field.view().runners[i].x;
              prints.set(i, { x, y: 196, phrase: state.atlas[i].supply || "apple", facing: 1 });
            }
        }
        if (prints.size) {
          field.print(prints, building, state.stamps, state.messages);
          prints.clear();
        }
        field.advance(
          keys.map((mask, i) =>
            (isSolo && i !== 0) || (building && i !== maker)
              ? 0
              : cpu(i)
                ? field!.cpu(i)
                : mask | pressed[i],
          ),
        );
        pressed.fill(0);
        if (building) {
          if ((duration && tick >= duration) || (cpu(maker) && tick >= hz * 6)) ready();
        } else if (
          tick >= duration ||
          (isSolo ? field.finish[0] !== null : !field.finish.includes(null))
        )
          finish();
        break;
      }
    }
  }
  return {
    begin,
    next,
    action,
    advance,
    state,
    snapshot() {
      state.frame = field?.view();
      return state;
    },
    dispose() {
      field?.dispose();
      field = undefined;
    },
    get result() {
      return field?.result ?? { facts: [], subjects: [] };
    },
    get accepted() {
      return accepted;
    },
  };
}
