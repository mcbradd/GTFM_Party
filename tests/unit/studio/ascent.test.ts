import assert from "node:assert/strict";
import { after, test } from "node:test";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";
import { raceCheckpoint } from "../../../src/games/edition/online/checkpoint.ts";

await R.init();
const server = await createServer({
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
});
after(() => server.close());
const { river, courseBounds } = (await server.ssrLoadModule(
  "/src/games/edition/river.ts",
)) as typeof import("../../../src/games/edition/river.ts");
const { openRace } = (await server.ssrLoadModule(
  "/src/games/edition/raceLink.ts",
)) as typeof import("../../../src/games/edition/raceLink.ts");
const { cpuCourse } = (await server.ssrLoadModule(
  "/src/games/edition/cpuCourses.ts",
)) as typeof import("../../../src/games/edition/cpuCourses.ts");

const right = 2,
  up = 4,
  jump = 1 << 29;
function course(shared: boolean) {
  const scene = river(undefined, undefined, undefined, courseBounds, 10);
  const hash = cpuCourse(scene.terrain).hash;
  const log = raceCheckpoint({
    game: "ABCDEF",
    build: "test",
    epoch: 1,
    members: [1, 2, 3, 4, 5, 6],
    policy: "Locked",
    shareItems: shared,
    seed: 10,
    roomSeed: 0,
  });
  assert(log);
  let held = false;
  // All six approach the same wall with identical inputs. Only the
  // builder receives chalk. No seat can exchange it for wall movement.
  function apply(packet: unknown[]) {
    const [kind, , value, seat] = packet;
    if (kind === "start" && value === hash) {
      if (!openRace(scene, hash)) return false;
      scene.lineUp();
      return true;
    }
    if (kind === "go") scene.startRace();
    else if (kind === "buildCrossing" && typeof value === "string" && typeof seat === "number")
      return scene.buildCrossing(seat, value, shared);
    else if (kind === "step" && typeof value === "number") {
      const mask = Number((packet[3] as number[])[0]);
      const rising = !!(mask & up);
      for (let i = 0; i < value; i++) {
        scene.race(
          scene.racers.map(() => ({
            direction: Number(!!(mask & right)),
            vertical: rising ? -1 : 0,
            jump: (rising && !held) || (!i && !!(mask & jump)),
            down: false,
            use: false,
            dropPressed: false,
            take: false,
            nextCargo: false,
            nextDevice: false,
          })),
        );
        held = rising;
      }
    } else return false;
    return true;
  }
  function send(packet: unknown[]) {
    assert(log?.append(packet));
    assert(apply(packet));
  }
  function run(n: number, mask = 0) {
    for (let i = 0; i < n; i++) send(["step", 0, 1, ...scene.racers.map(() => [mask, 0, 0])]);
  }
  function approach(owner: number) {
    send(["start", 0, hash]);
    send(["go", 0]);
    run(55, right);
    run(1, right | jump);
    run(117, right);
    run(160);
    assert(scene.racers.every((r) => r.grace));
    send(["buildCrossing", 0, "climbing chalk", owner]);
    run(28);
    const r = scene.racers[owner];
    assert(r.chalk && r.assists.size === 0 && r.solved.size === 0);
    return r;
  }
  return { scene, log, run, apply, approach };
}

test("J02 both airborne and grounded jump cannot scale a cliff with chalk", () => {
  for (const shared of [false, true]) {
    const { scene, run, approach } = course(shared);
    try {
      const r = approach(0);
      const floor = r.body.translation().y;
      run(20, right | up);
      assert(!r.grace && !r.gripping && r.chalk);
      run(23, right | up);
      assert(r.body.translation().y < floor - 45);
      assert(
        !r.gripping && r.chalk && !r.assists.size && !r.solved.size,
        "Airborne contact cannot spend chalk",
      );
      run(160);
      assert(r.grace && r.chalk);
      run(65, up);
      assert(!r.gripping && r.chalk && !r.solved.has("cliff"));
      assert(floor - r.body.translation().y < 81);
    } finally {
      scene.dispose();
    }
  }
});

test("J02 release, retry and replay never convert a chalk pickup into a climb", () => {
  for (const shared of [false, true]) {
    const original = course(shared);
    const replay = course(shared);
    try {
      const r = original.approach(5);
      original.run(40, right);
      original.run(70, up);
      assert(!r.gripping && r.chalk && !r.solved.has("cliff"));
      original.run(200);
      assert(r.grace);
      original.run(70, up);
      const frames = original.log.replay();
      assert(frames);
      for (const frame of frames) assert(replay.log.apply(frame, replay.apply));
      assert.deepEqual(replay.log.cursor, original.log.cursor);
      for (const { scene } of [original, replay]) {
        const item = scene.buildsBySeat[5][0];
        assert(item.spent);
        for (const [i, runner] of scene.racers.entries()) {
          assert.equal(!!runner.chalk, i === 5);
          assert(!runner.chalkGrip && !runner.gripping);
          assert.equal(runner.usedPickups.has(item), i === 5);
          assert.deepEqual([...runner.assists], []);
          assert.deepEqual([...runner.solved], []);
          assert.deepEqual(runner.body.translation(), original.scene.racers[i].body.translation());
        }
      }
    } finally {
      original.scene.dispose();
      replay.scene.dispose();
    }
  }
});
