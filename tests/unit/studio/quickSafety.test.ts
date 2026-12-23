import assert from "node:assert/strict";
import { test } from "node:test";
import { quickWindow } from "../../../src/games/edition/online/admission.ts";
import { resolveClaims } from "../../../src/games/edition/online/claims.ts";
import {
  type Gate,
  type Pulse,
  type Sweep,
  type Step,
  type Proof,
  planEscape,
  readyThrough,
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

const clock = quickWindow("run", 0)!;
function proof(gate: Gate): Proof {
  const expected = {
    incident: 3,
    coverage: "motor/7",
    controller: 1,
    inputRevision: 4,
    warningRevision: 6,
  };
  const cutoffMs = clock.cutoff(gate.tick)!;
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
    { receivedMs: clock.cutoff(60) },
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
      receipt: { ...receipt!, seat: g.seat, ...patch },
    }));
    assert.deepEqual(answer, { kind: "hold", tick: 60, seats }, JSON.stringify(patch));
  }
});

test("G10 later loss cannot erase a closed miss but every follow-through gates before force", () => {
  const closure = (gate: Gate): Proof => {
    const p = proof(gate);
    if (gate.seat === 5 || gate.seat === 0) p.receipt = { ...p.receipt!, lostAt: 61 };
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
      receipt: { ...proof(g).receipt!, contradiction: true },
    })),
    { kind: "halt" },
  );
});
