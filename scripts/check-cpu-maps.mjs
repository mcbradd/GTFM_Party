import assert from "node:assert/strict";
import { createServer } from "vite";
import R from "@dimforge/rapier2d-deterministic-compat";

await R.init();
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const load = name => server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  const { cpuCourse } = await load("cpuCourses");
  const { openRace } = await load("raceLink");
  const { airspace, millGrips } = await load("airspace");
  const { river, courseBounds, bank } = await load("river");
  const objectives = new Set();
  const placements = new Set();
  for (const seed of [0, 393215, 294336, ...Array.from({ length: 96 }, (_, i) => (i + 1) * 3797)]) {
    const scene = river(undefined, undefined, undefined, courseBounds, seed);
    try {
      const t = scene.terrain;
      const { castLine } = airspace(t, courseBounds, bank, t.water);
      const { x, y, width } = t.house;
      const hit = castLine({ x: x + width / 2, y: y - 48 }, { x: x + width / 2, y: y + 4 }, [], false, 0);
      assert.ok(hit && Math.abs(hit.point.y - y) < 0.001, "Line hit the wrong tower edge on " + seed);
      const { left, right } = millGrips(t, bank);
      assert.ok(left && right, "Blocked mill pier on " + seed);
      const { hash, briefing } = cpuCourse(t);
      assert.equal(cpuCourse(t).hash, hash);
      assert.ok(openRace(scene, hash), "Refused CPU course " + seed + " " + decodeURIComponent(hash));
      const [profile, parcel, pieces] = JSON.parse(decodeURIComponent(hash.slice(hash.indexOf(".") + 1)));
      assert.equal(profile, seed);
      assert.ok(scene.parcel || scene.requireSwitch || scene.props.length);
      objectives.add(briefing);
      placements.add(JSON.stringify([Array.isArray(parcel) ? parcel[0] - t.far : parcel,
        pieces.map(([, x]) => x - t.start.x)]));
      scene.startRace();
      for (const r of scene.racers) assert.deepEqual(r.body.translation().x, t.start.x);
    } finally {
      scene.dispose();
    }
  }
  assert.ok(objectives.size >= 5 && placements.size >= 48);
  console.log("Seeded maker layouts admitted on the shared field", objectives.size, placements.size);
} finally {
  await server.close();
}
