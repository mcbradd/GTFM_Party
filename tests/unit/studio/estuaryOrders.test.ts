import assert from "node:assert/strict";
import test from "node:test";
import { type Board, chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { type Offer, openOrders } from "../../../src/games/edition/atlas/orders.ts";
import { supplyVote } from "../../../src/games/edition/atlas/supply.ts";
import type { Mark } from "../../../src/games/edition/atlas/survey.ts";

const scope = { room: 18, revision: 2, epoch: 1, start: 500, online: true };
const open = (b = openingBoard()) => openOrders(b, scope);
type Desk = Awaited<ReturnType<typeof open>>;
function packet(d: Desk, seat: number, path: string[], offer: Offer = null, id = 1, tick = 0) {
  const plan = d.prepare(seat, path, offer);
  assert(plan);
  return { id, tick, plan };
}
const paths = [["EMa", "EMl"], ["EFb"], ["ETw"], ["ESb", "ESa"], ["EYw"], ["EBb", "EBl"]];
async function journey(
  b: Board,
  chosen: string[][],
  offers: Record<number, Offer> = {},
  reverse = false,
) {
  const desk = await open(b);
  for (const seat of reverse ? chairs.toReversed() : chairs) {
    const request = packet(desk, seat, chosen[seat], offers[seat]);
    assert.equal(desk.lock(seat, request, 500).reason, "sealed");
  }
  const arrival = desk.reveal(500);
  assert(arrival);
  return arrival;
}

test("G32 six atomic orders reveal only the seals, preserve a rejected draft and require a new Lock", async () => {
  const d = await open();
  const draft = ["ESb", "ESl", "ESw"];
  const rejected = packet(d, 3, draft, { kind: "Workshop", recipe: 2, receiver: 1 });
  const before = d.publicState();
  assert.equal(d.lock(3, rejected, 500).reason, "offer");
  assert.deepEqual(d.publicState(), before);
  assert.deepEqual(rejected.plan.quote.path, draft);
  const travel = packet(d, 3, draft, { kind: "travel" }, 2);
  assert(!d.publicState().sealed.some(Boolean));
  const ok = d.lock(3, travel, 510);
  assert.deepEqual(ok, { reason: "sealed", id: 2, reserved: 1 });
  assert.deepEqual(d.publicState(), {
    ...before,
    sealed: [false, false, false, true, false, false],
  });
  assert.deepEqual(d.lock(3, travel, 520), ok);
  assert.equal(d.lock(3, { ...travel, id: 3 }, 520).reason, "closed");
  assert(!d.reveal(530));
  assert(!d.reveal(15699.99));
  const a = d.reveal(15700);
  assert(a);
  assert.deepEqual(
    a.orders.map((o) => o.source),
    ["default", "default", "default", "lock", "default", "default"],
  );
  assert.equal(a.orders[3].debit, 1);
  assert(a.orders.every((o, i) => i === 3 || (!o.offer && o.debit === 0)));
  assert.deepEqual(d.lock(3, travel, 15720), ok);
  travel.plan.quote.path.pop();
  a.orders[3].debit = 0;
  assert.equal(d.reveal(15800)?.orders[3].debit, 1);
  assert.equal(d.lock(3, travel, 15730).reason, "conflict");
  assert.deepEqual(d.reveal(15800)?.orders[3].quote.path, draft);
});

test("G32 deny seat, session, drifted charge, false service and wrong cutoff without leaking another order", async () => {
  const b = openingBoard(),
    d = await open(b);
  const req = packet(d, 0, paths[0]);
  assert.equal(d.lock(1, req, 500).reason, "quote");
  const old = await openOrders(b, { ...scope, epoch: 2 });
  assert.equal(old.lock(0, req, 500).reason, "quote");
  const corrupt = structuredClone(req);
  corrupt.plan.quote.cost = -1;
  assert.equal(d.lock(0, corrupt, 500).reason, "quote");
  assert.equal(
    d.lock(0, packet(d, 0, paths[0], { kind: "Switch", exit: "ESp" }, 2), 510).reason,
    "offer",
  );
  assert.equal(d.lock(0, packet(d, 0, paths[0], null, 3, 899), 511).reason, "early");
  const last = packet(d, 0, paths[0], null, 4, 899);
  assert.equal(d.lock(0, last, 15699.999).reason, "sealed");
  assert.equal(d.lock(1, packet(d, 1, paths[1], null, 2, 899), 15700).reason, "late");
  const local = await openOrders(b, { ...scope, online: false });
  assert.equal(local.lock(0, packet(local, 0, paths[0], null, 1, 899), 15500).reason, "late");
  assert(local.reveal(15500)?.orders.every((o) => o.source === "default"));
});

test("G33 a full purse pays before Depot, then finish income. All six share access, Hold pays nothing", async () => {
  const b = openingBoard();
  b.positions.fill("EMa");
  b.fares.fill(4);
  b.positions[5] = "EMd";
  const d = await open(b);
  const trips = [
    ["EMa", "EMl", "EFl", "EFa", "EBd"],
    ...Array(4).fill(["EMa", "EMl", "EMd"]),
    ["EMd"],
  ];
  for (const i of chairs) assert.equal(d.lock(i, packet(d, i, trips[i]), 500).reason, "sealed");
  const a = d.reveal(500);
  assert(a);
  assert.deepEqual(a.orders[0].purse, [4, 2, 3]);
  assert.equal(a.orders[5].quote.depot, 0);
  assert.equal(a.orders[5].quote.service, "none");
  assert.deepEqual(
    a.orders.slice(1, 5).map((o) => o.purse),
    Array(4).fill([4, 3, 4]),
  );
  assert.throws(() => d.finish([2400, null, null, null, null, null]));
  const result = d.finish([10, 10, 20, 2399, null, null]);
  assert.deepEqual(result?.points, [5, 4, 3, 2, 0, 0]);
  assert.deepEqual(result?.fares, [4, 4, 4, 4, 4, 4]);
  assert.deepEqual(d.finish([10, 10, 20, 2399, null, null]), result);
  assert.throws(() => d.finish([1, 1, 1, 1, 1, 1]));
});

test("G34 a switch turns once for two passers, a Keep beats them, and reveal order never changes priority", async () => {
  const b = openingBoard();
  b.positions.fill("EMa");
  const pass = ["EMa", "EMs", "EMd"];
  const trips = [pass, pass, ...Array(4).fill(["EMa", "EMs"])];
  const unopposed = await journey(b, trips);
  assert.equal(unopposed.switches, 1);
  assert.deepEqual(unopposed.traffic.M, [0, 1]);
  const offers: Record<number, Offer> = {
    2: { kind: "Switch", exit: "ESp" },
    5: { kind: "Switch", exit: "EFc" },
  };
  const guarded = await journey(b, trips, offers);
  assert.equal(guarded.switches, 0);
  assert.deepEqual(guarded.claims["Switch/M"], [5, 2]);
  assert.equal(guarded.orders[2].won, false);
  assert.deepEqual(guarded, await journey(b, trips, offers, true));
  const landmarks = await journey(
    b,
    chairs.map(() => ["EMa", "EMl"]),
  );
  assert.equal(landmarks.flags.M, 5);
  assert.deepEqual(landmarks.claims["flag/M"], [5, 0, 1, 2, 3, 4]);
});

test("G34 cargo already waiting votes now. New arrivals at different posts compete by receiving district", async () => {
  const b = openingBoard();
  b.cargo.M = { seat: 2, mark: "G" };
  b.positions[1] = "ETd";
  b.positions[5] = "ECd";
  const trips = structuredClone(paths);
  trips[1] = ["ETd", "ETp"];
  trips[5] = ["ECd", "ECp"];
  const result = await journey(b, trips, {
    1: { kind: "Dispatch", district: "M", mark: "L" },
    5: { kind: "Dispatch", district: "M", mark: "S" },
  });
  assert.deepEqual(result.claims["Dispatch/M"], [5, 1]);
  assert.deepEqual(result.cargo.M, { seat: 5, mark: "S" });
  assert.deepEqual(result.supply.cargo, b.cargo.M);
  // Both posts vote Leaf. Two old Gear votes tie it, and P6 breaks the tie.
  assert.deepEqual(result.supply.totals, { G: 3, L: 3, S: 2 });
  assert.equal(result.supply.deciding, 5);
  assert.equal(result.supply.winner, "L");
  const d = await open(b);
  assert.equal(
    d.lock(1, packet(d, 1, trips[1], { kind: "Dispatch", district: "S", mark: "S" }), 500).reason,
    "offer",
  );
});

test("G35 Mallow can change the winning kit three ways and gets no decisive credit for a landslide", async () => {
  const rows = [
    ["ETw", "EYw", "SGL"],
    ["ETd", "EYd", "GGG"],
    ["ETl", "EYl", "LLL"],
  ];
  for (const [pearl, snip, win] of rows)
    for (const [i, stop] of ["EBb", "EBa", "EBl"].entries()) {
      const trips = structuredClone(paths);
      if (pearl === "ETl") {
        trips[1].push("EFl");
        trips[3] = ["ESb", "ESl"];
      }
      if (pearl !== "ETw") trips[2].push(pearl);
      if (snip !== "EYw") trips[4].push(snip);
      trips[5] = stop === "EBb" ? ["EBb"] : ["EBb", stop];
      const a = await journey(openingBoard(), trips);
      assert.equal(a.supply.winner, win[i]);
      assert.equal(a.alternatives[5].length, pearl === "ETw" ? 2 : 0);
      assert.equal(a.alternatives[0].length, 0);
    }
});

test("G35 independent tally across 83,106 endpoint, sender, mark and priority patterns", () => {
  const colors: Mark[] = ["G", "L", "S"];
  let cases = 0;
  for (let pattern = 0; pattern < 729; pattern++) {
    const votes = chairs.map((i) => colors[Math.floor(pattern / 3 ** i) % 3]);
    for (let j = -1; j < 18; j++)
      for (const first of chairs) {
        const cargo = j < 0 ? null : { seat: Math.floor(j / 3), mark: colors[j % 3] };
        const ballots = cargo ? [...votes, cargo.mark, cargo.mark] : votes;
        const counts = colors.map((c) => ballots.filter((x) => x === c).length);
        const tied = colors.filter((_, i) => counts[i] === Math.max(...counts));
        const order = chairs.map((i) => (first + i) % 6);
        const deciding = order.find((i) => tied.includes(votes[i]));
        assert(deciding !== undefined);
        const result = supplyVote(votes, order, cargo);
        assert.equal(result.winner, votes[deciding]);
        assert.equal(result.deciding, tied.length > 1 ? deciding : null);
        assert.deepEqual(
          colors.map((c) => result.totals[c]),
          counts,
        );
        cases++;
      }
  }
  assert.equal(cases, 83106);
});

test("G32–35 Quill can reach Great Wheel only with the prior Switch setting, and prior Dispatch breaks a tie", async () => {
  async function play(throwSwitch: boolean, mail: boolean) {
    let b = openingBoard();
    const ends = [
      ["ECa", "EFa", "ETd", "ESa", "EYw", "EBb"],
      ["ECa", "EFl", "ETs", "ESs", "EYw", "EBb"],
      ["ECa", "EFa", "ETp", "ESa", "EYw", "EBb"],
    ];
    for (const [n, row] of ends.entries()) {
      const d = await open(b);
      for (const seat of chairs.toReversed()) {
        const from = b.positions[seat],
          target = row[seat];
        const offer: Offer =
          n === 1 && seat === 3 && throwSwitch
            ? { kind: "Switch", exit: "EMa" }
            : n === 2 && seat === 2 && mail
              ? { kind: "Dispatch", district: "M", mark: "G" }
              : null;
        const request = packet(d, seat, from === target ? [from] : [from, target], offer);
        assert.equal(d.lock(seat, request, 500).reason, "sealed");
      }
      const a = d.reveal(500);
      assert(a);
      const verdict = d.finish([10, 20, 30, null, 40, 50]);
      assert(verdict.next);
      b = verdict.next;
      assert.equal(b.fares[3], 1);
      assert.equal(b.previous, ["C", "F", "T"][n]);
    }
    const fourth = await open(b);
    assert.equal(fourth.desk.maker, 3);
    assert.equal(fourth.desk.tide, "high");
    const take = ["ESa", "EMa", "EMl"];
    if (!throwSwitch) {
      assert(!fourth.desk.choices(3).some((q) => q.endpoint === "EMl"));
      const approach = fourth.desk.quote(3, ["ESa", "ESs", "ECs", "ECa", "EMa"]);
      assert(approach);
      assert.deepEqual(
        approach.passes.map((p) => p.district),
        ["S", "C"],
      );
      return;
    }
    for (const seat of chairs) {
      const req = packet(fourth, seat, seat === 3 ? take : [b.positions[seat]]);
      assert.equal(fourth.lock(seat, req, 500).reason, "sealed");
    }
    const a = fourth.reveal(500);
    assert(a);
    assert.deepEqual(a.orders[3].purse, [1, 0, 0]);
    assert.equal(a.landing.plate, "M1");
    assert.deepEqual(a.supply.totals, { G: mail ? 4 : 2, L: 2, S: 2 });
    assert.equal(a.supply.winner, mail ? "G" : "L");
    assert(!a.cargo.M);
    assert.equal(fourth.finish([null, null, null, 2399, null, null]).next?.cameFrom[3], "ESa");
  }
  await play(true, true);
  await play(true, false);
  await play(false, true);
});

test("G34 every seat can win a Workshop against five rivals, the next visit consumes the old one before a replacement", async () => {
  for (const lead of chairs) {
    const b = openingBoard(12, (lead + 1) % 6);
    b.positions.fill("EMl");
    const d = await openOrders(
      b,
      scope,
      (district, seat, receiver, recipe) =>
        district === "M" && receiver === 1 && recipe === seat + 1,
    );
    for (const seat of chairs.toReversed()) {
      const request = packet(d, seat, ["EMl", "EMw"], {
        kind: "Workshop",
        receiver: 1,
        recipe: seat + 1,
      });
      assert.equal(d.lock(seat, request, 500).reason, "sealed");
    }
    const a = d.reveal(500);
    assert(a);
    assert.equal(a.workshops.M.seat, lead);
    assert.equal(a.orders.filter((o) => o.won === false).length, 5);
    const { next } = d.finish(chairs.map(() => null));
    assert(next);
    assert.deepEqual(a.workshops, next.workshops);
    // A later legal landing uses the waiting item even with a new bid on that trip.
    next.previous = "B";
    next.positions.fill("EMl");
    const later = await openOrders(next, scope, () => true);
    for (const seat of chairs) {
      assert.equal(
        later.lock(
          seat,
          packet(later, seat, ["EMl", "EMw"], { kind: "Workshop", receiver: 2, recipe: 9 }),
          500,
        ).reason,
        "sealed",
      );
    }
    const r = later.reveal(500);
    assert(r);
    assert.deepEqual(r.consumed, a.workshops.M);
    assert.equal(r.workshops.M.recipe, 9);
  }
});

test("G33 all finish masks settle income only once and the last verdict cannot open more Orders", async () => {
  const b = openingBoard(24);
  b.contest = 24;
  for (let mask = 0; mask < 64; mask++) {
    const d = await open(b);
    const a = d.reveal(15700);
    assert(a);
    const ticks = chairs.map((i) => (mask & (1 << i) ? 2399 : null));
    const v = d.finish(ticks);
    assert.equal(v.next, null);
    assert.deepEqual(
      v.fares,
      a.orders.map((o, i) => o.purse[2] + Number(ticks[i] !== null)),
    );
    assert.deepEqual(
      v.points,
      ticks.map((t, i) =>
        t === null ? (i === 5 ? -5 : 0) : ticks.filter((x) => x === null).length + Number(i === 5),
      ),
    );
    assert.deepEqual(d.finish(ticks), v);
  }
});

test("G32 the published start binds a trip, and no Workshop callback can interleave a second seal or reveal", async () => {
  const old = await open();
  const later = await openOrders(openingBoard(), { ...scope, start: 30500.25 });
  const path = ["ESb", "ESl", "ESw"];
  assert.equal(later.lock(3, packet(old, 3, path), 30500.25).reason, "quote");
  let calls = 0;
  const desk = await openOrders(openingBoard(), scope, () => {
    calls++;
    assert.equal(desk.lock(3, packet(desk, 3, ["ESb"], null, 2), 500).reason, "busy");
    assert(!desk.reveal(15700));
    return true;
  });
  const first = packet(desk, 3, path, { kind: "Workshop", receiver: 2, recipe: 8 });
  assert.equal(desk.lock(3, first, 500).reason, "sealed");
  assert.equal(desk.lock(3, first, 503).reserved, 1);
  assert.equal(calls, 1);
  assert.equal(desk.reveal(15700)?.orders[3].debit, 1);
});

test("G32 refuse malformed ownership tables and unstable finish inputs before settlement", async () => {
  for (const key of ["cargo", "workshops", "flags"])
    for (const value of [[], false, 2, "bad", null]) {
      await assert.rejects(open({ ...openingBoard(), [key]: value }));
    }
  const d = await open();
  assert(d.reveal(15700));
  const ticks = Array(6).fill(null);
  let n = 0;
  Object.defineProperty(ticks, 0, { get: () => [null, 0, 2399, null][n++] });
  assert.throws(() => d.finish(ticks));
  assert.equal(n, 0);
  assert.equal(d.finish([null, 0, 1, 2, 3, null]).points[0], -5);
});

test("G35 a landslide still preserves the lawful losing comparisons and seal order", async () => {
  const trips = [
    ["EMa", "EMl"],
    ["EFb", "EFl"],
    ["ETw", "ETl"],
    ["ESb", "ESl"],
    ["EYw", "EYl"],
    ["EBb"],
  ];
  const result = await journey(openingBoard(), trips);
  assert.equal(result.alternatives[5].length, 0);
  assert.equal(result.comparisons[5].length, 2);
  for (const row of result.comparisons[5]) {
    assert.equal(row.winner, "L");
    assert(row.totals.L >= 5);
    assert.equal(row.deciding, null);
    assert.deepEqual(row.seal, [5, 0, 1, 2, 3, 4]);
    assert.equal(row.cost, 0);
    assert.equal(row.path[0], "EBb");
  }
});
