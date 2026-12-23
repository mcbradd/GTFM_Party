import assert from "node:assert/strict";
import { test } from "node:test";
import { initMatter, sweep } from "../../../src/games/edition/matter/solver.ts";
import { quickWindow } from "../../../src/games/edition/online/admission.ts";
import { resolveClaims } from "../../../src/games/edition/online/claims.ts";
import {
  type Gate,
  type Proof,
  type Pulse,
  planEscape,
  readyThrough,
  type Step,
  type Sweep,
} from "../../../src/games/edition/online/safety.ts";

const seats = [0, 1, 2, 3, 4, 5];
const pulse = (ordinal: number, warning = 0): Pulse => ({
  ordinal,
  warning,
  force: 70,
  through: 73,
  exposed: seats.map((seat) => ({ seat, lead: 10 })),
});
function route(exclusive?: string, move: Step["move"] = "jump"): Step[] {
  return Array.from({ length: 14 }, (_, i) => ({
    tick: 60 + i,
    move: i === 0 ? "exit" : i === 1 ? move : i === 4 ? "release" : "neutral",
    clearance: 0.01,
    exclusive: i === 5 ? exclusive : undefined,
  }));
}
const shared: Sweep = () => [route()];

test("G10 six ordinary inputs remain independent outside an incident", () => {
  const idle = planEscape([], [], () => assert.fail("no probe needed"));
  assert.equal(idle.refusal, undefined);
  assert.deepEqual(idle.responses, []);
  assert.deepEqual(
    readyThrough(idle, 2399, () => assert.fail("no warning")),
    { kind: "ready" },
  );
});

test("G10 one timely jump can clear both hammers for all six with continuous follow-through", () => {
  const pair = [pulse(2), pulse(1)];
  const result = planEscape([], pair, (seat, pulses, from, through) => {
    assert.deepEqual(
      pulses.map((p) => p.ordinal),
      [1, 2],
    );
    assert.equal(from, 60);
    assert.equal(through, 73);
    return [route(seat === 4 ? "grip" : undefined)];
  });
  assert.equal(result.refusal, undefined);
  assert.deepEqual(result.active, pair.toReversed());
  assert.deepEqual(
    result.responses.map((r) => r.seat),
    seats,
  );
  assert.deepEqual(result.responses[4].steps, route("grip"));
  assert.deepEqual(
    result.gates.map((g) => g.tick),
    [60, 61, 64].flatMap((t) => seats.map(() => t)),
  );
  assert.deepEqual(planEscape([], pair.toReversed(), shared), planEscape([], pair, shared));
});

test("G10 the sixth racer cannot use the same sole grip. Search another first-seat landing", () => {
  const attempts: Sweep = (seat) => [route(seat === 0 || seat === 5 ? "grip" : undefined)];
  const blocked = planEscape([], [pulse(1)], attempts);
  assert.equal(blocked.refusal, "incompatible landings");
  assert.deepEqual(blocked.active, []);
  const alternative = planEscape([], [pulse(1)], (seat, ...rest) =>
    seat === 0 ? [route("grip"), route("deck")] : attempts(seat, ...rest),
  );
  assert.equal(alternative.refusal, undefined);
  assert.equal(alternative.responses[0].steps[5].exclusive, "deck");
  const later = route("grip");
  later[6] = { ...later[6], exclusive: "grip" };
  later[5] = { ...later[5], exclusive: undefined };
  assert.equal(
    planEscape([], [pulse(1)], (seat) => [
      seat === 5 ? later : route(seat === 0 ? "grip" : undefined),
    ]).refusal,
    undefined,
  );
});

test("G10 pressure rechecks earlier winners, rejects the entire conflicting purchase and preserves lawful harm", () => {
  const conflict: Sweep = (seat, pulses) =>
    seat === 5 && pulses.some((p) => p.ordinal === 1) && pulses.some((p) => p.ordinal === 3)
      ? []
      : [route()];
  const block = planEscape([pulse(1)], [pulse(3), pulse(2)], conflict);
  assert.equal(block.refusal, "no escape for P6");
  assert.deepEqual(block.active, [pulse(1)]);
  assert.deepEqual(block.suppressed, []);
  const claims = [0, 1, 2].map((seat) => ({ seat, seq: 1, reach: seat, resources: [] }));
  const result = resolveClaims(
    0,
    0,
    claims.toReversed(),
    (claim, prior) =>
      planEscape(
        prior.map((c) => pulse(c.seat + 1)),
        [pulse(claim.seat + 1)],
        conflict,
      ).refusal,
  );
  assert.deepEqual(result?.accepted, claims.slice(0, 2));
  assert.equal(result?.refused[0].reason, block.refusal);
  const settled = planEscape([pulse(3), pulse(1), pulse(2)], [], conflict);
  assert.deepEqual(settled.active, [pulse(1), pulse(2)]);
  assert.deepEqual(settled.suppressed, [{ ordinal: 3, reason: block.refusal }]);
  const changed = planEscape(settled.active, [], (_, pulses) =>
    pulses.some((p) => p.ordinal === 1) ? [] : [route()],
  );
  assert.deepEqual(changed.active, [pulse(2)]);
});

test("G10 no stale clearance, missing follow-through, expired warning or last-tick overrun", () => {
  for (const broken of [
    route().slice(0, 13),
    route().slice(1),
    route().with(10, { ...route()[10], tick: 71 }),
    ...[-0.1, NaN, Infinity].map((clearance) => route().with(12, { ...route()[12], clearance })),
  ])
    assert.equal(planEscape([], [pulse(1)], () => [broken]).refusal, "no escape for P1");
  for (const invalid of [
    pulse(1, 1),
    { ...pulse(1), force: 69 },
    { ...pulse(1), through: 2400 },
    { ...pulse(1), through: 69 },
    { ...pulse(1), exposed: [{ seat: 6, lead: 2 }] },
    { ...pulse(1), exposed: [{ seat: 0, lead: NaN }] },
  ])
    assert.ok(planEscape([], [invalid], shared).refusal);
  assert.ok(planEscape([pulse(1)], [pulse(1)], shared).refusal);
  assert.ok(planEscape([], [pulse(1)], () => undefined).refusal);
});

const clock = quickWindow("run", 0);
function proof(gate: Gate) {
  const expected = {
    incident: 3,
    coverage: "motor/7",
    controller: 1,
    inputRevision: 4,
    warningRevision: 6,
  };
  const cutoffMs = clock?.cutoff(gate.tick);
  assert(typeof cutoffMs === "number");
  return {
    expected,
    cutoffMs,
    receipt: {
      ...expected,
      seat: gate.seat,
      tick: gate.tick,
      display: 16,
      allowance: 14,
      sampleMs: 500,
      forceMs: 550,
      impactMs: 540,
      closedThrough: gate.tick,
      highWater: 0,
      receivedThrough: 0,
      receivedMs: cutoffMs - 0.001,
    },
  };
}
const ready = planEscape([], [pulse(1)], shared);

test("G10 every host and guest needs display, three 500ms bounds and strictly timely custody, even on silence", () => {
  assert.deepEqual(readyThrough(ready, 70, proof), { kind: "ready" });
  const { receipt } = proof(ready.gates[0]);
  for (const patch of [
    { display: 16.001 },
    { allowance: 14.001 },
    { sampleMs: 499.999 },
    { forceMs: 499.999 },
    { impactMs: 499.999 },
    { highWater: 1 },
    { receivedThrough: -1 },
    { closedThrough: 59 },
    { lostAt: 60 },
    { receivedMs: proof(ready.gates[0]).cutoffMs },
    { seat: 6 },
    { tick: 59 },
    { incident: 4 },
    { coverage: "motor/8" },
    { controller: 2 },
    { inputRevision: 3 },
    { warningRevision: 5 },
    { allowance: -1 },
    { sampleMs: NaN },
    { display: Infinity },
    { closedThrough: Infinity },
  ]) {
    const answer = readyThrough(ready, 60, (g) => ({
      ...proof(g),
      receipt: { ...receipt, seat: g.seat, ...patch },
    }));
    assert.deepEqual(answer, { kind: "hold", tick: 60, seats }, JSON.stringify(patch));
  }
});

test("G10 later loss cannot erase a closed miss but every follow-through gates before force", () => {
  const closure = (gate: Gate): Proof => {
    const p = proof(gate);
    if (gate.seat === 5 || gate.seat === 0) return { ...p, receipt: { ...p.receipt, lostAt: 61 } };
    return p;
  };
  assert.deepEqual(
    readyThrough(ready, 59, () => assert.fail()),
    { kind: "ready" },
  );
  assert.deepEqual(readyThrough(ready, 60, closure), { kind: "ready" });
  assert.deepEqual(readyThrough(ready, 70, closure), { kind: "hold", tick: 61, seats: [0, 5] });
  assert.deepEqual(
    readyThrough(ready, 70, (g) =>
      g.tick === 64 && g.seat === 4 ? { ...proof(g), receipt: undefined } : "cpu",
    ),
    { kind: "hold", tick: 64, seats: [4] },
  );
  assert.deepEqual(
    readyThrough(ready, 70, (g) => ({
      ...proof(g),
      receipt: { ...proof(g).receipt, contradiction: true },
    })),
    { kind: "halt" },
  );
});

test("G10 K01 capsule sweep through two moving sensors, then a higher follow-up on only P6", async () => {
  await initMatter();
  const pair = [pulse(1), pulse(2)];
  // Each sensor crosses an entire capsule in one sample. Endpoints alone
  // cannot distinguish a missed jump from a clear one.
  const pose = (x: number, y: number) => ({ x, y, angle: 0, vx: 0, vy: 0, spin: 0 });
  function probe(height: number) {
    const surfaces = pair.map(({ ordinal }) => ({
      id: ordinal,
      width: 0.1,
      height: 0.1,
      sensor: true,
      before: pose(ordinal === 1 ? -2 : 2, 0),
      after: pose(ordinal === 1 ? 2 : -2, 0),
    }));
    return sweep({ x: 0, y: height }, { x: 0, y: 0 }, surfaces).hits;
  }
  assert.equal(probe(0).length, 2);
  assert.equal(probe(0.64).length, 2);
  assert.equal(probe(0.67).length, 0);
  const test =
    (p6: number): Sweep =>
    (seat) => {
      const height = seat === 5 ? p6 : 0.67;
      const steps = route();
      const failed = probe(height).length !== 0;
      steps[10] = { ...steps[10], clearance: failed ? -1 : height - 0.65 };
      return [steps];
    };
  assert.equal(planEscape([], pair, test(0.67)).responses.length, 6);
  assert.equal(planEscape([], pair, test(0.64)).refusal, "no escape for P6");
});

test("G10 pulse order is by warning then ordinal. Revalidate holds for newly warned seats", () => {
  const early = { ...pulse(8), exposed: [{ seat: 4, lead: 10 }] };
  const late = { ...pulse(2, 1), exposed: [{ seat: 4, lead: 9 }] };
  const combination = planEscape([], [late, early], () => {
    const steps = route();
    steps[2] = { ...steps[2], required: true };
    return [steps];
  });
  assert.deepEqual(combination.active, [early, late]);
  assert.deepEqual(
    combination.gates.map((g) => [g.tick, g.warning]),
    [
      [60, 0],
      [61, 1],
      [62, 1],
      [64, 1],
    ],
  );
  assert.deepEqual(
    readyThrough(combination, 64, (g) => {
      const p = proof(g);
      return { ...p, receipt: { ...p.receipt, display: 0 } };
    }),
    { kind: "hold", tick: 61, seats: [4] },
  );
});

test("G10 bounded search matches exhaustive six-seat reservations, unavailable proof never spends", () => {
  let seed = 36769;
  const choice = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed >>> 16) % 9;
  };
  for (let run = 0; run < 128; run++) {
    const options = seats.map(() => [choice(), choice()]);
    const possible = Array.from({ length: 64 }, (_, i) => i).some((mask) => {
      const grips = options
        .map(([first, second], i) => (mask & (1 << i) ? second : first))
        .filter(Boolean);
      return grips.length === new Set(grips).size;
    });
    const decision = planEscape([], [pulse(1)], (s) =>
      options[s].map((g) => route(g ? String(g) : undefined)),
    );
    assert.equal(!decision.refusal, possible);
  }
  assert.equal(planEscape([], [pulse(1)], () => Array(33).fill(route())).refusal, "probe budget");
  const depleted = planEscape([], [pulse(1)], (seat) =>
    Array(5).fill(route(seat === 0 || seat === 5 ? "one" : undefined)),
  );
  assert.equal(depleted.refusal, "probe budget");
  assert.deepEqual(depleted.responses, []);
});
