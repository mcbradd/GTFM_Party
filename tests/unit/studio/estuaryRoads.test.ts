import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  districtOrder,
  estuarySites,
  openingBoard,
  routeDesk,
  routesAt,
} from "../../../src/games/edition/atlas/estuary.ts";

const districts = Array.from("MOBTCFYS");
const sites = readFileSync("docs/production2/lock/sites.ndjson", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((s) => JSON.parse(s) as string[])
  .filter(([s]) => s.startsWith("E"));
const seats = [0, 1, 2, 3, 4, 5];

test("G31 every Estuary stop and all permanent roads match the locked survey", () => {
  assert.equal(sites.length, 64);
  assert.deepEqual(Object.keys(estuarySites).sort(), sites.map((r) => r[0]).sort());
  const marks: Record<string, number> = { G: 0, L: 0, S: 0 };
  for (const [id, name, plate] of sites) {
    const s = estuarySites[id];
    assert.deepEqual([s.name, s.plate], [name, plate]);
    const mark = ["ETb", "EOb", "EFb", "EYc", "EBc"].includes(id)
      ? "G"
      : "LGSGSLSL"["lasdbcwp".indexOf(id[2])];
    assert.equal(s.mark, mark);
    marks[mark]++;
  }
  assert.deepEqual(marks, { G: 21, L: 22, S: 21 });
  const pair = (a: string, b: string) => [a, b].sort().join("-");
  const expected = directRoads()
    .map(([a, b]) => pair(`E${a}`, `E${b}`))
    .sort();
  const lanes = routesAt(1, 24, 0);
  const fixed = lanes.filter((l) => l.kind === "road");
  assert.equal(fixed.length, 120);
  assert.deepEqual(fixed.map((l) => pair(l.from, l.to)).sort(), expected);
  assert.deepEqual(
    fixed
      .filter((l) => l.steps === 2)
      .map((l) => l.from[1])
      .sort(),
    districts.toSorted(),
  );
  assert(fixed.every((l) => l.oneWay === false && l.toll === 0));
  assert.equal(new Set(lanes.map((l) => l.id)).size, lanes.length);
});

function directRoads() {
  const roads = "SlCl SsCs BlOl BsOs YlFl YsFs MlTl MsTs SaBa SdYa BdFa CaMa CdYd FdTa OaMd OdTd"
    .split(" ")
    .map((s) => [s.slice(0, 2), s.slice(2)]);
  for (const world of districts) {
    for (const path of [
      "lasdl",
      "lba",
      "acs",
      "spd",
      "dwl",
      "MBTY".includes(world) ? "bp" : "cw",
    ]) {
      for (let i = 1; i < path.length; i++) roads.push([world + path[i - 1], world + path[i]]);
    }
  }
  return roads;
}

test("G31 all 256 switch masks keep permanent lanes and only the posted tide, diagonal and last round links", () => {
  const fixed = routesAt(1, 24, 0).filter((l) => l.kind === "road");
  assert.equal(districtOrder, "MOBTCFYS");
  for (const [contest, high, odd, last] of [
    [1, false, true, false],
    [3, false, true, false],
    [4, true, true, false],
    [6, true, true, false],
    [7, false, false, false],
    [12, true, false, false],
    [19, false, false, true],
    [24, true, false, true],
  ] as const) {
    const table = high
      ? ["SaYbMa", "BaTcCp", "FaOcSw", "TaCcBp"]
      : ["MaFcSp", "OaYcFp", "CaBcTb", "YaBbOp"];
    for (let mask = 0; mask < 256; mask++) {
      const lanes = routesAt(contest, 24, mask);
      assert.deepEqual(
        lanes.filter((l) => l.kind === "road"),
        fixed,
      );
      const active = lanes
        .filter((l) => l.oneWay)
        .map((l) => [l.from, l.to, l.steps, l.toll])
        .sort();
      assert.deepEqual(
        active,
        table
          .map((s) => {
            const j = (mask >> districts.indexOf(s[0])) & 1;
            return [`E${s.slice(0, 2)}`, `E${s.slice(2 + 2 * j, 4 + 2 * j)}`, 2, Number(high)];
          })
          .sort(),
      );
      assert.deepEqual(
        lanes
          .filter((l) => !l.oneWay && l.kind !== "road")
          .map((l) => [l.from.slice(1), l.to.slice(1)].sort().join("") + l.steps + l.toll)
          .sort(),
        [
          "OlSl11",
          "BlYl11",
          "ClTl11",
          "FlMl11",
          odd ? "SwTw20" : "OwYp20",
          ...(last ? ["BcFc11"] : []),
        ].sort(),
      );
    }
  }
});

test("G31 equal cost alternatives keep their actual passage and bans apply to hosting only", () => {
  const start = openingBoard();
  const board = routeDesk(start);
  assert.deepEqual(board.seal, [5, 0, 1, 2, 3, 4]);
  assert.deepEqual(board.fallback(0).path, ["EMa", "EMl"]);
  const left = board.quote(0, ["EMa", "EMl", "EMd"]),
    right = board.quote(0, ["EMa", "EMs", "EMd"]);
  assert(left && right);
  for (const q of [left, right])
    assert.deepEqual(
      [q.steps, q.cost, q.mark, q.after, q.depot, q.service],
      [2, 0, "G", 1, 1, "Depot"],
    );
  assert.deepEqual(left.passes, []);
  assert.deepEqual(right.passes, [{ district: "M", at: 1, current: "EFc", unopposed: "ESp" }]);
  assert(!board.quote(0, ["EMa", "EMs", "EMa"]));
  assert(!board.quote(0, ["EMa"]));
  assert(!board.quote(0, ["EMa", "ESp"]));
  assert(!board.quote(0, ["EMa", "EMs", "EMd", "EMw", "EMl", "EMb"]));
  start.personal[0] = "C";
  start.previous = "M";
  const other = routeDesk(start);
  assert(!other.quote(0, left.path));
  assert(!other.quote(0, ["EMa", "ECa"]));
  assert(other.quote(0, ["EMa", "EMs", "ETs"]));
  assert(board.quote(0, left.path));
  right.path.pop();
  assert.deepEqual(board.quote(0, ["EMa", "EMs", "EMd"])?.path, ["EMa", "EMs", "EMd"]);
});

test("G31 travel charges before income and a single ticket cannot pay a scout's extension and ferry", () => {
  const b = openingBoard(12);
  b.contest = 4;
  b.positions[0] = "ESa";
  b.positions[3] = "ESa";
  const desk = routeDesk(b);
  assert(!desk.quote(0, ["ESa", "EYb"]));
  assert.equal(desk.quote(3, ["ESa", "EYb"])?.cost, 1);
  b.fares[0] = 2;
  const paid = routeDesk(b).quote(0, ["ESa", "EYb"]);
  assert(paid);
  assert.deepEqual([paid.extra, paid.tolls, paid.after], [1, 1, 0]);
  b.positions[3] = "EMa";
  b.flags.M = 3;
  const waived = routeDesk(b).quote(3, ["EMa", "EMl", "EFl", "EFa", "EFb"]);
  assert(waived);
  assert.deepEqual([waived.cost, waived.waived, waived.extra, waived.tolls], [1, [1], 1, 0]);
  b.fares[3] = 0;
  assert(!routeDesk(b).quote(3, waived.path));
  b.positions[1] = "EMd";
  b.fares[1] = 0;
  const hold = routeDesk(b).quote(1, ["EMd"]);
  assert(hold);
  assert.deepEqual([hold.mark, hold.service, hold.depot], ["G", "none", 0]);
  assert(!routeDesk(b).quote(1, ["EMd", "EMs", "EMp"]));
});

test("G31 all 5,184 Estuary start and exclusion combinations keep three free contours across two districts", () => {
  for (const [origin] of sites) {
    const b = openingBoard();
    b.positions.fill(origin);
    b.fares.fill(0);
    const desk = routeDesk(b);
    const permanent = (q: ReturnType<typeof desk.fallback>) =>
      q.legs.every((leg) => leg.kind === "road" && leg.steps === 1);
    const free = desk.choices(0).filter(permanent);
    assert(desk.choices(1).some((q) => permanent(q) && q.mark !== estuarySites[origin].mark));
    for (const prior of [null, ...districts])
      for (const own of [null, ...districts]) {
        const allowed = free.filter((q) => q.endpoint[1] !== prior && q.endpoint[1] !== own);
        b.previous = prior;
        b.personal[0] = own;
        const applied = routeDesk(b);
        assert.deepEqual(
          applied
            .choices(0)
            .filter(permanent)
            .map((q) => q.path),
          allowed.map((q) => q.path),
        );
        assert.equal(applied.fallback(0).cost, 0);
        assert(new Set(allowed.map((q) => estuarySites[q.endpoint].plate)).size >= 3, origin);
        assert(new Set(allowed.map((q) => q.endpoint[1])).size >= 2, origin);
      }
  }
});

test("G31 assign public starts, six private choices and priority across every rematch and contest", () => {
  for (const length of [12, 18, 24] as const)
    for (const rematch of seats) {
      const start = openingBoard(length, rematch);
      const origins = ["EMa", "EFb", "ETw", "ESb", "EYw", "EBb"];
      assert.deepEqual(
        start.positions,
        seats.map((i) => origins[(i + rematch) % 6]),
      );
      for (let n = 1; n <= length; n++) {
        start.contest = n;
        const desk = routeDesk(start);
        const maker = (rematch + n - 1) % 6;
        assert.equal(desk.maker, maker);
        const first = (maker + [5, 1, 4, 2][Math.floor((n - 1) / 6)]) % 6;
        assert.deepEqual(
          desk.seal,
          seats.map((s) => (s + first) % 6),
        );
        for (const s of seats) {
          const fallback = desk.fallback(s);
          assert(fallback.path.length > 1 && fallback.cost === 0);
          assert.deepEqual(desk.quote(s, fallback.path), fallback);
          assert.equal(desk.quote(s, [start.positions[s]]) !== undefined, s !== maker);
          assert.equal(desk.tide, n % 6 >= 1 && n % 6 <= 3 ? "low" : "high");
        }
      }
    }
});

test("G31 a scout sees public risk without finding out who will contest the passage", () => {
  const b = openingBoard();
  b.positions[5] = "ETs";
  b.cargo.M = { seat: 3, mark: "G" };
  const desk = routeDesk(b);
  const offer = desk.forecast(0, ["EMa", "EMs", "EMd"]);
  assert(offer);
  assert.deepEqual(offer.cargo, b.cargo.M);
  assert.deepEqual(offer.passages[0].defenders, [5]);
  assert.deepEqual(
    offer.otherMarks.map((v) => v.seat),
    [1, 2, 3, 4, 5],
  );
  assert.deepEqual(desk.forecast(0, ["EMa", "EMs"])?.higherPriority, [5]);
  assert.deepEqual(desk.forecast(5, ["ETs", "EMs"])?.higherPriority, []);
  assert.deepEqual(desk.calendar("S"), { open: false, next: 4, current: "EYb", alternate: "EMa" });
  assert.deepEqual(desk.forecast(0, offer.quote.path), offer);
  assert(!desk.forecast(1, offer.quote.path));
  assert.throws(() => routeDesk({ ...b, positions: Array(6) }));
  assert.throws(() => routeDesk({ ...b, fares: [-1, 4, 4, 4, 4, 4] }));
  assert.throws(() => routeDesk({ ...b, switches: 256 }));
  assert.throws(() => routeDesk({ ...b, contest: 0 }));
});

test("G31 avoid the previous stop for equivalent scouting trips and distinguish possible passers from bidders", () => {
  const b = openingBoard();
  b.contest = 3;
  b.positions[1] = "EFl";
  b.fares[1] = 4;
  b.flags.F = 1;
  const prior = routeDesk(b).fallback(1).endpoint;
  assert.equal(prior, "EFa");
  b.cameFrom[1] = prior;
  const alternate = routeDesk(b).fallback(1);
  assert.notEqual(alternate.endpoint, prior);
  assert.deepEqual([alternate.mark, alternate.cost, alternate.steps], ["G", 0, 1]);
  const c = openingBoard();
  c.contest = 2;
  c.previous = c.personal[0] = "M";
  c.visited = ["M4"];
  c.positions[0] = "EMs";
  c.positions[2] = "ETd";
  c.fares[2] = 2;
  for (const fare of [0, 1]) {
    c.fares[0] = fare;
    const f = routeDesk(c).forecast(2, ["ETd", "ETs"]);
    assert(f);
    assert.deepEqual(f.higherPriority, [0, 1]);
    assert.deepEqual(f.possiblePassers, fare ? [0] : []);
  }
});
