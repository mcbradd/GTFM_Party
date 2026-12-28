import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

await R.init();
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const load = (name) => server.ssrLoadModule(`/src/games/edition/${name}.ts`);
  const { cpuCourse } = await load("cpuCourses");
  const { openRace, replayGeneration } = await load("raceLink");
  const { airspace, millGrips } = await load("airspace");
  const { river, courseBounds, bank } = await load("river");
  for (const generation of [10, 11, undefined]) {
    const objectives = new Set();
    const placements = new Set();
    for (const seed of [
      0,
      393215,
      294336,
      ...Array.from({ length: 96 }, (_, i) => (i + 1) * 3797),
    ]) {
      const scene = river(undefined, undefined, undefined, courseBounds, seed, false, generation);
      try {
        const t = scene.terrain;
        if (generation === 10) {
          const { castLine } = airspace(t, courseBounds, bank, t.water);
          const { x, y, width } = t.house;
          const hit = castLine(
            { x: x + width / 2, y: y - 48 },
            { x: x + width / 2, y: y + 4 },
            [],
            false,
            0,
          );
          assert.ok(
            hit && Math.abs(hit.point.y - y) < 0.001,
            `Line hit the wrong tower edge on ${seed}`,
          );
          const { left, right } = millGrips(t, bank);
          assert.ok(left && right, `Blocked mill pier on ${seed}`);
        } else {
          assert.equal(t.generation, generation ?? 12);
          assert.ok(t.landscape);
        }
        const { hash, briefing } = cpuCourse(t);
        assert.equal(replayGeneration(hash), t.generation);
        assert.equal(cpuCourse(t).hash, hash);
        assert.ok(openRace(scene, hash), `Refused CPU course ${seed} ${decodeURIComponent(hash)}`);
        const [profile, parcel, pieces] = JSON.parse(
          decodeURIComponent(hash.slice(hash.indexOf(".") + 1)),
        );
        assert.equal(profile, seed);
        assert.ok(scene.parcel || scene.requireSwitch || scene.props.length);
        if (t.landscape) {
          const { start, finish } = t.landscape;
          const grid = scene.racers.map((r) => r.body.translation());
          assert.equal(new Set(grid.map((p) => p.x)).size, 6);
          for (const p of grid) {
            assert.ok(p.x >= start.x + 14 && p.x <= start.x + start.width - 14);
            assert.equal(p.y, t.start.y);
          }
          for (const item of scene.props) {
            const p = item.body.translation();
            assert.ok(p.x > t.start.x && p.x + item.w / 2 < start.x + start.width);
            assert.ok(Math.abs(p.y + item.h / 2 - start.y) < 1);
          }
          if (scene.parcel) {
            const { x, y } = scene.parcel;
            const end = x < finish.x ? start : finish;
            assert.ok(x > end.x && x < end.x + end.width && y < end.y && end.y - y <= 90);
          }
        }
        objectives.add(briefing);
        placements.add(
          JSON.stringify([
            Array.isArray(parcel) ? parcel[0] - t.far : parcel,
            pieces.map(([, x]) => x - t.start.x),
          ]),
        );
        scene.startRace();
        for (const r of scene.racers) assert.deepEqual(r.body.translation().x, t.start.x);
      } finally {
        scene.dispose();
      }
    }
    assert.ok(objectives.size >= (generation === 10 ? 5 : 4) && placements.size >= 48);
    console.log(
      "Seeded maker layouts admitted on the shared field",
      generation ?? "current",
      objectives.size,
      placements.size,
    );
  }
} finally {
  await server.close();
}
