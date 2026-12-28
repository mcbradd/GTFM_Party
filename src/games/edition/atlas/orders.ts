import { raceScores } from "../../../core/raceScores.ts";
import { canonical, fingerprint, snapshot } from "../contracts/bytes.ts";
import { onlineTransitTicks, phaseTicks, quickWindow } from "../online/admission.ts";
import {
  type Board,
  chairs,
  type FenUses,
  type MillUses,
  type Quote,
  routeDesk,
} from "./estuary.ts";
import { bloomRun, padRun } from "./fen.ts";
import { bloomPack, padPack } from "./fenPack.ts";
import {
  advanceGauge,
  type Build,
  type Catalogue,
  type Field,
  type GaugeSample,
  observe,
  type Reading,
  type Receipt,
  stage,
} from "./field.ts";
import { forkPlan } from "./fork.ts";
import { forkPack } from "./forkPack.ts";
import { type ForkInput, forkRun } from "./forkRun.ts";
import { isPace, journeyFrame, type Pace } from "./journey.ts";
import { spentMill } from "./millPack.ts";
import { fenStock, panelPlan, panelRun } from "./panel.ts";
import { panelPack, spentFen } from "./panelPack.ts";
import { neighbors, type Offer, type Order, settle } from "./settle.ts";
import { spillRun } from "./spill.ts";
import { spillPack } from "./spillPack.ts";
import { estuarySites } from "./survey.ts";
import { wheelRun } from "./wheel.ts";
import { wheelPack } from "./wheelPack.ts";

export type { Offer };

export function supplyStops(fen: boolean) {
  return fen ? [73, 68, 62] : [20, 30, 40];
}
export const hasCrossing = (plate: string) => plate === "M1" || plate === "F5";

// Travel-only computations (no pace) support forecasts and the isolated
// settlement oracle. A playable room always binds its published pace.
type Scope = {
  pace?: Pace;
  room: number;
  revision: number;
  epoch: number;
  start: number;
  online: boolean;
};
type Plan = { revision: string; quote: Quote; offer: Offer };
type Request = { id: number; tick: number; plan: Plan };
type ReceiverCheck = (district: string, seat: number, receiver: number, recipe: number) => boolean;
type Decision = { reason: string; id: number; reserved: number };
const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
const validId = (n: number) => positive(n) && n <= 0xffffffff;

// Transport authenticates the seat, epoch and sequence before admission.
// A private client can reproduce its plan using only the opening snapshot.
// No peer supplies a time of receipt, a changed board or a receiver result.
export function openOrders(board: Board, scope: Scope, receiver?: ReceiverCheck) {
  return createOrders(board, scope, receiver, false);
}

// A forecast can use synthetic C3 fields and recorded observations. Its
// results are not authority packets. No room receives this adapter.
export async function projectOrders(board: Board, scope: Scope, receiver?: ReceiverCheck) {
  const {
    startFork: _fork,
    startPad: _pad,
    startBloom: _bloom,
    startPanel: _panel,
    startWheel: _wheel,
    startSpill: _spill,
    ...projection
  } = await createOrders(board, scope, receiver, true);
  return projection;
}

async function createOrders(
  board: Board,
  scope: Scope,
  receiver: ReceiverCheck | undefined,
  projection: boolean,
) {
  const b = structuredClone(board),
    { room, revision, epoch, start, online, pace } = scope;
  const timingWindow = quickWindow("orders", start);
  if (
    !timingWindow ||
    (pace !== undefined && !isPace(pace)) ||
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
    pace: pace ?? null,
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
  let validating = false,
    latestAccepted = start;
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
    latestAccepted = Math.max(latestAccepted, received);
    locked.set(seat, { source: "lock", quote: checked.quote, offer: checked.offer });
    return remember({ reason: "sealed", id, reserved: checked.quote.cost });
  }
  let departure = 0,
    readyAt = 0;
  function reveal(now: number) {
    if (validating) return;
    if (arrival) return structuredClone(arrival);
    if (!Number.isFinite(now) || now < latestAccepted) return;
    if (locked.size < 6) {
      if (now < deadline) return;
      if (online && !clock.seal(last, now)) return;
    }
    const accepted = chairs.map(
      (i): Order => locked.get(i) ?? { source: "default", quote: defaults[i], offer: null },
    );
    if (pace) {
      // Allow the ordered receipt to reach the guests. All six use the
      // same instant, including those who never confirmed a trip.
      departure = Math.ceil(now) + 250;
      readyAt = journeyFrame(pace, departure, now).readyAt;
    }
    arrival = settle(b, desk, accepted);
    return structuredClone(arrival);
  }
  let staging: Promise<Field> | undefined, field: Field | undefined;
  async function stageField(catalogue: Catalogue, build: Build, expected?: Receipt) {
    if (!arrival || verdict) throw Error("No sealed journey");
    if (!projection) {
      const code = arrival.landing.plate + arrival.played;
      const site = arrival.orders[desk.maker].quote.endpoint;
      if (
        !pace ||
        !Object.hasOwn(machines, code) ||
        canonical(catalogue) !==
          canonical(machines[code as keyof typeof machines](site, arrival.supply.winner).catalogue)
      )
        throw Error("Unrecognized field catalogue");
    }
    const exact = expected === undefined ? undefined : (snapshot(expected) as Receipt);
    // Reserve the construction before a builder can re-enter. Concurrent
    // calls share the first result. No client may replace its chosen pair.
    if (!staging) {
      const trip = arrival;
      const local = snapshot(catalogue) as Catalogue;
      const wheel = trip.played === "A";
      const withoutStock = projection
        ? undefined
        : trip.landing.plate === "F5"
          ? spentFen(b, trip.supply.winner)
          : spentMill({
              supply: b[owners[trip.supply.winner]] !== null,
              peg: wheel && b.pegOwner !== null,
              pin: wheel && b.pinOwner !== null,
              rack: trip.played === "C" && b.rackOwner !== null,
            });
      staging = fingerprint([identity, departure, trip.orders]).then((revision) =>
        stage(b, trip, revision, local, build, exact, withoutStock),
      );
    }
    const built = await staging;
    if (exact !== undefined && canonical(exact) !== canonical(built.receipt))
      throw Error("Different opening");
    field = built;
    return structuredClone(built.receipt);
  }
  let started = false;
  let confirmations = 0;
  // Like Lock, the adapter supplies the bound seat, never the command.
  function confirmField(seat: number, receipt: Receipt) {
    if (!field || !pace || started || !chairs.includes(seat)) return false;
    try {
      if (canonical(receipt) !== canonical(field.receipt)) return false;
    } catch {
      return false;
    }
    confirmations |= 1 << seat;
    return true;
  }
  function beginMake(now: number) {
    if (
      !field ||
      !pace ||
      !Number.isFinite(now) ||
      now < readyAt ||
      verdict ||
      confirmations !== 63
    )
      return;
    started = true;
    return structuredClone(field.scene);
  }
  let reading: Reading | undefined;
  function runStep(sample: GaugeSample) {
    if (!started || !field || verdict) throw Error("No active field");
    reading = advanceGauge(field, reading, snapshot(sample) as GaugeSample);
    return structuredClone(reading);
  }

  // Bind the mechanism to the admitted field before accepting any Run
  // observations. An external score or a detached gauge cannot settle it.
  let driving = false;
  const owners = { G: "hammerOwner", L: "willowOwner", S: "puntOwner" } as const;
  const claims: Partial<
    Pick<Board, (typeof owners)[keyof typeof owners] | keyof MillUses | keyof FenUses>
  > = {};
  const machines = {
    M1A: wheelPack,
    M1B: forkPack,
    M1C: spillPack,
    F5A: panelPack,
    F5B: padPack,
    F5C: bloomPack,
  };
  // Stage from the sealed result, never a client-supplied site or kit.
  async function stageTrip() {
    if (!arrival || projection) throw Error("Missing arrival");
    const key = arrival.landing.plate + arrival.played;
    if (!Object.hasOwn(machines, key)) throw Error("Unavailable crossing");
    const site = arrival.orders[desk.maker].quote.endpoint;
    const pack = machines[key as keyof typeof machines](site, arrival.supply.winner);
    return stageField(pack.catalogue, pack.build);
  }
  let socket: number | undefined;
  const edits: number[] = [];
  function placeSupply(seat: number, now: number, x: number | null) {
    if (!field || driving || projection || seat !== desk.maker) return false;
    const { plate, kit } = field.scene;
    const fen = plate === "F5";
    if (
      b[(fen ? fenStock : owners)[kit]] !== null ||
      (x === null
        ? !edits.length
        : !supplyStops(fen).includes(x) || x === socket || edits.length >= 6) ||
      !beginMake(now)
    )
      return false;
    if (x === null) edits.pop();
    else edits.push(x);
    socket = edits.at(-1);
    return true;
  }
  async function startMachine<
    P,
    F extends {
      tick: number;
      closed: boolean;
      ticks: readonly (number | null)[];
      owner: number | null;
    },
  >(
    now: number,
    family: keyof typeof machines,
    planFor: (seed: number, kit: "G" | "L" | "S") => Promise<P>,
    launch: (
      plan: P,
      maker: number,
      spent: number | null,
    ) => Promise<{
      read: () => F;
      step: (commands: readonly ForkInput[]) => F;
      dispose: () => void;
    }>,
    measure: (f: F) => number,
    gripOwners?: (frame: F) => Partial<MillUses & FenUses>,
  ) {
    if (driving || reading || !field || field.receipt.key !== `${family}${field.scene.kit}`)
      throw Error("No playable field opening");
    const { scene, receipt } = field;
    const slot = machines[family](scene.site, scene.kit).catalogue[receipt.chosen - 1];
    if (
      slot.digest !== (field.templateDigest ?? receipt.digest) ||
      slot.seed !== scene.seed ||
      !beginMake(now)
    )
      throw Error("Unconfirmed field opening");
    driving = true;
    const plan = await planFor(scene.seed, scene.kit);
    const key = (scene.plate === "F5" ? fenStock : owners)[scene.kit];
    const run = await launch(
      socket === undefined ? plan : { ...plan, socketX: socket },
      desk.maker,
      b[key],
    );
    return {
      read: run.read,
      dispose: run.dispose,
      result: () => (verdict ? structuredClone(verdict) : undefined),
      step(commands: readonly ForkInput[]) {
        const frame = run.step(commands);
        const sample = {
          revision: receipt.revision,
          digest: receipt.digest,
          target: scene.gauge.target,
          step: frame.tick - 1,
          value: measure(frame),
        };
        runStep(sample);
        if (frame.closed) {
          if (frame.owner !== null && b[key] === null) claims[key] = frame.owner;
          if (gripOwners) Object.assign(claims, gripOwners(frame));
          finish(frame.ticks, sample);
        }
        return frame;
      },
    };
  }
  function complete(
    a: ReturnType<typeof settle>,
    ticks: readonly (number | null)[],
    sample?: GaugeSample,
  ) {
    if ((pace && !started) || (staging && (!field || !sample || !reading)) || (sample && !field))
      throw Error("Missing committed field observation");
    const result =
      field && sample && reading
        ? observe(field, a, ticks, reading, sample, b.contest === b.length)
        : null;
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
    const points = raceScores(desk.maker, ticks);
    const scores = points.map((delta, i) => b.scores[i] + delta);
    if (next) {
      next.scores = scores;
      Object.assign(next, claims);
      if (result) {
        const { key, chosen, draw } = result.receipt;
        next.sources = { ...b.sources, [district]: result.base };
        next.recent = { ...b.recent, [key]: chosen };
        next.atlasDraws += Number(draw !== null);
      }
    }
    return { ticks: [...ticks], points, scores, fares, next, field: result };
  }
  function finish(input: readonly (number | null)[], observation?: GaugeSample) {
    const sample = observation === undefined ? undefined : (snapshot(observation) as GaugeSample);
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
    if (verdict && canonical(verdict.field?.sample ?? null) !== canonical(sample ?? null))
      throw Error("Conflicting observation");
    verdict ??= complete(arrival, ticks, sample);
    return structuredClone(verdict);
  }
  return {
    desk,
    prepare,
    lock,
    reveal,
    stageField,
    stageTrip,
    placeSupply,
    confirmField,
    beginMake,
    startPad: (now: number) =>
      startMachine(
        now,
        "F5B",
        panelPlan,
        (plan, maker, spent) => padRun(plan, maker, spent, b.rinseOwner),
        (f) => f.state.depth,
        (f) => ({ rinseOwner: f.state.rinseOwner }),
      ),
    startBloom: (now: number) =>
      startMachine(
        now,
        "F5C",
        panelPlan,
        (plan, maker, spent) => bloomRun(plan, maker, spent, b.shutterOwner),
        (f) => f.state.opening,
        (f) => ({ shutterOwner: f.state.shutterOwner }),
      ),
    startPanel: (now: number) =>
      startMachine(
        now,
        "F5A",
        panelPlan,
        (plan, maker, spent) => panelRun(plan, maker, spent, b),
        (f) => f.state.load,
        (f) => ({ lampOwner: f.state.lampOwner, shadeOwner: f.state.shadeOwner }),
      ),
    startSpill: (now: number) =>
      startMachine(
        now,
        "M1C",
        forkPlan,
        (plan, maker, spent) => spillRun(plan, maker, spent, {}, b.rackOwner),
        (f) => f.water.perMille,
        (f) => ({ rackOwner: f.water.rackSeat }),
      ),
    startFork: (now: number) => startMachine(now, "M1B", forkPlan, forkRun, (f) => f.water.degrees),
    startWheel: (now: number) =>
      startMachine(
        now,
        "M1A",
        forkPlan,
        (plan, maker, spent) => wheelRun(plan, maker, spent, {}, b),
        (f) => f.water.milliRadiansPerSecond,
        (f) => ({ pegOwner: f.water.pegSeat, pinOwner: f.water.pinSeat }),
      ),
    runStep(sample: GaugeSample) {
      if (!projection) throw Error("Observation belongs to field");
      return runStep(sample);
    },
    finish(ticks: readonly (number | null)[], sample?: GaugeSample) {
      if (pace && !projection && !verdict) throw Error("Field still running");
      return finish(ticks, sample);
    },
    publicState: () => ({
      revision: identity,
      departure,
      readyAt,
      inputEnd,
      deadline,
      defaults: structuredClone(defaults),
      sealed: chairs.map((i) => !!arrival || locked.has(i)),
    }),
  };
}
