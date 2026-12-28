import assert from "node:assert/strict";
import test from "node:test";
import { district, type RideView } from "../../../src/games/edition/atlas/district.ts";
import { chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { openOrders } from "../../../src/games/edition/atlas/orders.ts";
import { type Frame, prepareRide } from "../../../src/games/edition/atlas/ride.ts";
import { scope } from "./millOrders.ts";

test("G39 guest Go follows its edit, tick zero counts and unequal controls cannot settle identical scores", async () => {
  const b = openingBoard(18, 1, 21);
  const timers: (() => void)[] = [];
  const prior = Object.getOwnPropertyDescriptor(globalThis, "window");
  const peers: ReturnType<typeof district>[] = [];
  const actions: (() => void)[] = [],
    moves: Parameters<RideView["make"]>[1][] = [];
  const out: [number, unknown[]][] = [];
  const buttons: number[] = chairs.map(() => 1);
  const runs: number[] = [],
    active: boolean[] = [],
    frames: Frame[] = [],
    failures: number[] = [];
  let now = 7000;
  const send = () => {
    while (out.length) {
      const item = out.shift();
      assert(item);
      const [i, msg] = item;
      for (const to of i ? [0] : chairs.slice(1)) {
        const data = structuredClone(msg);
        // P6 sees P4 move for one tick. All six will miss the flag.
        if (to === 5 && data[2] === "rows" && data[3] === 0) (data[4] as number[][])[0][3] = 0;
        peers[to].receive(i, data);
      }
    }
  };
  async function drain(done: () => boolean) {
    const end = Date.now() + 10000;
    do {
      send();
      if (done()) return;
      await new Promise<void>((resolve) => setImmediate(resolve));
    } while (Date.now() < end);
    assert.fail("No response from district");
  }
  try {
    for (const seat of chairs) {
      const o = await openOrders(b, scope);
      for (const i of chairs) {
        const q = o.desk.choices(i).find((r) => r.endpoint === (i === 1 ? "EMl" : b.positions[i]));
        assert(q);
        const plan = o.prepare(i, q.path);
        assert(plan);
        assert.equal(o.lock(i, { id: 1, tick: 0, plan }, scope.start).reason, "sealed");
      }
      const a = o.reveal(scope.start);
      assert(a);
      const ride = await prepareRide(o, b, a);
      if (!seat)
        Object.defineProperty(globalThis, "window", {
          configurable: true,
          value: {
            setInterval: (t: () => void) => {
              timers.push(t);
              return -1;
            },
          },
        });
      peers.push(
        district(ride, {
          seat,
          time: () => now,
          send: (p) => {
            out.push([seat, p]);
            return true;
          },
          fail: () => failures.push(seat),
          next: () => assert.fail("advanced"),
          view: {
            invite: (_, fn) => {
              actions[seat] = fn;
            },
            make: (_, fn) => {
              moves[seat] = fn;
            },
            votes: () => {},
            update: () => {},
            clock: (_, ok) => {
              active[seat] = ok;
            },
            count: (_, t) => {
              runs[seat] = t;
            },
            paint: (f) => {
              frames[seat] = f;
            },
            input: () => buttons[seat],
            result: () => assert.fail("scored"),
            close: () => {},
          },
        }),
      );
    }
    for (const i of [4, 0, 5, 1, 3, 2]) actions[i]();
    await drain(() => chairs.every((i) => !!moves[i]));
    assert.deepEqual(
      active,
      chairs.map(() => false),
    );
    now += 450;
    timers[1]();
    assert(active[1]);
    moves[1](20);
    now += 85;
    moves[1]("go");
    await drain(() => chairs.every((i) => !!runs[i]));
    assert.equal(new Set(runs).size, 1);
    const at = runs[0];
    assert.throws(() => peers[3].receive(0, ["cross", 1, "rows", 0, [[1, 1, 1, 1, 1, 1]]]));
    buttons[1] = 4;
    now = at + 1;
    timers[1]();
    send();
    now = at + 7;
    timers[0]();
    send();
    buttons[1] = 1;
    now = at + 19;
    timers[1]();
    send();
    now = at + 219;
    timers[0]();
    send();
    assert(frames.every((f) => f.tick === 1 && f.riders[1].jumped));
    assert.notEqual(frames[5].riders[3].x, frames[0].riders[3].x);
    for (let k = 1; k <= 200; k++) {
      now = at + 219 + k * 200;
      timers[0]();
      send();
    }
    await drain(() => failures.length > 0);
    assert.deepEqual(failures, [0]);
    assert(frames.every((f) => f.closed && f.ticks.every((t) => t === null)));
  } finally {
    for (const p of peers) p.close();
    if (prior) Object.defineProperty(globalThis, "window", prior);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
