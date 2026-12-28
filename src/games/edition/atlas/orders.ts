import { raceScores } from "../../../core/raceScores.ts";
import { canonical, fingerprint, snapshot } from "../contracts/bytes.ts";
import { onlineTransitTicks, phaseTicks, quickWindow } from "../online/admission.ts";
import { type Board, chairs, type Quote, routeDesk } from "./estuary.ts";
import { neighbors, type Offer, type Order, settle } from "./settle.ts";
import { estuarySites } from "./survey.ts";

export type { Offer };

type Scope = { room: number; revision: number; epoch: number; start: number; online: boolean };
type Plan = { revision: string; quote: Quote; offer: Offer };
type Request = { id: number; tick: number; plan: Plan };
type ReceiverCheck = (district: string, seat: number, receiver: number, recipe: number) => boolean;
type Decision = { reason: string; id: number; reserved: number };
const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
const validId = (n: number) => positive(n) && n <= 0xffffffff;

// Transport authenticates the seat, epoch and sequence before admission.
// A private client can reproduce its plan using only the opening snapshot.
// No peer supplies a time of receipt, a changed board or a receiver result.
export async function openOrders(board: Board, scope: Scope, receiver?: ReceiverCheck) {
  const b = structuredClone(board),
    { room, revision, epoch, start, online } = scope;
  const timingWindow = quickWindow("orders", start);
  if (
    !timingWindow ||
    !validId(room) ||
    !validId(revision) ||
    !validId(epoch) ||
    typeof online !== "boolean"
  )
    throw new RangeError("Invalid Orders window");
  const clock = timingWindow;
  const desk = Object.freeze(routeDesk(b));
  const identity = await fingerprint({
    board: b,
    room,
    epoch,
    revision,
    online,
    start: String(start),
  });
  const last = phaseTicks.orders - 1;
  const inputEnd = start + (phaseTicks.orders * 1000) / 60;
  const deadline = start + ((phaseTicks.orders + (online ? onlineTransitTicks : 0)) * 1000) / 60;
  const locked = new Map<number, Order>();
  const receipts = chairs.map(() => new Map<number, { bytes: string; decision: Decision }>());
  const defaults = chairs.map(desk.fallback);
  let arrival: ReturnType<typeof settle> | undefined;
  let verdict: ReturnType<typeof complete> | undefined;

  function prepare(seat: number, path: readonly string[], offer: Offer = null): Plan | undefined {
    const quote = desk.quote(seat, path);
    if (!quote) return;
    return { revision: identity, quote, offer: structuredClone(offer) };
  }
  function service(q: Quote, offer: Offer) {
    if (offer === null) return true;
    if (!offer || typeof offer !== "object") return false;
    const keys = Object.keys(offer).length;
    if (offer.kind === "travel") return keys === 1;
    if (offer.kind !== q.service) return false;
    const district = estuarySites[q.endpoint].district;
    switch (offer.kind) {
      case "Switch": {
        const g = desk.calendar(district);
        return keys === 2 && (offer.exit === g.current || offer.exit === g.alternate);
      }
      case "Dispatch":
        return (
          keys === 3 &&
          neighbors(district).includes(offer.district) &&
          ["G", "L", "S"].includes(offer.mark)
        );
      case "Workshop":
        return (
          keys === 3 &&
          [1, 2, 3].includes(offer.receiver) &&
          validId(offer.recipe) &&
          receiver?.(district, q.seat, offer.receiver, offer.recipe) === true
        );
      default:
        return false;
    }
  }
  let validating = false;
  function lock(seat: number, request: Request, received: number): Decision {
    if (validating) return { reason: "busy", id: 0, reserved: 0 };
    if (!chairs.includes(seat) || !request || !validId(request.id))
      return { reason: "invalid", id: 0, reserved: 0 };
    const { id, tick, plan } = request;
    const refuse = (reason: string) => ({ reason, id, reserved: 0 });
    let bytes: string;
    try {
      bytes = canonical(request);
    } catch {
      return refuse("invalid");
    }
    const log = receipts[seat];
    const previous = log.get(id);
    if (previous) return previous.bytes === bytes ? { ...previous.decision } : refuse("conflict");
    function remember(decision: Decision) {
      log.set(id, { bytes, decision: { ...decision } });
      return decision;
    }
    if (arrival || locked.has(seat)) return refuse("closed");
    const timing = clock.admit(seat, tick, received);
    if (timing !== "admit") return remember(refuse(timing));
    if (!online && received >= start + ((tick + 1) * 1000) / 60) return remember(refuse("late"));
    if (!plan?.quote || plan.revision !== identity || !Object.hasOwn(plan, "offer"))
      return remember(refuse("quote"));
    // Rebuild all legs and the full charge. In particular never trust an
    // endpoint, claim, discount, passage or zero price copied from a client.
    const checked = prepare(seat, plan.quote.path, plan.offer);
    if (!checked || canonical({ id, tick, plan: checked }) !== bytes)
      return remember(refuse("quote"));
    validating = true;
    try {
      if (!service(checked.quote, checked.offer)) return remember(refuse("offer"));
    } finally {
      validating = false;
    }
    locked.set(seat, { source: "lock", quote: checked.quote, offer: checked.offer });
    return remember({ reason: "sealed", id, reserved: checked.quote.cost });
  }
  function reveal(now: number) {
    if (validating) return;
    if (arrival) return structuredClone(arrival);
    if (!Number.isFinite(now) || now < start) return;
    if (locked.size < 6) {
      if (now < deadline) return;
      if (online && !clock.seal(last, now)) return;
    }
    const accepted = chairs.map(
      (i): Order => locked.get(i) ?? { source: "default", quote: defaults[i], offer: null },
    );
    arrival = settle(b, desk, accepted);
    return structuredClone(arrival);
  }
  function complete(a: ReturnType<typeof settle>, ticks: readonly (number | null)[]) {
    const fares = a.orders.map((o, i) => Math.min(4, o.purse[2] + Number(ticks[i] !== null)));
    const district = a.landing.district;
    const personal = [...b.personal];
    personal[desk.maker] = district;
    const next: Board | null =
      b.contest === b.length
        ? null
        : {
            ...b,
            personal,
            contest: b.contest + 1,
            previous: district,
            flags: a.flags,
            switches: a.switches,
            cargo: a.cargo,
            workshops: a.workshops,
            cameFrom: a.orders.map((o, i) => (o.quote.steps ? o.quote.path[0] : b.cameFrom[i])),
            positions: a.orders.map((o) => o.quote.endpoint),
            fares,
            visited: [...new Set([...b.visited, a.landing.plate])],
          };
    return { ticks: [...ticks], points: raceScores(desk.maker, ticks), fares, next };
  }
  function finish(input: readonly (number | null)[]) {
    const ticks = snapshot(input) as readonly (number | null)[];
    if (!arrival) throw Error("Orders still open");
    if (
      !Array.isArray(ticks) ||
      ticks.length !== 6 ||
      !chairs.every((i) => {
        const t = ticks[i];
        return (
          Object.hasOwn(ticks, i) &&
          (t === null || (Number.isInteger(t) && t >= 0 && t < phaseTicks.run))
        );
      })
    )
      throw Error("Invalid field verdict");
    if (verdict && !chairs.every((i) => verdict?.ticks[i] === ticks[i]))
      throw Error("Conflicting verdict");
    verdict ??= complete(arrival, ticks);
    return structuredClone(verdict);
  }
  return {
    desk,
    prepare,
    lock,
    reveal,
    finish,
    publicState: () => ({
      revision: identity,
      inputEnd,
      deadline,
      defaults: structuredClone(defaults),
      sealed: chairs.map((i) => !!arrival || locked.has(i)),
    }),
  };
}
