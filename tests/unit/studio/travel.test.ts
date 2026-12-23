import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createMatter,
  dt,
  initMatter,
  type Surface,
} from "../../../src/games/edition/matter/solver.ts";
import { startTravel, travel } from "../../../src/games/edition/matter/travel.ts";

await initMatter();

const idle = { axis: 0, jump: false };
const run = { axis: 1, jump: false };
const leap = { axis: 0, jump: true };
function deck(x = 0, top = 0, width = 16, id = 1, angle = 0): Surface {
  const pose = { x, y: top - 0.1, angle, vx: 0, vy: 0, spin: 0 };
  return { id, width, height: 0.2, sensor: false, before: pose, after: pose };
}
const floor = [deck()];
function near(actual: number, expected: number, tolerance = 0.0001) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} expected ${expected}`);
}
function stand(x = 0) {
  return travel(startTravel({ x, y: 0.615 }), idle, floor);
}

test("K02 one press jumps once, releasing cuts upward speed and the air turn is slower", () => {
  const first = travel(stand(), run, floor);
  near(first.vx, 30 * dt);
  const up = travel(first, { ...run, jump: true }, floor);
  assert.ok(up.jumped && !up.support);
  near(up.displacement.y, 9 * dt);
  const released = travel(up, { axis: -1, jump: false }, floor);
  near(released.vy, 4.5);
  near(released.vx, up.vx - 20 * dt);
  let held = up;
  for (let tick = 0; tick < 60; tick++) {
    held = travel(held, leap, floor);
    assert.equal(held.jumped, false);
  }
  assert.equal(held.support?.id, 1);
  assert.throws(() => travel(held, { ...run, axis: NaN }, floor));
});

test("K02 six ticks of edge grace and eight of pre-landing input", () => {
  let off = stand();
  for (let i = 1; i <= 6; i++) {
    assert.ok(travel(off, leap, []).jumped);
    off = travel(off, idle, []);
  }
  assert.equal(travel(off, leap, []).jumped, false);
  for (const ticks of [7, 8]) {
    let fall = startTravel({ x: 0, y: 0.615 + (24 * dt * dt * ticks * (ticks + 1)) / 2 - 0.001 });
    for (let i = 0; i < ticks; i++) fall = travel(fall, leap, floor);
    assert.ok(fall.support);
    assert.equal(travel(fall, leap, floor).jumped, ticks === 7);
  }
});

test("K02 walk up 42 degrees, refuse steeper inclines and snap only short descents", () => {
  for (const degrees of [42, 43]) {
    const angle = (degrees * Math.PI) / 180;
    const slope = [deck(0, 0, 16, 1, angle)];
    const start = { x: 0, y: 0.18 + 0.435 / Math.cos(angle) };
    let rider = startTravel(start);
    for (let i = 0; i < 24; i++) rider = travel(rider, run, slope);
    if (degrees === 42) {
      assert.equal(rider.support?.id, 1);
      assert.ok(rider.y > start.y + 1);
      near(Math.hypot(rider.vx, rider.vy), 5.4, 0.001);
    } else {
      assert.ok(!rider.support && rider.y <= start.y + 0.001);
    }
  }
  const previous = stand();
  const down = [deck(0, -0.08, 16, 2)];
  near(travel(previous, run, down).y, 0.535);
  assert.ok(!travel(previous, run, [deck(0, -0.12, 16, 2)]).support);
  assert.ok(!travel(previous, leap, down).support);
});

test("K02 a reachable lip supports an intentional grip, release or jump, never a sensor or tall wall", () => {
  const wall = { ...deck(1, -0.9, 2), height: 2 };
  const grab = { ...run, grip: true };
  const rider = { ...startTravel({ x: -0.36, y: -0.25 }), vx: 5, vy: -1 };
  const held = travel(rider, grab, [wall]);
  assert.equal(held.grip?.id, 1);
  near(travel(held, { ...idle, grip: true }, [wall]).y, held.y);
  assert.ok(travel(held, leap, [wall]).jumped);
  assert.ok(travel(held, idle, [wall]).y < held.y);
  assert.ok(!travel(rider, grab, [{ ...wall, sensor: true }]).grip);
  assert.ok(!travel({ ...rider, y: -1 }, grab, [wall]).grip);
});

test("K02 six riders land on a turning deck, share its motion, then dismount independently", () => {
  let riders = [-2, -1, 0, 0, 1, 2].map((x) => startTravel({ x, y: 0.88 }));
  let deckNow = deck();
  for (let tick = 1; tick <= 40; tick++) {
    const next = deck(tick * 0.02, tick * 0.01, 16, 1, tick * 0.002);
    next.before = deckNow.after;
    deckNow = next;
    riders = riders.map((rider, seat) => {
      const jump = tick >= 31 + seat;
      const result = travel(rider, { axis: 0, jump }, [next]);
      if (tick >= 15 && !jump) {
        assert.equal(result.support?.id, 1);
        assert.ok(rider.support);
        near(result.support.local.x, rider.support.local.x, 0.001);
      }
      if (tick === 31 + seat) {
        assert.ok(result.jumped);
        near(result.vx, result.carry.x / dt);
        near(result.vy, 9 + result.carry.y / dt);
        assert.ok(result.vy > 9 && result.vx > 1);
        near(travel(result, idle, [next]).vy, 4.5 + result.carry.y / dt);
      }
      if (jump) assert.ok(!result.support);
      return result;
    });
  }
});

test("K02 run across real level gaps and raised landings at full speed", () => {
  for (const rise of [0, 1.25]) {
    const ground = [deck(-4, 0, 8), deck(7, rise, 8, 2)];
    let rider = startTravel({ x: -1.4, y: 0.615 });
    for (let tick = 0; tick < 30 && rider.x < -0.1; tick++) rider = travel(rider, run, ground);
    near(rider.vx, 5.4);
    const from = rider.x;
    assert.ok(from < 0);
    for (let tick = 0; tick < 55 && rider.support?.id !== 2; tick++) {
      rider = travel(rider, { ...run, jump: true }, ground);
    }
    assert.equal(rider.support?.id, 2);
    assert.ok(rider.x >= 3);
    near(rider.y, 0.615 + rise, 0.002);
  }
});

test("K02 actual shared field keeps six feet planted through rotation in either command order", async () => {
  const starts = [-2, -1, 0, 0, 1, 2].map((x) => ({ x, y: 1 }));
  const requests = starts.map((_, seat) => ({ seat, dx: 0, dy: 0 }));
  async function ride(reverse: boolean) {
    const field = await createMatter({
      gravity: 0,
      starts,
      boxes: [
        {
          id: 1,
          x: 0,
          y: -0.1,
          width: 10,
          height: 0.2,
          vx: 1.2,
          spin: 0.18,
          dynamic: true,
        },
      ],
    });
    try {
      const riders = field.frame().seats.map(startTravel);
      const anchors: number[] = [];
      for (let tick = 1; tick <= 110; tick++) {
        const frame = field.step(
          reverse ? requests.toReversed() : requests,
          ({ seat }, start, surfaces) => {
            const rider = travel(
              { ...riders[seat], ...start },
              tick >= 105 + seat ? leap : idle,
              surfaces,
            );
            riders[seat] = rider;
            return rider;
          },
        );
        for (const { seat, x, y } of frame.seats) {
          const rider = riders[seat];
          assert.equal(rider.x, x);
          assert.equal(rider.y, y);
          if (tick >= 20 && tick < 105 + seat) {
            assert.ok(rider.support);
            anchors[seat] ??= rider.support.local.x;
            near(rider.support.local.x, anchors[seat], 0.015);
          }
          assert.equal(rider.jumped, tick === 105 + seat);
        }
      }
      return riders;
    } finally {
      field.dispose();
    }
  }
  assert.deepEqual(await ride(false), await ride(true));
});

test("K02 straight 132 m reference trace leaves at least 0.1 m overhead clearance", () => {
  const corridor = [deck(66, 0, 140), deck(66, 1.52, 140, 2)];
  let rider = startTravel({ x: 0, y: 0.615 });
  let tick = 0;
  while (rider.x < 132 && tick++ < 1800) {
    const step = travel(rider, run, corridor);
    near(step.displacement.x, step.x - rider.x);
    assert.ok(step.support && step.y + 0.6 + 0.1 <= 1.32);
    rider = step;
  }
  assert.ok(tick * dt >= 22 && tick * dt <= 30 && rider.x >= 132);
  assert.equal(tick, 1472);
  near(rider.x, 132.038333);
  near(rider.vx, 5.4);
});
