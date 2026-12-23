import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { Worker } from "node:worker_threads";
import {
  createMatter,
  initMatter,
  type Motion,
  restoreMatter,
  type Surface,
  sweep,
} from "../../../src/games/edition/matter/solver.ts";

const ids = [0, 1, 2, 3, 4, 5];
const starts = ids.map(() => ({ x: 0, y: 1 }));
const boxes = [
  { id: 3, x: 0.57, y: 1, width: 0.01, height: 3 },
  { id: 4, x: 0.64, y: 1, width: 0.006, height: 3, sensor: true },
  { id: 2, x: 0.4, y: 1, width: 0.006, height: 3, sensor: true },
  { id: 1, x: -3, y: 2, width: 0.5, height: 0.5, dynamic: true, mass: 2 },
];
const requests: Motion[] = ids.map((seat) => ({
  seat,
  dx: 0.4,
  dy: 0,
  pushes: [{ id: 1, x: seat + 1, y: 0 }],
}));

test("K01 six independent hulls hit a thin plate before the wall and never reach a later sensor", async () => {
  const field = await createMatter({ boxes, starts });
  try {
    const frame = field.step(requests.toReversed());
    assert.equal(frame.tick, 1);
    assert.deepEqual(
      frame.seats.map((p) => p.seat),
      ids,
    );
    for (const p of frame.seats) {
      assert(p.x > 0.22 && p.x < 0.24);
      assert.deepEqual(
        p.hits.map((h) => h.id),
        [2, 3],
      );
      assert(p.hits[0].time < p.hits[1].time && p.hits[1].time < 1);
      assert(p.hits[1].nx < -0.99);
    }
    const body = frame.surfaces[0];
    assert.equal(body.id, 1);
    assert(Math.abs(body.after.vx - 21 / 2 / 60) < 1e-5);
    assert(Math.abs(body.after.vy + 24 / 60) < 1e-5);
  } finally {
    field.dispose();
  }
});

test("K01 true continuous shape casts catch a skipped 2 mm gate and ignore tangent contact", async () => {
  await initMatter();
  const pose = { x: 2, y: 0, angle: 0, vx: 0, vy: 0, spin: 0 };
  const plate: Surface = {
    id: 1,
    width: 0.002,
    height: 3,
    sensor: false,
    before: pose,
    after: pose,
  };
  const impact = sweep({ x: 0, y: 0 }, { x: 4, y: 0 }, [plate]);
  assert(impact.x < 1.68 && impact.x > 1.66);
  const walk = sweep(impact, { x: 0, y: 1 }, [plate]);
  assert(Math.abs(walk.y - 1) < 0.001);
  const moving = { ...plate, after: { ...pose, x: -2 } };
  const hit = sweep({ x: 0, y: 0 }, { x: 0, y: 0 }, [moving]);
  assert(hit.hits[0].time > 0 && hit.hits[0].time < 0.5);
  assert(hit.x < -2.32);
});

test("K01 nonfinite or duplicate commands cannot advance even one seat", async () => {
  await assert.rejects(createMatter({ boxes, starts: [...starts.slice(1), { x: NaN, y: 2 }] }));
  const field = await createMatter({ boxes, starts });
  try {
    const before = field.frame();
    for (const invalid of [
      requests[0],
      { ...requests[5], dx: Infinity },
      { ...requests[5], pushes: [{ id: 1, x: 0, y: NaN }] },
    ]) {
      assert.throws(() => field.step(requests.with(5, invalid)));
      assert.deepEqual(field.frame(), before);
    }
    assert.throws(() => field.step(requests.slice(1)));
    const snapshot = field.snapshot();
    const stale = structuredClone(snapshot);
    Reflect.set(stale, "version", 99);
    await assert.rejects(restoreMatter(stale));
    await assert.rejects(
      restoreMatter({ ...snapshot, seats: starts.with(2, { x: Infinity, y: 0 }) }),
    );
  } finally {
    field.dispose();
  }
});

test("K01 canonical construction and quantized input survive a fresh worker restore", async () => {
  const left = await createMatter({ boxes, starts });
  const right = await createMatter({ boxes: boxes.toReversed(), starts });
  const entry = new URL("./matterWorker.ts", import.meta.url);
  let worker = new Worker(entry);
  async function ask(packet: unknown) {
    const reply = once(worker, "message");
    worker.postMessage(packet);
    const [response] = await reply;
    assert.equal(response.error, undefined);
    return response;
  }
  try {
    const init = await ask({ kind: "open", field: { boxes, starts } });
    assert.deepEqual(init.frame, left.frame());
    const reversed = requests.toReversed().map((r) => ({ ...r, dx: r.dx - 0.00001 }));
    const first = left.step(requests);
    assert.deepEqual(right.step(reversed), first);
    assert.deepEqual((await ask({ kind: "step", tick: 0, requests: reversed })).frame, first);
    const { snapshot } = await ask({ kind: "snapshot" });
    assert.deepEqual(snapshot.bytes, left.snapshot().bytes);
    const resumed = await restoreMatter(snapshot);
    try {
      for (let n = 0; n < 12; n++) left.step(requests);
      assert.deepEqual(await ask({ kind: "dispose" }), { closed: true });
      await worker.terminate();
      worker = new Worker(entry);
      await ask({ kind: "restore", snapshot });
      const stale = once(worker, "message");
      worker.postMessage({ kind: "step", tick: 0, requests });
      assert((await stale)[0].error);
      for (let tick = 1; tick <= 12; tick++) {
        const frame = resumed.step(reversed);
        assert.deepEqual(frame, right.step(requests));
        assert.deepEqual((await ask({ kind: "step", tick, requests })).frame, frame);
      }
      assert.deepEqual(left.frame(), resumed.frame());
    } finally {
      resumed.dispose();
    }
  } finally {
    await worker.terminate();
    left.dispose();
    right.dispose();
  }
});
test("K01 a 24 m/s mobile prop cannot pass through a 2 mm solid between two 60 Hz frames", async () => {
  const field = await createMatter({
    starts: ids.map(() => ({ x: -4, y: 0 })),
    gravity: 0,
    boxes: [
      { id: 1, x: 0, y: 0, width: 0.002, height: 3 },
      { id: 2, x: -0.2, y: 0, width: 0.02, height: 0.02, dynamic: true, vx: 24 },
    ],
  });
  try {
    const frame = field.step(
      ids.map((seat) => ({ seat, dx: 0, dy: 0 })),
      (r, pos, surfaces) => {
        assert(surfaces[1].after.x > surfaces[1].before.x);
        return sweep(pos, { x: r.dx, y: r.dy }, surfaces);
      },
    );
    const prop = frame.surfaces[1];
    assert(prop.after.x <= -prop.width / 2);
    assert(Math.abs(prop.after.vx) < 0.01);
  } finally {
    field.dispose();
  }
});

test("K01 wide solids give vertical support without drift and a 42° tangent remains clear", async () => {
  await initMatter();
  const before = { x: 66, y: -0.1, angle: 0, vx: 0, vy: 0, spin: 0 };
  const deck = { id: 1, width: 140, height: 0.2, sensor: false, before, after: before };
  const start = { x: 1 / 120, y: 0.615 };
  const probe = sweep(start, { x: 0, y: -0.1 }, [deck]);
  assert(
    Math.abs(probe.x - start.x) < 1e-8 && Math.abs(probe.y - start.y) < 1e-8,
    "deck probe drifted",
  );
  assert.equal(probe.hits[0].ny, 1);
  const angle = (42 * Math.PI) / 180;
  const pose = { ...before, x: 0, angle };
  const slope = { ...deck, width: 16, before: pose, after: pose };
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const tangent = { x: (5 * c) / 60, y: (5 * s) / 60 };
  for (let i = -120; i <= 120; i++) {
    const x = i / 30;
    const position = { x, y: 0.18 + (0.435 + x * s) / c };
    assert.deepEqual(sweep(position, tangent, [slope]).hits, []);
    const hit = sweep(position, { x: 0, y: -0.02 }, [slope]).hits[0];
    assert(hit && Math.abs(hit.ny - c) < 1e-6 && Math.abs(hit.nx + s) < 1e-6);
  }
});
