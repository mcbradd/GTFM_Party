import { fingerprint } from "./bytes.ts";
import { streams } from "./c1.ts";
import {
  bounds,
  choice,
  evidence,
  family,
  fare,
  flag,
  hash,
  id,
  integer,
  label,
  list,
  mask,
  nullable,
  type Parsed,
  point,
  requireThat,
  same,
  seat,
  shape,
  shortId,
  signed,
  tuple,
  u32,
  unique,
} from "./validation.ts";

const byte = integer(0, 255);
const marks = ["G", "L", "S"] as const;
const mark = choice(...marks);
const service = choice("flag", "Switch", "Depot", "Workshop", "Dispatch", "none");
const site = shape({ id: label, district: label, mark, service });
const lane = shape({
  id: shortId,
  from: label,
  to: label,
  steps: integer(1, 2),
  toll: integer(0, 1),
  oneWay: flag,
});
const leg = shape({ lane: shortId, direction: integer(0, 1) });
const order = shape({
  seat,
  origin: label,
  endpoint: label,
  legs: list(leg, 0, 4),
  mark,
  fares: fare,
  reserved: fare,
  debit: fare,
  after: fare,
  claim: nullable(choice("flag", "A", "B", "C")),
});
const override = shape({ seat, family });
const receipt = shape({
  tick: u32,
  ordinal: id,
  effect: choice(
    "debit",
    "consume",
    "pending",
    "lost",
    "cargo",
    "flag",
    "successor",
    "fare",
    "score",
    "depot",
  ),
  actor: nullable(seat),
  beneficiary: nullable(seat),
  cause: label,
});
const opening = shape({
  board: id,
  world: label,
  site: label,
  plate: label,
  encounter: family,
  kit: mark,
  pair: choice(1, 2),
  seed: u32,
  streams,
  content: hash,
  revision: id,
  terrainMm: list(point, 2),
  volumesMm: list(tuple(label, bounds)),
  gates: list(tuple(choice("entrance", "exit"), signed, signed, flag, bounds), 2, 2),
  road: shape({ envelope: bounds, margin: id, ticks: id, trace: label }),
  bodies: list(tuple(label, signed, signed, label)),
  dependencies: list(tuple(label, label, label)),
  edits: list(
    shape({ placement: id, revision: id, position: point, turn: integer(0, 65535) }),
    0,
    6,
  ),
  gauge: shape({
    initial: signed,
    off: signed,
    on: signed,
    target: label,
    unit: label,
    missing: choice("inactive", "active"),
  }),
});
const comparison = shape({
  origin: label,
  endpoint: label,
  before: label,
  changed: label,
  trigger: label,
  service,
  branches: list(
    shape({ legs: list(shortId, 0, 4), pass: list(label), views: list(label, 6, 6) }),
    2,
    2,
  ),
});
const high = choice("M", "O", "B", "T", "C", "F", "Y", "S");
const receiver = shape({
  id,
  contact: flag,
  threshold: id,
  measured: signed,
  holdTicks: u32,
  requiredTicks: id,
  eligible: flag,
});
const schema = shape({
  evidence,
  packet: choice("C3.v1"),
  board: id,
  contest: integer(1, 24),
  length: choice(12, 18, 24),
  rematch: u32,
  originalStarts: list(label, 6, 6),
  starts: list(label, 6, 6),
  maker: seat,
  seal: list(seat, 6, 6),
  lanes: list(lane),
  sites: list(site),
  orders: list(order, 6, 6),
  probe: comparison,
  lift: shape({
    punches: tuple(mask, mask),
    occupants: tuple(mask, mask),
    loads: tuple(integer(0, 6), integer(0, 6)),
    old: high,
    next: high,
  }),
  power: shape({
    bits: choice("MOBTCFYS"),
    front: byte,
    reserve: byte,
    enabled: byte,
    fresh: byte,
  }),
  cargo: nullable(shape({ seat, mark })),
  votes: list(integer(0, 8), 3, 3),
  winner: mark,
  base: family,
  previous: nullable(override),
  played: family,
  pending: nullable(override),
  receiver,
  otherReceivers: list(receiver, 0, 5),
  workshops: list(shape({ site: label, receiver: id, winner: override }), 0, 6),
  receipts: list(receipt),
  opening,
  openingDigest: hash,
  verdict: shape({
    tick: u32,
    finishMask: mask,
    delta: integer(-5, 5),
    fares: list(fare, 6, 6),
    scores: list(signed, 6, 6),
    value: signed,
    active: flag,
    base: family,
    next: nullable(family),
  }),
});
export type AtlasPacket = Parsed<typeof schema>;
export type Opening = Parsed<typeof opening>;
export type TravelOrder = Parsed<typeof order>;

function travel(ok: unknown, field: string): asserts ok {
  requireThat(ok, "travel", field);
}
function settle(ok: unknown, field: string): asserts ok {
  requireThat(ok, "settlement", field);
}

function boardState(p: AtlasPacket) {
  const maker = 1 + ((p.rematch + p.contest - 1) % 6);
  const shift = [-1, 1, -2, 2][Math.floor((p.contest - 1) / 6)];
  travel(p.contest <= p.length && p.maker === maker, "maker");
  travel(
    p.seal.every((s, i) => s === 1 + ((maker - 1 + shift + i + 6) % 6)),
    "seal",
  );
  travel(
    unique(p.originalStarts) &&
      p.starts.every((site, i) => site === p.originalStarts[(i + p.rematch) % 6]),
    "starting rotation",
  );
  const { lift, power } = p;
  const count = (m: number) => m.toString(2).split("1").length - 1;
  travel(
    lift.loads.every((n, i) => n === count(lift.punches[i])),
    "distinct lift users",
  );
  travel((lift.occupants[0] & lift.occupants[1]) === 0, "floor occupancy");
  const pair = ["SO", "BC", "MY", "FT"].find((s) => s.includes(lift.old));
  travel(pair, "lift pair");
  const [left, right] = lift.loads;
  travel(lift.next === (left === right ? lift.old : pair[Number(left > right)]), "high side");
  travel(power.enabled === (power.front | power.reserve), "powered exits");
}

function graph(p: AtlasPacket) {
  const byLane = new Map(p.lanes.map((l) => [l.id, l]));
  const sites = new Map(p.sites.map((s) => [s.id, s]));
  travel(sites.size === p.sites.length && byLane.size === p.lanes.length, "duplicate site or lane");
  for (const l of p.lanes)
    travel(l.from !== l.to && sites.has(l.from) && sites.has(l.to), "lane endpoints");
  const charges = new Map<number, string>();
  function walk(origin: string, legs: TravelOrder["legs"], allowance = Infinity) {
    const paid: string[] = [];
    let steps = 0,
      tolls = 0,
      now = origin;
    const path = [now];
    travel(unique(legs.map((l) => l.lane)), "lane reuse");
    for (const l of legs) {
      const lane = byLane.get(l.lane);
      travel(lane && (l.direction === 1 || !lane.oneWay), "lane direction");
      travel((l.direction ? lane.from : lane.to) === now, "route continuity");
      const next = l.direction ? lane.to : lane.from;
      // Name the paid traversal in walking direction, independent of
      // which endpoint happened to be stored first in the lane table.
      if (lane.toll || steps + lane.steps > allowance) paid.push(`${now}-${next}`);
      now = next;
      path.push(now);
      steps += lane.steps;
      tolls += lane.toll;
    }
    travel(unique(path), "site reuse");
    const last = sites.get(now);
    travel(last, "landing");
    return { last, path, steps, tolls, paid };
  }
  for (const [i, o] of p.orders.entries()) {
    const { last, steps, tolls, paid } = walk(o.origin, o.legs, o.seat === p.maker ? 3 : 1);
    if (paid.length) charges.set(o.seat, paid.join("+"));
    const added = Math.max(0, steps - (o.seat === p.maker ? 3 : 1));
    travel(o.seat !== p.maker || steps > 0, "maker Hold");
    travel(o.seat === i + 1 && o.endpoint === last.id && o.mark === last.mark, "seat or landing");
    travel(
      added <= 1 &&
        o.reserved === added + tolls &&
        o.debit === o.reserved &&
        o.fares - o.debit === o.after,
      "travel price",
    );
    travel((o.claim === "flag") === (steps > 0 && last.service === "flag"), "flag claim");
    if (o.claim && o.claim !== "flag")
      travel(steps > 0 && last.service === "Workshop", "claim service");
  }
  // Traversal direction is implicit only for the compact comparison paths.
  const probe = p.probe;
  travel(
    probe.before !== probe.changed && sites.get(probe.trigger)?.service === "Switch",
    "trigger",
  );
  const decisions = probe.branches.map((b) => {
    let now = probe.origin;
    const legs = b.legs.map((n) => {
      const l = byLane.get(n);
      travel(l, "probe lane");
      const direction = Number(l.from === now);
      now = direction ? l.to : l.from;
      return { lane: n, direction };
    });
    const { path, last } = walk(probe.origin, legs);
    const pass = [...new Set(path.slice(1, -1).filter((s) => sites.get(s)?.service === "Switch"))];
    travel(
      last.id === probe.endpoint && last.service === probe.service && same(pass, b.pass),
      "interior or endpoint",
    );
    const changed = pass.includes(probe.trigger);
    travel(
      b.views.every((v) => v === (changed ? probe.changed : probe.before)),
      "shared departure",
    );
    return changed;
  });
  travel(decisions[0] !== decisions[1], "non-contrasting paths");
  return { sites, charges };
}

function checkOpening(o: Opening) {
  const valid = ([x, y, r, t]: number[]) => x < r && y < t;
  settle(valid(o.road.envelope) && o.volumesMm.every(([, box]) => valid(box)), "terrain bounds");
  settle(
    unique(o.gates.map(([name]) => name)) &&
      o.gates.every(
        ([, x, y, , box]) => valid(box) && x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3],
      ),
    "gate exclusions",
  );
  const nodes = [...o.volumesMm, ...o.bodies].map(([key]) => key);
  const available = new Set(nodes);
  settle(unique(nodes) && available.has(o.gauge.target) && o.gauge.off < o.gauge.on, "gauge");
  settle(
    o.dependencies.every(([from, to]) => available.has(from) && available.has(to)),
    "dependency",
  );
  settle(
    o.edits.every((e) => e.placement <= o.bodies.length && e.revision <= o.revision),
    "edit target",
  );
}

// A particular flag has one winner. A district likewise has one
// Workshop, whose offers need an independent receiver observation.
// First encountered in seal order wins each key, regardless of arrival.
function claims(p: AtlasPacket, sites: ReturnType<typeof graph>["sites"]) {
  const services = p.sites.filter((s) => s.service === "Workshop");
  travel(unique(services.map((s) => s.district)), "district Workshop");
  const bySite = new Map<string, TravelOrder[]>();
  for (const seat of p.seal) {
    const bid = p.orders[seat - 1];
    if (!bid.claim) continue;
    const offers = bySite.get(bid.endpoint) ?? [];
    offers.push(bid);
    bySite.set(bid.endpoint, offers);
  }
  const workshopCount = Array.from(bySite.keys()).filter(
    (key) => sites.get(key)?.service === "Workshop",
  ).length;
  settle(
    workshopCount === p.workshops.length && unique(p.workshops.map((w) => w.site)),
    "Workshop coverage",
  );
  const measured = [p.receiver, ...p.otherReceivers];
  const available = new Map(measured.map((r) => [r.id, r]));
  requireThat(
    available.size === measured.length && measured.length === Math.max(1, workshopCount),
    "receiver",
    "inventory",
  );
  for (const r of measured) {
    const valid = r.contact && r.measured >= r.threshold && r.holdTicks >= r.requiredTicks;
    requireThat(r.eligible === valid, "receiver", "measured response");
  }
  const visited = sites.get(p.opening.site);
  settle(visited && visited.district === p.opening.world, "opening district");
  let pending: AtlasPacket["pending"] = null;
  for (const w of p.workshops) {
    const bids = bySite.get(w.site);
    settle(bids && w.winner.seat === bids[0].seat && w.winner.family === bids[0].claim, "priority");
    requireThat(
      available.get(w.receiver)?.eligible && available.delete(w.receiver),
      "receiver",
      "Workshop measurement",
    );
    if (sites.get(w.site)?.district === visited.district) pending = w.winner;
  }
  settle(
    pending
      ? p.pending?.seat === pending.seat && p.pending.family === pending.family
      : p.pending === null,
    "new override",
  );
  return bySite.values();
}

function settlement(p: AtlasPacket, { sites, charges }: ReturnType<typeof graph>) {
  const { verdict: v, opening: o } = p;
  const totals = marks.map(
    (m) => p.orders.filter((o) => o.mark === m).length + (p.cargo?.mark === m ? 2 : 0),
  );
  const winner = p.seal
    .map((s) => p.orders[s - 1].mark)
    .find((m) => totals[marks.indexOf(m)] === Math.max(...totals));
  settle(same(totals, p.votes) && p.winner === winner && o.kit === winner, "vote");
  settle(p.played === (p.previous?.family ?? p.base) && o.encounter === p.played, "old override");
  settle(o.board === p.board && o.site === p.orders[p.maker - 1].endpoint, "opening");
  const groups = claims(p, sites);
  const { initial, off, on } = o.gauge;
  const active = v.value >= on || (v.value > off && initial >= on);
  const successor = active ? { A: "B", B: "C", C: "A" } : { A: "C", B: "A", C: "B" };
  settle(
    v.active === active &&
      v.base === successor[p.played] &&
      v.next === (p.contest === p.length ? null : (p.pending?.family ?? v.base)),
    "verdict",
  );

  // A single travel record is a zero-baseline score delta. The running ledger
  // retains the prior totals. No second ticket can pay an already settled effect.
  const finished = p.orders.map((_, i) => (v.finishMask >> i) & 1);
  const delta = 6 * finished[p.maker - 1] - finished.reduce((a, b) => a + b, 0);
  settle(
    v.delta === delta && v.scores.every((n, i) => n === (i + 1 === p.maker ? delta : 0)),
    "maker delta",
  );
  type Effect = Parsed<typeof receipt>["effect"];
  const required = new Map<string, { beneficiary: number | null; cause: string | null }>();
  function need(
    effect: Effect,
    actor: number | null,
    beneficiary: number | null,
    cause: string | null,
  ) {
    required.set(`${effect}/${actor}`, { beneficiary, cause });
  }
  if (p.cargo) need("cargo", p.cargo.seat, p.maker, `prior-${p.cargo.mark}`);
  if (p.previous) need("consume", p.previous.seat, p.maker, `prior-${p.previous.family}`);
  for (const [i, order] of p.orders.entries()) {
    const { seat, after } = order;
    const depot = order.legs.length > 0 && sites.get(order.endpoint)?.service === "Depot";
    settle(v.fares[i] === Math.min(4, after + Number(depot) + finished[i]), "income");
    if (order.debit) need("debit", seat, seat, charges.get(seat) ?? "");
    if (depot) need("depot", seat, seat, order.endpoint);
    if (finished[i]) need("fare", seat, seat, "finish");
  }
  for (const [first, ...others] of groups) {
    if (first.claim === "flag") need("flag", first.seat, first.seat, first.endpoint);
    else need("pending", first.seat, null, `fan-${first.claim}`);
    for (const lost of others) need("lost", lost.seat, first.seat, `seal-${first.seat}`);
  }
  // The gauge event label is supplied by the plate, checked at the Atlas handoff.
  need("successor", null, null, null);
  need("score", p.maker, p.maker, `finish-${v.finishMask}`);
  let tick = -1,
    ordinal = 0;
  for (const receipt of p.receipts) {
    const key = `${receipt.effect}/${receipt.actor}`;
    settle(
      receipt.tick >= tick &&
        receipt.tick <= v.tick &&
        receipt.ordinal === (receipt.tick === tick ? ordinal + 1 : 1),
      "receipt order",
    );
    const expected = required.get(key);
    settle(
      expected && expected.beneficiary === receipt.beneficiary && required.delete(key),
      "receipt identity",
    );
    settle(expected.cause === null || expected.cause === receipt.cause, "receipt cause");
    if (["score", "successor", "fare"].includes(receipt.effect))
      settle(receipt.tick === v.tick, "verdict time");

    tick = receipt.tick;
    ordinal = receipt.ordinal;
  }
  settle(required.size === 0, "missing receipt");
}

// A field must pass the same construction checks before travel as it
// will when the completed C3 record is read back.
export function readOpening(value: unknown): Opening {
  const record = opening(value, "opening");
  checkOpening(record);
  return record;
}

export async function readAtlas(value: unknown): Promise<AtlasPacket> {
  const p = schema(value, "C3");
  boardState(p);
  const sites = graph(p);
  requireThat(p.openingDigest === (await fingerprint(p.opening)), "integrity", "opening bytes");
  checkOpening(p.opening);
  settlement(p, sites);
  return p;
}
