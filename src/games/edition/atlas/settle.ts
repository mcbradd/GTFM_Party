import type { Board, Quote, routeDesk } from "./estuary.ts";
import { supplyComparisons, supplyVote } from "./supply.ts";
import { districtOrder, estuarySites, type Mark, routesAt } from "./survey.ts";

export type Offer =
  | null
  | { kind: "travel" }
  | { kind: "Switch"; exit: string }
  | { kind: "Dispatch"; district: string; mark: Mark }
  | { kind: "Workshop"; receiver: number; recipe: number };
export type Order = { source: "lock" | "default"; quote: Quote; offer: Offer };
export type Desk = ReturnType<typeof routeDesk>;

// Dispatch crosses a fixed boundary, never an opportunistic ferry link.
const boundaries = routesAt(1, 12, 0).filter((l) => l.kind === "road" && l.from[1] !== l.to[1]);
export function neighbors(district: string) {
  return [
    ...new Set(
      boundaries.flatMap(({ from, to }) =>
        from[1] === district ? [to[1]] : to[1] === district ? [from[1]] : [],
      ),
    ),
  ];
}

function key({ quote: q, offer }: Order) {
  const district = estuarySites[q.endpoint].district;
  if (q.service === "flag") return `flag/${district}`;
  if (!offer || offer.kind === "travel") return null;
  if (offer.kind === "Dispatch") return `Dispatch/${offer.district}`;
  return `${offer.kind}/${district}`;
}

// Fully sealed input, always in seat order. Spend against the old flag
// ownership before any rival arrival can change it.
export function settle(b: Board, desk: Desk, locked: readonly Order[]) {
  const landing = estuarySites[locked[desk.maker].quote.endpoint];
  const supply = supplyVote(
    locked.map((o) => o.quote.mark),
    desk.seal,
    b.cargo[landing.district] ?? null,
  );
  const comparisons = supplyComparisons(desk, supply);
  const cargo = structuredClone(b.cargo),
    flags = { ...b.flags };
  delete cargo[landing.district];
  const claims: Record<string, number[]> = {};
  const traffic: Record<string, number[]> = {};
  const workshops = structuredClone(b.workshops);
  const consumed = workshops[landing.district] ?? null;
  const base = b.sources[landing.district] ?? "A";
  const played = consumed ? (["A", "B", "C"] as const)[consumed.receiver - 1] : base;
  delete workshops[landing.district];
  for (const seat of desk.seal) {
    const k = key(locked[seat]);
    if (k) {
      claims[k] ??= [];
      claims[k].push(seat);
    }
    for (const { district } of locked[seat].quote.passes) {
      traffic[district] ??= [];
      traffic[district].push(seat);
    }
  }
  const orders = locked.map((order, seat) => {
    const { quote, offer } = order;
    const k = key(order);
    const won = k === null ? null : claims[k][0] === seat;
    const district = estuarySites[quote.endpoint].district;
    if (won) {
      if (quote.service === "flag") flags[district] = seat;
      if (offer?.kind === "Dispatch") cargo[offer.district] = { seat, mark: offer.mark };
      if (offer?.kind === "Workshop")
        workshops[district] = { seat, receiver: offer.receiver, recipe: offer.recipe };
    }
    return {
      ...order,
      won,
      key: k,
      debit: quote.cost,
      purse: [b.fares[seat], quote.after, quote.after + quote.depot],
    };
  });
  let switches = b.switches;
  const gates = Array.from(districtOrder, (district, index) => {
    const gate = desk.calendar(district);
    const winner = claims[`Switch/${district}`]?.[0] ?? null;
    const offer = winner === null ? null : locked[winner].offer;
    const passed = !!traffic[district];
    const change = offer?.kind === "Switch" ? offer.exit === gate.alternate : passed;
    if (change) switches ^= 1 << index;
    return {
      district,
      previous: gate.current,
      exit: change ? gate.alternate : gate.current,
      next: gate.next,
      winner,
      passed,
      defended: passed && !change,
    };
  });
  return {
    contest: b.contest,
    maker: desk.maker,
    seal: [...desk.seal],
    landing,
    orders,
    claims,
    traffic,
    switches,
    gates,
    flags,
    cargo,
    consumed,
    base,
    played,
    workshops,
    supply,
    comparisons,
    alternatives: comparisons.map((rows) => rows.filter((r) => r.winner !== supply.winner)),
  };
}
