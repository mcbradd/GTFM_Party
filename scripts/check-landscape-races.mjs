// Test real simultaneous controls and collisions. race-sample exercises the
// host clock, draft timing and network handler separately in the Demo.
import assert from "node:assert/strict";
import { roundClock } from "../src/core/roundClock.ts";

// Preserve module initialization order.

import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

// A tied first, a late arrival, and a finish on the last legal tick.
// Neither network packet boundaries nor display rounding set the deadline.
const clock = roundClock();
const dt = 1 / 120;
assert.equal(clock.label(0, dt), "↑ 0s");
assert.equal(clock.remaining(40001), Infinity);
assert.equal(clock.label(40001, dt), "↑ 333s");
clock.finish(40001);
clock.finish(40001);
assert.equal(clock.label(40001, dt), "↓ 334s");
clock.finish(80001);
assert.equal(clock.remaining(80001), 1);
clock.finish(80002);
assert.equal(clock.remaining(80002), 0);
assert.equal(clock.label(80002, dt), "↓ 0s");
const early = roundClock();
for (const tick of [199, 202, 203, 204, 205, 206]) early.finish(tick);
assert.equal(early.remaining(206), 0);

await R.init();
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const load = (file) => server.ssrLoadModule("/src/games/edition/" + file + ".ts");
  const { river, courseBounds } = await load("river");
  const { cpuCourse } = await load("cpuCourses");
  const { openRace } = await load("raceLink");
  const { landscapePlans, landscapeMove, landscapeHint } = await load("landscapeRoute");
  const idle = {
    direction: 0,
    vertical: 0,
    jump: false,
    use: false,
    take: false,
    down: false,
    dropPressed: false,
    nextDevice: false,
    nextCargo: false,
  };
  const make = (seed) => river(undefined, undefined, undefined, courseBounds, seed);
  // A tiny bell flush with the convex surface overlapped at float
  // precision on these seeds. Exercise normal replay admission.
  for (const seed of [2, 4, 9]) {
    const race = make(seed);
    assert.ok(openRace(race, cpuCourse(race.terrain).hash), "Bell rejected on " + seed);
    race.dispose();
  }
  // Hoard the reusable ascent families on P1. Try to claim every
  // remaining lake kit on P2. A rejected claim must stay available.
  for (const shared of [false, true]) {
    const race = make(10);
    try {
      race.lineUp();
      race.startRace();
      const equip = (seat, word) => {
        assert.ok(race.buildCrossing(seat, "equip " + word, shared), word);
        race.race(race.racers.map(() => idle));
      };
      for (const word of ["balloon", "drone", "helicopter", "jetpack", "wing", "fan"])
        equip(0, word);
      for (const word of ["boat", "paddle", "mask", "tube", "board"]) equip(1, word);
      assert.equal(race.buildCrossing(1, "equip fins", shared), false, "Split every viable route");
      equip(0, "fins");
      equip(0, "wheel");
      assert.equal(
        race.buildCrossing(0, "equip spring", shared),
        false,
        "Removed the last flight route",
      );
      const prior = race.racers.map(() => ({ ...idle, up: false }));
      for (let t = 0; t < 60 / race.dt && !race.racers[0].finished; t++) {
        const last = prior[0];
        const move = landscapeMove(race, 0, last, t);
        prior[0] = move;
        race.race(
          race.racers.map((_, i) =>
            i
              ? idle
              : {
                  ...idle,
                  ...move,
                  vertical: -Number(move.up),
                  jump: move.up && !last.up,
                },
          ),
        );
      }
      assert.ok(race.racers[0].finished, "Protected route must be playable");
      assert.equal(race.racers.filter((r) => r.finished).length, 1);
    } finally {
      race.dispose();
    }
  }
  // A slope meeting a flat approach must not stop any walking racer
  // or require a jump over an internal edge (published course 86996).
  {
    const scene = make(86996);
    assert.ok(openRace(scene, cpuCourse(scene.terrain).hash));
    scene.lineUp();
    scene.startRace();
    for (const r of scene.racers) {
      r.solved.add("lake");
      r.solved.add("hill");
      r.body.setTranslation({ x: 2380, y: -220 }, true);
    }
    for (let t = 0; t < 300; t++) scene.race(scene.racers.map(() => ({ ...idle, direction: 1 })));
    for (const r of scene.racers)
      assert.ok(Math.abs(r.body.translation().x - 2768) < 1, JSON.stringify(r.body.translation()));
    scene.dispose();
  }
  // Approach flush joints on foot from both sides, including the
  // start of the uphill grade that stopped every seat on seed 336010.
  const { groundY } = await load("landform");
  let joins = 0;
  // The sweep includes the nearly parallel grades on 479 and 554.
  for (const seed of [336010, 86996, ...Array.from({ length: 1200 }, (_, i) => i)]) {
    const scene = make(seed);
    const land = scene.terrain.landscape;
    const points = land.ground.filter((p, i, list) => {
      const a = list[i - 1],
        b = list[i + 1];
      return a && b && p.x - a.x > 70 && b.x - p.x > 70 && (a.y !== p.y || b.y !== p.y);
    });
    if (points.length) {
      scene.lineUp();
      scene.startRace();
      for (const p of points) {
        const inputs = scene.racers.map((r, i) => {
          const direction = i % 2 ? 1 : -1;
          const x = p.x - direction * (38 + i * 3);
          for (const c of land.challenges) r.solved.add(c.kind);
          r.body.setTranslation({ x, y: groundY(land, x) - 25 }, true);
          r.body.setLinvel({ x: 0, y: 0 }, true);
          return { ...idle, direction };
        });
        for (let t = 0; t < 47; t++) scene.race(inputs);
        for (const [i, r] of scene.racers.entries())
          assert.ok(
            (r.body.translation().x - p.x) * inputs[i].direction > 12,
            JSON.stringify({ seed, i, p, at: r.body.translation() }),
          );
        joins++;
      }
    }
    scene.dispose();
  }
  assert.ok(joins > 2);
  console.log(joins, "flush joins crossed by six walkers");
  const orders = new Set();
  const tasks = new Set();
  const objectives = new Set();
  // Extremes among the first 1024 draws: drop, rise, lake depth, lake
  // width, total uphill travel. 294339 completes all six challenge orders.
  for (const seed of [878, 815, 736, 54, 497, 294339]) {
    const race = make(seed);
    const { landscape } = race.terrain;
    const order = landscape.challenges.map((c) => c.kind);
    orders.add(order.join("/"));
    const course = cpuCourse(race.terrain);
    tasks.add(course.briefing);
    assert.ok(openRace(race, course.hash), "Inadmissible maker course " + seed);
    // Check the admitted objects, independently of the briefing strings.
    const parcel = race.parcel;
    if (race.requireSwitch) {
      if (parcel) assert.ok(parcel.x >= landscape.finish.x);
      objectives.add(parcel ? "bell and parcel" : "bell");
    } else {
      assert.ok(parcel);
      if (parcel.x >= landscape.finish.x) {
        assert.ok(landscape.finish.y - parcel.y > 24 + 38, "Parcel reachable without jumping");
        objectives.add("jump for parcel");
      } else {
        assert.ok(
          parcel.x > race.startPoint.x && parcel.x < landscape.start.x + landscape.start.width,
        );
        objectives.add("starting parcel");
      }
    }
    const grid = race.racers.map((r) => r.body.translation());
    assert.equal(new Set(grid.map((p) => p.x)).size, 6);
    assert.ok(
      grid.every(
        (p) =>
          p.x >= landscape.start.x + 14 &&
          p.x <= landscape.start.x + landscape.start.width - 14 &&
          Math.abs(p.y + 24 - landscape.start.y) < 4,
      ),
    );
    race.startRace();
    const { racers } = race;
    assert.equal(new Set(racers.map((r) => r.body.translation().x)).size, 1);
    for (const { body } of racers) {
      const { x, y } = body.translation();
      assert.deepEqual({ x, y }, race.startPoint);
      assert.equal(Math.hypot(body.linvel().x, body.linvel().y), 0);
    }
    // Rotate first choice. Wait a tick for the actual pickups after each
    // wave of claims so later requests can inspect the worn equipment.
    for (let phase = 0; phase < 3; phase++) {
      let claimed;
      for (let i = 0; i < 6; i++) {
        const seat = (i + phase + seed) % 6;
        const options = landscapePlans(race, seat).next().value;
        // All six ask for the first accepted word before the next tick.
        // Losing a claim neither spends a creation nor prevents an alternate.
        const build = (word) => race.buildCrossing(seat, word, !!(seed % 2));
        if (claimed) {
          assert.equal(build(claimed), false, "Contested word awarded twice");
          assert.equal(race.buildsBySeat[seat].length, phase);
        }
        const accepted = options?.find((word) => word !== claimed && build(word));
        assert.ok(accepted, "No available tool on " + seed + " for P" + (seat + 1));
        claimed ??= accepted;
        assert.equal(race.buildsBySeat[seat].length, phase + 1);
      }
      race.race(racers.map(() => idle));
    }
    for (const r of racers) {
      assert.equal(r.tools.size, 3);
      assert.equal(r.solved.size, 0, "Equipping three tools at spawn solved an obstacle");
      assert.equal(r.solutions.size, 0);
    }
    const prior = racers.map(() => ({ ...idle, up: false }));
    const solved = racers.map(() => []);
    const rang = new Set();
    const collected = new Set();
    for (let tick = 0; tick < 120 / race.dt && racers.some((r) => !r.finished); tick++) {
      const inputs = racers.map((r, i) => {
        const last = prior[i];
        const move = landscapeMove(race, i, last, tick);
        prior[i] = move;
        return {
          ...idle,
          ...move,
          vertical: Number(move.down) - Number(move.up),
          jump: move.up && !last.up,
          dropPressed: move.down && !last.down,
          use: move.use && !last.use,
          nextDevice: move.nextDevice && !last.nextDevice,
        };
      });
      const { events } = race.race(inputs);
      for (const { device, users } of events) {
        if (device.creator !== undefined) continue;
        assert.equal(device.word, "bell");
        for (const player of users) {
          assert(inputs[player - 1].use, "Bell credit without a personal action");
          rang.add(player - 1);
        }
      }
      for (const [seat, r] of racers.entries()) {
        assert.equal(r.switched, rang.has(seat), "A rival rang my bell on " + seed);
        if (r.collected && !collected.has(seat)) {
          const { x, y } = r.body.translation();
          assert(
            race.parcel && Math.abs(x - race.parcel.x) < 30 && Math.abs(y - race.parcel.y) < 38,
            "Parcel credit without personal contact on " + seed,
          );
          collected.add(seat);
        }
        if (r.solved.size > solved[seat].length) {
          const pending = order[solved[seat].length];
          assert.ok(r.solved.has(pending), "Skipped " + pending);
          solved[seat].push(pending);
        }
      }
    }
    for (const [seat, r] of racers.entries()) {
      const message =
        seed +
        " P" +
        (seat + 1) +
        " " +
        JSON.stringify({
          at: r.body.translation(),
          solved: solved[seat],
          tools: [...r.tools.keys()],
          uses: [...r.assists],
          hint: landscapeHint(race, seat, prior[seat]),
        });
      assert.ok(r.finished, message);
      assert.deepEqual(solved[seat], order, message);
      assert.equal(r.assists.size, 3, message);
      assert.equal(r.solutions.size, 3, message);
      assert.deepEqual(
        r.solutions,
        new Set(race.buildsBySeat[seat].map((item) => item.useKey)),
        message,
      );
      assert.ok(
        race.buildsBySeat[seat].every(
          (item) => item.creator === seat && r.assists.has(item.useKey),
        ),
        message,
      );
      assert.ok(!race.requireSwitch || r.switched, message);
      assert.ok(!race.parcel || r.collected, message);
    }
    race.dispose();
    console.log(seed, order.join("/"), "6 finishes", course.briefing);
  }
  assert.equal(orders.size, 6);
  assert.equal(tasks.size, 4);
  assert.deepEqual(
    objectives,
    new Set(["bell", "bell and parcel", "starting parcel", "jump for parcel"]),
  );

  // P1 carries a personal creation into the first obstacle while everyone
  // moves. The ball is still in hand and has done nothing to cross the lake.
  const carrying = make(22);
  try {
    assert.ok(openRace(carrying, cpuCourse(carrying.terrain).hash));
    carrying.startRace();
    assert.ok(carrying.buildCrossing(0, "tiny ball", true));
    const [ball] = carrying.buildsBySeat[0];
    const [runner] = carrying.racers;
    for (let tick = 0; tick < 251; tick++) {
      carrying.race(
        carrying.racers.map((_, seat) =>
          tick === 9 && !seat
            ? { ...idle, take: true, requestedItem: ball }
            : { ...idle, direction: tick > 9 ? 1 : 0 },
        ),
      );
    }
    assert.ok(runner.swimming && runner.cargo?.item === ball);
    assert.equal(runner.solved.size, 0);
    assert.equal(runner.solutions.size, 0);
  } finally {
    carrying.dispose();
  }

  // Attempt to bypass the terrain with one tool, including a powered
  // launch. A missing creation has to stop progress before the flag.
  for (const seed of [815, 736, 497]) {
    const race = make(seed);
    race.lineUp();
    race.startRace();
    const words = ["equip rocket", "equip bike", "equip boat", "equip ladder", "equip fan"];
    for (const [seat, word] of words.entries()) assert.ok(race.buildCrossing(seat, word, true));
    for (let tick = 0; tick < 45 / race.dt; tick++) {
      race.race(
        race.racers.map((r, i) => ({
          ...idle,
          direction: 1,
          vertical: -1,
          jump: tick % (24 + i) === 0,
        })),
      );
    }
    for (const [i, r] of race.racers.entries()) {
      assert.ok(!r.finished && r.solved.size <= (i === words.length ? 0 : 1));
      const missing = race.terrain.landscape.challenges.find((c) => !r.solved.has(c.kind));
      assert.ok(r.body.translation().x <= missing.right + 1, "Bypassed " + missing.kind);
    }
    race.dispose();
  }
  console.log("Bare and single-tool runners blocked on hill, lake and cliff.");
} finally {
  await server.close();
}
