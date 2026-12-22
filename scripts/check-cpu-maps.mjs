import assert from "node:assert/strict";
import { createServer } from "vite";
import R from "@dimforge/rapier2d-deterministic-compat";

await R.init();
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const load = name => server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  const { cpuCourse } = await load("cpuCourses");
  const { openRace } = await load("raceLink");
  const { river, courseBounds } = await load("river");
  const objectives = new Set();
  const placements = new Set();
  for (const seed of [0, 393215, 294336, ...Array.from({ length: 96 }, (_, i) => i * 3797)]) {
    const scene = river(undefined, undefined, undefined, courseBounds, seed);
    try {
      const t = scene.terrain;
      const { hash, briefing } = cpuCourse(t);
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
