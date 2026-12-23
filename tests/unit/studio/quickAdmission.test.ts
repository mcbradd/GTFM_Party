import assert from "node:assert/strict";
import { test } from "node:test";
import {
  onlineTransitTicks,
  phaseTicks,
  quickWindow,
} from "../../../src/games/edition/online/admission.ts";
import { eventReceiver, eventSender } from "../../../src/games/edition/online/events.ts";

const start = 31284.61;
const at = (tick: number) => start + (tick * 1000) / 60;
const epsilon = 0.0001;

test("G08 Orders, Make and Run ticks close identically on all six seats", () => {
  assert.deepEqual(phaseTicks, { orders: 900, make: 2160, run: 2400 });
  assert.equal(onlineTransitTicks, 12);
  for (const [phase, count] of [
    ["orders", 900],
    ["make", 2160],
    ["run", 2400],
  ] as const) {
    const clock = quickWindow(phase, start);
    assert(clock);
    assert.equal(clock.sample(start - epsilon), undefined);
    for (let tick = 0; tick < count; tick++) {
      const end = at(tick + 1);
      assert.equal(clock.sample(at(tick)), tick);
      assert.equal(clock.sample(end - epsilon), tick);
      assert.equal(clock.cutoff(tick), at(tick + 13));
    }
    assert.equal(clock.sample(at(count)), undefined);
    assert.equal(clock.sample(at(count + 11)), undefined);
    const last = count - 1;
    for (let seat = 0; seat < 6; seat++) {
      assert.equal(clock.admit(seat, last, at(last) - epsilon), "early");
      assert.equal(clock.admit(seat, last, at(last)), "admit");
      assert.equal(clock.admit(seat, last, at(count + 12) - epsilon), "admit");
      assert.equal(clock.admit(seat, last, at(count + 12)), "late");
      assert.equal(clock.admit(seat, last, at(count + 12) + epsilon), "late");
      assert.equal(clock.admit(seat, count, at(count)), "invalid");
    }
  }
});

test("G08 a delayed marker never slides a purchase or reopens a sealed prefix", () => {
  const clock = quickWindow("make", start);
  assert(clock);
  assert(!clock.seal(4, at(17) - epsilon));
  assert.equal(clock.admit(5, 4, at(17) - epsilon), "admit");
  assert.equal(clock.admit(5, 4, at(17)), "late");
  assert.equal(clock.admit(5, 5, at(17)), "admit");
  assert(clock.seal(4, at(22)));
  assert(!clock.seal(4, at(23)));
  assert(!clock.seal(3, at(24)));
  assert(!clock.seal(5, at(18)));
  for (let tick = 0; tick <= 4; tick++) assert.equal(clock.admit(0, tick, at(tick)), "closed");
  assert.equal(clock.admit(0, 5, at(18) - epsilon), "closed");
  assert.equal(clock.admit(0, 5, at(22)), "late");
  assert.equal(clock.admit(0, 10, at(22)), "admit");
});

test("G08 invalid clocks, seats, ticks and markers fail closed without sealing legal input", () => {
  for (const value of [NaN, Infinity, -1, Number.MAX_SAFE_INTEGER])
    assert(!quickWindow("run", value));
  const clock = quickWindow("run", 0);
  assert(clock);
  for (const tick of [-1, 0.5, 2400, Infinity, NaN]) {
    assert.equal(clock.cutoff(tick), undefined);
    assert.equal(clock.admit(0, tick, 0), "invalid");
    assert(!clock.seal(tick, 50000));
  }
  for (const seat of [-1, 6, 1.5, Infinity, NaN]) assert.equal(clock.admit(seat, 0, 0), "invalid");
  for (const now of [-1, Infinity, NaN]) {
    assert.equal(clock.sample(now), undefined);
    assert.equal(clock.admit(0, 0, now), "invalid");
    assert(!clock.seal(0, now));
  }
  assert.equal(clock.admit(0, 0, 0), "admit");
});

test("G08 G02 duplicates reuse a timely C01 claim decision after the marker", () => {
  const binding = {
    game: "ABCDEF",
    mode: "quick" as const,
    epoch: 2,
    membership: 7,
    seat: 2,
    shareItems: false,
  };
  const frame = {
    round: 1,
    phase: "race" as const,
    tick: 2399,
    seed: 36,
    bounds: { left: 0, right: 500, ceiling: 0, riverbed: 200 },
  };
  const clock = quickWindow("run", start);
  assert(clock);
  const sender = eventSender(binding, 10);
  const receiver = eventReceiver<string>(binding, 10);
  const request = sender(frame, ["claim", 1, "drum"]);
  assert(request);
  const decision = receiver(frame, request, (seat) =>
    clock.admit(seat, request[11] as number, at(2412) - epsilon),
  );
  assert.deepEqual(decision, { seq: 11, duplicate: false, decision: "admit" });
  assert(clock.seal(2399, at(2412)));
  assert.deepEqual(
    receiver(frame, request, () => assert.fail("duplicate applied twice")),
    { ...decision, duplicate: true },
  );
  const late = sender(frame, ["claim", 1, "gear"]);
  assert(late);
  assert.equal(
    receiver(frame, late, (seat) => clock.admit(seat, 2399, at(2412)))?.decision,
    "closed",
  );
});
