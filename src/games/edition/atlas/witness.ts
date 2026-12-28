import { canonical } from "../contracts/bytes.ts";
import { chairs } from "./estuary.ts";
import type { openOrders } from "./orders.ts";

type Authority = Awaited<ReturnType<typeof openOrders>>;
type Request = Parameters<Authority["lock"]>[1];

// Receipts, the public lock mask and arrival travel in order on one channel.
// Check each against what this seat has actually seen, even for a free order.
export function orderWitness() {
  let mask = 0;
  let confirmed: Request | undefined;
  function receipt(request: Request, reply: ReturnType<Authority["lock"]>) {
    const sealed = reply.reason === "sealed";
    if (reply.id !== request.id || reply.reserved !== (sealed ? request.plan.quote.cost : 0))
      throw Error("reservation");
    if (sealed) confirmed = request;
  }
  function record(next: unknown) {
    if (
      typeof next !== "number" ||
      !Number.isInteger(next) ||
      next < 0 ||
      next > 63 ||
      (next & mask) !== mask
    )
      throw Error("seals");
    mask = next;
    return mask;
  }
  function replay(
    authority: Authority,
    local: number,
    start: number,
    rows: unknown,
    closedAt: unknown,
  ) {
    if (
      !Array.isArray(rows) ||
      rows.length !== 6 ||
      typeof closedAt !== "number" ||
      !Number.isSafeInteger(closedAt) ||
      closedAt < start ||
      (mask !== 63 && closedAt < authority.publicState().deadline)
    )
      throw Error("reveal");
    if (!!confirmed !== !!(mask & (1 << local))) throw Error("receipt");
    for (const seat of chairs) {
      const entry = rows[seat];
      if ((entry !== null) !== !!(mask & (1 << seat))) throw Error("lost seal");
      if (entry === null) continue;
      if (!Array.isArray(entry) || entry.length !== 2) throw Error("order");
      const plan = authority.prepare(seat, entry[0], entry[1]);
      if (!plan || (seat === local && canonical(plan) !== canonical(confirmed?.plan)))
        throw Error("local trip");
      if (authority.lock(seat, { tick: 0, id: 1, plan }, start).reason !== "sealed")
        throw Error("price");
    }
    const result = authority.reveal(closedAt);
    if (!result) throw Error("arrival");
    return result;
  }
  return { receipt, record, replay, confirmed: () => !!confirmed };
}
