import assert from "node:assert/strict";
import test from "node:test";
import * as maps from "../../../src/games/edition/mapSeed.ts";

test("G15 a new authority cannot repeat the completed map even with no prior draws", (t) => {
  const random = t.mock.method(crypto, "getRandomValues", (values: Uint32Array) =>
    values.fill(1008),
  );
  const result = maps.planNextMap({ locked: false, seed: 1008 });
  const next = result.preview();
  assert.notEqual(next, 1008);
  assert.equal(result.preview(), next);
  assert.equal(result.take(), next);
  assert.equal(random.mock.callCount(), 1);
});

test("G15 a follower remembers twelve admitted maps across rematches without drawing or spending its draft", (t) => {
  const storage = new Map<string, string>([
    ["gtfm.map-seed", JSON.stringify({ seed: 42, locked: false })],
  ]);
  for (const key of ["sessionStorage", "localStorage"]) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: {
        getItem: (name: string) => storage.get(name) ?? null,
        setItem: (name: string, text: string) => storage.set(name, text),
        removeItem: (name: string) => storage.delete(name),
      },
    });
    t.after(() => {
      if (prior) Object.defineProperty(globalThis, key, prior);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  const stuck = 1;
  const random = t.mock.method(crypto, "getRandomValues", (values: Uint32Array) =>
    values.fill(stuck),
  );
  for (let seed = 0; seed <= 12; seed++) maps.rememberRaceMap(seed);
  const recent = () => JSON.parse(storage.get("gtfm.recent-map-seeds") ?? "[]");
  const twelve = Array.from({ length: 12 }, (_, i) => i + 1);
  assert.deepEqual(recent(), twelve);
  const locked = maps.planNextMap({ locked: true, seed: 0 });
  assert.equal(locked.preview(), 0);
  assert.equal(random.mock.callCount(), 0);
  const next = maps.planNextMap({ locked: false, seed: 12 });
  assert.equal(next.preview(), 13);
  assert.deepEqual(recent(), twelve);
  assert.equal(next.take(), 13);
  assert.equal(random.mock.callCount(), 1);
  assert.deepEqual(recent(), [...twelve.slice(1), 13]);
  const rematch = maps.planNextMap({ locked: false, seed: 13 });
  assert.equal(rematch.preview(), 1, "the oldest excluded selection must expire");
  assert.equal(rematch.take(), 1);
  assert.equal(random.mock.callCount(), 2);
  assert.deepEqual(maps.openingPolicy(), { policy: "Next", seed: 42 });
});
