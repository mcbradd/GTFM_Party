import { chairs, type Quote, type routeDesk, type Shipment } from "./estuary.ts";
import type { Mark } from "./survey.ts";

const marks: Mark[] = ["G", "L", "S"];

// Arrival reads the cargo already in port. A parcel sent on this trip
// can first contribute on a future visit, irrespective of reveal order.
export function supplyVote(
  votes: readonly Mark[],
  seal: readonly number[],
  cargo: Shipment | null,
) {
  if (
    votes.length !== 6 ||
    seal.length !== 6 ||
    !chairs.every((i) => marks.includes(votes[i]) && seal.includes(i)) ||
    (cargo !== null && (!marks.includes(cargo.mark) || !chairs.includes(cargo.seat)))
  )
    throw new RangeError("Invalid supply vote");
  const totals = { G: 0, L: 0, S: 0 };
  for (const mark of votes) totals[mark]++;
  if (cargo) totals[cargo.mark] += 2;
  const highest = Math.max(totals.G, totals.L, totals.S);
  const tied = marks.filter((m) => totals[m] === highest);
  // A shipment alone contributes just two. It cannot tie for the lead
  // unless one of the six endpoints also contributed the same mark.
  const first = seal.find((s) => totals[votes[s]] === highest);
  if (first === undefined) throw Error("No contributing seat");
  return {
    votes: [...votes],
    cargo: cargo && { ...cargo },
    totals,
    winner: votes[first],
    deciding: tied.length > 1 ? first : null,
  };
}

// Only call a choice decisive if another affordable mark on this very
// board changes the kit with the other five votes held constant.
export function supplyComparisons(
  desk: ReturnType<typeof routeDesk>,
  supply: ReturnType<typeof supplyVote>,
) {
  return chairs.map((seat) => {
    if (seat === desk.maker) return [];
    const best = new Map<Mark, Quote>();
    for (const q of desk.choices(seat)) {
      if (q.mark === supply.votes[seat]) continue;
      const old = best.get(q.mark);
      if (!old || q.cost < old.cost || (q.cost === old.cost && q.steps < old.steps))
        best.set(q.mark, q);
    }
    return [...best.values()].map(({ path, mark, cost }) => {
      const votes = supply.votes.with(seat, mark);
      const { winner, totals, deciding } = supplyVote(votes, desk.seal, supply.cargo);
      return { path, mark, cost, winner, totals, deciding, seal: [...desk.seal] };
    });
  });
}
