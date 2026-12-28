import assert from "node:assert/strict";
import test from "node:test";
import { openingBoard, routeDesk, routesAt } from "../../../src/games/edition/atlas/estuary.ts";
import {
  journeyFrame,
  laneCurve,
  stopPoint,
  travelPoint,
} from "../../../src/games/edition/atlas/journey.ts";
import { estuarySites } from "../../../src/games/edition/atlas/survey.ts";

test("G36 no head start at any boundary in either pace, even after skipped frames", () => {
  for (const [pace, ends] of [
    ["Standard", [350, 3550, 4550, 5000, 6200]],
    ["Express", [150, 1450, 1850, 2000, 3200]],
  ] as const) {
    const zero = 97561;
    const labels = ["reveal", "travel", "settle", "unfold", "arrival", "ready"];
    assert.equal(journeyFrame(pace, zero, zero - 1).phase, "waiting");
    for (const [i, end] of ends.entries()) {
      assert.equal(journeyFrame(pace, zero, zero + end - 0.001).phase, labels[i]);
      assert.equal(journeyFrame(pace, zero, zero + end).phase, labels[i + 1]);
    }
    assert.equal(journeyFrame(pace, zero, zero).progress, 0);
    assert.equal(journeyFrame(pace, zero, zero + (ends[0] + ends[1]) / 2).progress, 0.5);
    assert.equal(journeyFrame(pace, zero, zero + ends[1]).progress, 1);
    for (const dt of [0, 450, 5000, 6500, 320, 300000]) {
      const f = journeyFrame(pace, zero, zero + dt);
      assert.equal(f.readyAt, zero + ends[4]);
      assert.equal(f.phase === "ready", dt >= ends[4]);
    }
  }
  assert.throws(() => journeyFrame("short" as never, 1, 2));
  assert.throws(() => journeyFrame("Express", NaN, 5));
  assert.throws(() => journeyFrame("Standard", 10, Infinity));
});
test("G36 every real lane has distinct endpoints, shares its drawn curve both ways and fits the survey", () => {
  const sites = Object.keys(estuarySites);
  assert.equal(new Set(sites.map((id) => JSON.stringify(stopPoint(id)))).size, 64);
  const lanes = new Set();
  for (const contest of [1, 4, 7, 10])
    for (const mask of [0, 255])
      for (const leg of routesAt(contest, 12, mask)) {
        const { from, to, id } = leg;
        lanes.add(id);
        const [a, c, b] = laneCurve(leg);
        assert.deepEqual(a, stopPoint(from));
        assert.deepEqual(b, stopPoint(to));
        for (const p of [a, b, c])
          assert(p.x >= 0 && p.x <= 720 && p.y >= 0 && p.y <= 420, JSON.stringify(p));
        const half = { x: (a.x + b.x + 2 * c.x) / 4, y: (a.y + b.y + 2 * c.y) / 4 };
        const directions = leg.oneWay ? ([1] as const) : ([0, 1] as const);
        for (const direction of directions) {
          const route = {
            path: direction ? [from, to] : [to, from],
            legs: [{ ...leg, direction }],
            steps: leg.steps,
          };
          assert.deepEqual(travelPoint(route, 0), direction ? a : b);
          assert.deepEqual(travelPoint(route, 1), direction ? b : a);
          assert.deepEqual(travelPoint(route, 0.5), half);
        }
      }
  assert.equal(lanes.size, 143);
  assert.throws(() => stopPoint("E?z"));
});
test("G36 real departures touch each stop in cost order and Hold never leaves its own quay", () => {
  for (const contest of [1, 4, 7, 10]) {
    const desk = routeDesk({ ...openingBoard(), contest });
    for (let i = 0; i < 6; i++) {
      for (const q of desk.choices(i)) {
        const initial = stopPoint(q.path[0]);
        assert.deepEqual(travelPoint(q, 0), initial);
        if (!q.steps) assert.deepEqual(travelPoint(q, 0.7), initial);
        let step = 0;
        for (const [j, leg] of q.legs.entries()) {
          step += leg.steps;
          assert.deepEqual(travelPoint(q, step / q.steps), stopPoint(q.path[j + 1]));
        }
        assert.deepEqual(travelPoint(q, 1), stopPoint(q.endpoint));
      }
    }
  }
});
