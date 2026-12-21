import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const summary = {
  src: git("rev-parse", "HEAD:src"),
  shapes: 0,
  crests: 0,
  starts: 0,
  footRays: 0,
  claims: 0,
  gripChecks: 0,
  parcelCycles: [],
  bare: 0,
};
const srv = await createServer({
  configFile: false,
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: "static-colliders",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/edition/river.ts")) return;
        const marker = "    terrain,\n    launchReady,";
        assert.equal(code.split(marker).length, 2);
        return code.replace(marker, marker + "\n    qaWorld:world,");
      },
    },
  ],
});
try {
  await R.init();
  const load = (n) => srv.ssrLoadModule("/src/games/edition/" + n + ".ts");
  const { generateTerrain } = await load("terrain");
  const { river, courseBounds, bank, water, riverbed, gap } =
    await load("river");
  const { cpuCourse } = await load("cpuCourses");
  const { openRace, parcelClear, courseHash, replayGeneration, replayProfile } =
    await load("raceLink");
  const { airspace, millGrips } = await load("airspace");
  const { makerWords, coursePiece } = await load("words");
  assert.deepEqual([bank, water, riverbed, gap], [320, 376, 416, 320]);
  const stone = {
    kind: "rock",
    attachmentPoint: "Single",
    rigidity: 10,
    x: 280,
    width: 60,
    y: 304,
    bottom: 320,
  };
  const shapes = new Set();
  const fresh = (seed, gen) =>
    river(undefined, undefined, () => {}, courseBounds, seed, false, gen);
  function snap(t) {
    return JSON.parse(JSON.stringify(t));
  }
  function feet(scene, x, top) {
    const ray = new R.Ray({ x, y: 260 }, { x: 0, y: 1 });
    let distance = Infinity;
    scene.qaWorld.forEachCollider((c) => {
      if (c.parent()) return;
      const d = c.castRay(ray, 160, true);
      if (d >= 0) distance = Math.min(d, distance);
    });
    if (top === undefined) assert(distance > 64);
    else
      assert(
        Math.abs(distance + 260 - top) < 0.01,
        JSON.stringify({ x, top, distance }),
      );
    summary.footRays++;
  }
  for (let seed = 0; seed < 126; seed++) {
    const index = seed % 6,
      added = [0, 4, 5].includes(index);
    const live = generateTerrain(seed, 320, 320);
    const previous = generateTerrain(seed, 320, 320, undefined, true, 7);
    const archive = generateTerrain(seed, 320, 320, undefined, true, 6);
    const expected = snap(previous);
    expected.generation = 8;
    if (added) expected.path.solids.push(stone);
    assert.deepEqual(snap(live), expected);
    assert.deepEqual(archive.path, previous.path);
    assert.equal(archive.upperOffset, 0);
    assert.equal(
      live.upperOffset,
      [0, 92, 116][(Math.floor(seed / 6) + seed) % 3],
    );
    assert.equal(archive.shelves.find((s) => s.kind === "viaduct").width, 368);
    assert.equal(live.shelves.find((s) => s.kind === "viaduct").width, 608);
    assert.deepEqual(
      [live.near, live.far, live.start.x, live.start.y],
      [340, 660, 135, 294],
    );
    assert.equal(live.jumpAhead(240, 320, 1), false);
    const shape = [
      index,
      live.path.creek.right - live.path.creek.left,
      live.upperOffset,
    ].join("/");
    shapes.add(shape);
    const sky = airspace(live, courseBounds, 320, 376),
      oldSky = airspace(previous, courseBounds, 320, 376);
    for (const x of [276, 281, 288, 310, 339, 341]) {
      const hit = sky.castLine(
          { x, y: 300 },
          { x, y: 330 },
          [],
          false,
          1 / 120,
        ),
        oldHit = oldSky.castLine(
          { x, y: 300 },
          { x, y: 330 },
          [],
          false,
          1 / 120,
        );
      if (x > 340 || !added || x <= 280 || oldHit?.point.y <= 304)
        assert.deepEqual(hit, oldHit);
      else
        assert(
          Math.abs(hit.point.y - (added && x > 280 ? 304 : 320)) < 0.005,
          JSON.stringify({ seed, x, added, p: hit.point }),
        );
      assert.equal(
        parcelClear({ terrain: live }, { x, y: 296 }),
        !(added && x + 14 > 280 && x - 14 < 340),
      );
    }
    for (const y of [
      320,
      ...live.shelves.filter((p) => p.kind === "viaduct").map((p) => p.y),
    ]) {
      assert.deepEqual(millGrips(live, y), millGrips(previous, y));
      summary.gripChecks++;
    }
    const scene = fresh(seed);
    try {
      scene.lineUp();
      assert.deepEqual(snap(scene.terrain), snap(live));
      const hash = cpuCourse(index, 0, seed).hash;
      assert(hash.startsWith("#race=8."));
      assert.equal(replayGeneration(hash), 8);
      assert.equal(replayProfile(hash), seed);
      assert(openRace(scene, hash));
      const crate = scene.props.find((p) => p.name === "fixed tiny crate");
      assert.equal(!!crate, added);
      if (crate) {
        summary.crests++;
        const pos = crate.body.translation();
        assert.equal(pos.x, index === 4 ? 250 : 242);
        assert.equal(pos.y - crate.h / 2, 281.5);
        assert(280 - pos.x - crate.w / 2 >= 10.75);
      }
      for (const word of makerWords(scene.props)) {
        assert(scene.words.claim(index, word));
        summary.claims++;
      }
      scene.startRace();
      for (const q of scene.racers) {
        const p = q.body.translation(),
          v = q.body.linvel();
        assert.deepEqual([p.x, p.y, v.x, v.y], [135, 294, 0, 0]);
        summary.starts++;
      }
      for (const x of [277, 281, 288, 310, 339, 342])
        feet(scene, x, x > 340 ? undefined : added && x > 280 ? 304 : 320);
    } finally {
      scene.dispose();
    }
    if (added) {
      // Blank link is an isolated loading and shape check. It never advances a race.
      const blank = fresh(seed);
      try {
        assert(openRace(blank, courseHash([seed, null, []])));
        assert.deepEqual(snap(blank.terrain), snap(live));
        assert.equal(blank.props.length, 0);
        feet(blank, 277, 320);
        feet(blank, 281, 304);
        feet(blank, 288, 304);
        feet(blank, 339, 304);
        const body = new R.Capsule(10, 14);
        const stoneShape = new R.Cuboid(30, 8);
        for (const x of [264, 281, 288, 310, 339]) {
          const touch = body.contactShape(
            { x, y: 279.5 },
            0,
            stoneShape,
            { x: 310, y: 312 },
            0,
            0,
          );
          assert(!touch || touch.distance >= 0);
        }
        summary.bare++;
      } finally {
        blank.dispose();
      }
    }
  }
  assert.equal(shapes.size, 126);
  summary.shapes = shapes.size;
  assert.equal(summary.crests, 63);
  assert.equal(summary.starts, 756);
  const pillar = coursePiece("fixed tiny crate");
  const placement = [["fixed tiny crate", 310, bank - pillar.h / 2]];
  for (const gen of [7, 8, 7]) {
    const values = [];
    for (const [marker, rows, allowed] of [
      [[310, 296], [], gen === 7],
      [[310, 289], [], true],
      [null, placement, gen === 7],
      [null, [], true],
    ]) {
      const h = courseHash([0, marker, rows], false, 0, gen);
      const w = fresh(0, replayGeneration(h));
      try {
        const ok = !!openRace(w, h);
        assert.equal(ok, allowed, JSON.stringify({ h, ok, allowed }));
        values.push(ok);
      } finally {
        w.dispose();
      }
    }
    summary.parcelCycles.push([gen, ...values]);
  }
  for (const v of [0, 1, 2, 3, 9, 10, 18])
    assert.equal(replayGeneration("#race=" + v + ".%5B%5D"), undefined);
  console.log(summary);
  writeFileSync(
    join(out, "structure8.json"),
    JSON.stringify(summary, null, 2) + "\n",
  );
} finally {
  await srv.close();
}
