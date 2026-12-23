import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

const file = "src/games/edition/river.ts";
test("P05e river parser calls and six-seat effects pass the blocking diagnostics", () => {
  execFileSync(
    process.execPath,
    [
      "node_modules/@biomejs/biome/bin/biome",
      "lint",
      "--only=correctness/usePlaywrightValidDescribeCallback",
      "--only=suspicious/noAssignInExpressions",
      "--only=suspicious/useIterableCallbackReturn",
      file,
    ],
    { stdio: "pipe" },
  );
});

test("P05e the parser stays public and repeated six-seat wind checks preserve one cache", async () => {
  await R.init();
  const server = await createServer({
    configFile: false,
    server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [
      {
        name: "river-wind-fixture",
        enforce: "pre",
        transform(source, id) {
          if (!id.endsWith(`/${file}`)) return;
          const marker = "    launchReady,";
          assert.equal(source.split(marker).length, 2);
          return source.replace(marker, `${marker}\n    traceWind,`);
        },
      },
    ],
  });
  try {
    const sim = await server.ssrLoadModule(`/${file}`);
    const words = await server.ssrLoadModule("/src/games/edition/words.ts");
    assert.equal(sim.describe, words.describe);
    assert.equal(sim.describe("plank").word, "plank");
    assert.throws(() => sim.describe("nonsensexyz"), /nonsensexyz/);
    const scene = sim.river();
    try {
      scene.lineUp();
      scene.drop(words.coursePiece("fan"), { x: 500, y: 180 });
      scene.startRace();
      assert.equal(scene.racers.length, 6);
      const fan = scene.props[0];
      let cache: number[] | undefined;
      const events: string[] = [];
      Object.defineProperty(fan, "streams", {
        get() {
          events.push("read");
          return cache;
        },
        set(value) {
          events.push("write");
          cache = value;
        },
      });
      scene.traceWind(fan);
      const initial = cache;
      assert(initial && initial.length === sim.outlet(fan).count);
      const values = [...initial];
      scene.traceWind(fan);
      assert.equal(cache, initial);
      assert.deepEqual(cache, values);
      assert.deepEqual(events, ["read", "write", "read"]);
      assert.throws(
        () =>
          scene.traceWind({
            ...fan,
            get streams() {
              throw Error("missing stream");
            },
          }),
        /missing stream/,
      );
    } finally {
      scene.dispose();
    }
  } finally {
    await server.close();
  }
});
