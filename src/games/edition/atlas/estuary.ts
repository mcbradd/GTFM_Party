import {
  districtOrder,
  estuarySites,
  gate,
  highWater,
  type Lane,
  type Length,
  type Mark,
  routesAt,
} from "./survey.ts";

export { districtOrder, estuarySites, routesAt };
export const chairs = Object.freeze([0, 1, 2, 3, 4, 5]);
export const validOwner = (seat: number | null) => seat === null || chairs.includes(seat);
const starts = ["EMa", "EFb", "ETw", "ESb", "EYw", "EBb"];
export type Shipment = { seat: number; mark: Mark };
export type Family = "A" | "B" | "C";
export type WheelUses = { pegOwner: number | null; pinOwner: number | null };
export type MillUses = WheelUses & { rackOwner: number | null };
export type FenUses = {
  lampOwner: number | null;
  shadeOwner: number | null;
  rinseOwner: number | null;
  shutterOwner: number | null;
  mirrorOwner: number | null;
  nectarOwner: number | null;
  reedOwner: number | null;
};
export type Board = MillUses &
  FenUses & {
    hammerOwner: number | null;
    willowOwner: number | null;
    puntOwner: number | null;
    seed: number;
    atlasDraws: number;
    recent: Record<string, 1 | 2>;
    sources: Record<string, Family>;
    scores: number[];
    length: Length;
    contest: number;
    rematch: number;
    switches: number;
    positions: string[];
    cameFrom: (string | null)[];
    fares: number[];
    flags: Record<string, number>;
    previous: string | null;
    personal: (string | null)[];
    visited: string[];
    cargo: Record<string, Shipment>;
    workshops: Record<string, { seat: number; receiver: number; recipe: number }>;
  };
export function openingBoard(length: Length = 12, rematch = 0, seed = 0): Board {
  if (
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    !Number.isInteger(rematch) ||
    rematch < 0 ||
    rematch > 0xffffffff ||
    ![12, 18, 24].includes(length)
  )
    throw new RangeError("Invalid match");
  return {
    length,
    contest: 1,
    seed,
    atlasDraws: 0,
    lampOwner: null,
    shadeOwner: null,
    rinseOwner: null,
    shutterOwner: null,
    mirrorOwner: null,
    nectarOwner: null,
    reedOwner: null,
    hammerOwner: null,
    rackOwner: null,
    pegOwner: null,
    pinOwner: null,
    willowOwner: null,
    puntOwner: null,
    recent: {},
    sources: {},
    scores: chairs.map(() => 0),
    rematch,
    switches: 0,
    positions: chairs.map((i) => starts[(i + rematch) % 6]),
    cameFrom: chairs.map(() => null),
    fares: chairs.map(() => 1),
    flags: {},
    personal: chairs.map(() => null),
    previous: null,
    visited: [],
    cargo: {},
    workshops: {},
  };
}
type Leg = Lane & { direction: 0 | 1 };
type Passage = { district: string; at: number; current: string; unopposed: string };
export type Quote = {
  seat: number;
  path: string[];
  legs: Leg[];
  steps: number;
  extra: number;
  tolls: number;
  waived: number[];
  cost: number;
  after: number;
  endpoint: string;
  mark: Mark;
  service: (typeof estuarySites)[string]["service"];
  depot: number;
  passes: Passage[];
};

const district = (s: string) =>
  typeof s === "string" && s.length === 1 && districtOrder.includes(s);
function valid(snapshot: Board) {
  const { positions, fares, personal, previous, flags, cargo, rematch, visited } = snapshot;
  return (
    [
      snapshot.lampOwner,
      snapshot.shadeOwner,
      snapshot.rinseOwner,
      snapshot.shutterOwner,
      snapshot.mirrorOwner,
      snapshot.nectarOwner,
      snapshot.reedOwner,
      snapshot.rackOwner,
      snapshot.pegOwner,
      snapshot.pinOwner,
      snapshot.hammerOwner,
      snapshot.willowOwner,
      snapshot.puntOwner,
    ].every(validOwner) &&
    Number.isInteger(snapshot.seed) &&
    snapshot.seed >= 0 &&
    snapshot.seed <= 0xffffffff &&
    Number.isInteger(snapshot.atlasDraws) &&
    snapshot.atlasDraws >= 0 &&
    snapshot.atlasDraws < snapshot.contest &&
    Array.isArray(snapshot.scores) &&
    snapshot.scores.length === 6 &&
    chairs.every(
      (i) =>
        Number.isSafeInteger(snapshot.scores[i]) &&
        Math.abs(snapshot.scores[i]) <= (snapshot.contest - 1) * 6,
    ) &&
    [snapshot.recent, snapshot.sources].every(
      (v) => !!v && typeof v === "object" && !Array.isArray(v),
    ) &&
    Object.entries(snapshot.recent).every(
      ([key, last]) => /^[MOBTCFYS][1-6][ABC][GLS]$/.test(key) && (last === 1 || last === 2),
    ) &&
    Object.entries(snapshot.sources).every(
      ([d, s]) => district(d) && ["A", "B", "C"].includes(s),
    ) &&
    Number.isInteger(rematch) &&
    rematch >= 0 &&
    rematch <= 0xffffffff &&
    [positions, fares, personal, snapshot.cameFrom].every(
      (a) => Array.isArray(a) && a.length === 6,
    ) &&
    chairs.every(
      (i) =>
        typeof positions[i] === "string" &&
        Object.hasOwn(estuarySites, positions[i]) &&
        (snapshot.cameFrom[i] === null ||
          (typeof snapshot.cameFrom[i] === "string" &&
            Object.hasOwn(estuarySites, snapshot.cameFrom[i] as string))) &&
        Number.isInteger(fares[i]) &&
        fares[i] >= 0 &&
        fares[i] <= 4 &&
        (personal[i] === null || district(personal[i] as string)),
    ) &&
    (previous === null || district(previous)) &&
    [flags, cargo, snapshot.workshops].every(
      (value) =>
        value !== null &&
        typeof value === "object" &&
        Object.getPrototypeOf(value) === Object.prototype,
    ) &&
    Object.entries(flags).every(([d, owner]) => district(d) && chairs.includes(owner)) &&
    Object.entries(cargo).every(
      ([d, c]) => district(d) && chairs.includes(c.seat) && ["G", "L", "S"].includes(c.mark),
    ) &&
    Object.entries(snapshot.workshops).every(
      ([d, w]) =>
        district(d) &&
        chairs.includes(w.seat) &&
        [1, 2, 3].includes(w.receiver) &&
        Number.isInteger(w.recipe) &&
        w.recipe > 0 &&
        w.recipe <= 0xffffffff,
    ) &&
    Array.isArray(visited) &&
    visited.every((p) => typeof p === "string" && /^[MOBTCFYS][1-6]$/.test(p))
  );
}
function comparePath(a: Quote, b: Quote) {
  for (let j = 0; j < Math.min(a.legs.length, b.legs.length); j++) {
    const diff = a.legs[j].id - b.legs[j].id;
    if (diff) return diff;
  }
  return a.legs.length - b.legs.length;
}

// Inputs are the public board before Orders opens. Nothing here observes a
// submitted choice. Caller edits and preview objects cannot change a quote.
export function routeDesk(snapshot: Board) {
  const b = structuredClone(snapshot);
  if (!valid(b)) throw new RangeError("Invalid board");
  const { contest, length, switches } = b;
  const lanes = routesAt(contest, length, switches);
  const maker = (contest - 1 + b.rematch) % 6;
  const offset = [-1, 1, -2, 2][Math.floor((contest - 1) / 6)];
  const seal = Object.freeze(chairs.map((i) => (maker + offset + i + 6) % 6));
  const adj: Record<string, Leg[]> = {};
  for (const id of Object.keys(estuarySites)) adj[id] = [];
  for (const lane of lanes) {
    adj[lane.from].push({ ...lane, direction: 1 });
    if (!lane.oneWay) adj[lane.to].push({ ...lane, direction: 0 });
  }
  const tide = highWater(contest) ? "high" : "low";
  function calendar(d: string) {
    if (!district(d)) throw new RangeError("Unknown district");
    const g = gate(d, switches);
    let next: number | null = null;
    for (let n = contest + 1; n <= length; n++)
      if (highWater(n) === g.high) {
        next = n;
        break;
      }
    return {
      open: g.high === highWater(contest),
      next,
      current: g.current.to,
      alternate: g.alternate.to,
    };
  }
  // Enumerate paths, not shortest distances. Even two equal-price trips
  // to one stop may imply opposite future exits at the same Switch.
  function search(seat: number) {
    if (!chairs.includes(seat)) throw new RangeError("Unknown seat");
    const origin = b.positions[seat];
    const allowance = seat === maker ? 3 : 1;
    const available = b.fares[seat];
    const routes: Quote[] = [];
    const path = [origin],
      legs: Leg[] = [],
      waived: number[] = [];
    function visit(steps: number, tolls: number) {
      const endpoint = path[path.length - 1],
        site = estuarySites[endpoint];
      const extra = Math.max(0, steps - allowance),
        cost = tolls + extra;
      if (extra > 1 || cost > available) return;
      // Excluded districts can still be crossed.
      if (
        seat !== maker ||
        (steps > 0 && site.district !== b.previous && site.district !== b.personal[seat])
      ) {
        const service = steps ? site.service : "none";
        const passes: Passage[] = [];
        for (let at = 1; at < path.length - 1; at++) {
          const via = estuarySites[path[at]];
          if (via.service === "Switch") {
            const g = gate(via.district, switches);
            passes.push({
              district: via.district,
              at,
              current: g.current.to,
              unopposed: g.alternate.to,
            });
          }
        }
        routes.push({
          seat,
          path: [...path],
          legs: [...legs],
          steps,
          tolls,
          extra,
          waived: [...waived],
          cost,
          after: available - cost,
          endpoint,
          mark: site.mark,
          service,
          passes,
          depot: Number(service === "Depot" && available - cost < 4),
        });
      }
      if (extra) return;
      for (const leg of adj[endpoint]) {
        const to = leg.direction ? leg.to : leg.from;
        if (path.includes(to)) continue;
        // A route cannot visit the same landmark twice. Its flag only
        // waives an express departing that stop, including in transit.
        const free = leg.toll && site.service === "flag" && b.flags[site.district] === seat;
        if (free) waived.push(legs.length);
        path.push(to);
        legs.push(leg);
        visit(steps + leg.steps, tolls + (free ? 0 : leg.toll));
        legs.pop();
        path.pop();
        if (free) waived.pop();
      }
    }
    visit(0, 0);
    return routes;
  }
  const cache = new Map<number, Quote[]>();
  function all(seat: number) {
    const found = cache.get(seat);
    if (found) return found;
    const paths = search(seat);
    cache.set(seat, paths);
    return paths;
  }
  function quote(seat: number, path: readonly string[]) {
    if (!Array.isArray(path) || path.length > 5 || !chairs.includes(seat)) return;
    const row = all(seat).find(
      (q) => q.path.length === path.length && q.path.every((id, i) => id === path[i]),
    );
    if (row) return structuredClone(row);
  }
  function fallback(seat: number) {
    const options = all(seat).filter((q) => q.steps > 0 && !q.cost);
    const value = (q: Quote) => {
      const site = estuarySites[q.endpoint];
      const novel = !b.visited.includes(site.plate);
      const useful = q.depot > 0 || (q.service === "flag" && b.flags[site.district] !== seat);
      const changed = site.mark !== estuarySites[b.positions[seat]].mark;
      if (seat === maker) return Number(novel) * 2 + Number(useful);
      return (
        Number(changed) * 4 +
        Number(useful && contest < length) * 2 -
        Number(q.endpoint === b.cameFrom[seat])
      );
    };
    options.sort((a, b) => value(b) - value(a) || a.steps - b.steps || comparePath(a, b));
    if (!options.length) throw Error("No free route");
    return structuredClone(options[0]);
  }
  function forecast(seat: number, path: readonly string[]) {
    const q = quote(seat, path);
    if (!q) return;
    const earlier = seal.slice(0, seal.indexOf(seat));
    const contests = (id: string, others: readonly number[]) =>
      others.filter((s) => all(s).some((r) => r.steps > 0 && r.endpoint === id));
    const contested = q.service === "flag" || q.service === "Switch" || q.service === "Workshop";
    const destination = estuarySites[q.endpoint];
    return {
      quote: q,
      tide,
      // Cargo is fixed only once the maker's landing is known.
      cargo: seat === maker ? structuredClone(b.cargo[destination.district] ?? null) : undefined,
      possiblePassers:
        q.service === "Switch"
          ? chairs.filter(
              (s) =>
                s !== seat &&
                all(s).some((r) => r.passes.some((p) => p.district === destination.district)),
            )
          : [],
      higherPriority: contested ? contests(q.endpoint, earlier) : [],
      gate: q.service === "Switch" ? calendar(destination.district) : undefined,
      passages: q.passes.map((p) => ({
        ...p,
        ...calendar(p.district),
        defenders: contests(
          `E${p.district}s`,
          chairs.filter((s) => s !== seat),
        ),
      })),
      otherMarks: chairs
        .filter((s) => s !== seat)
        .map((s) => ({ seat: s, possible: [...new Set(all(s).map((r) => r.mark))].sort() })),
    };
  }
  return {
    maker,
    seal,
    tide,
    calendar,
    choices: (seat: number) => structuredClone(all(seat)),
    quote,
    forecast,
    fallback,
  };
}
