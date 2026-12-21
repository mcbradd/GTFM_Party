import { createServer } from "vite";
import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [out, startArg = "290"] = process.argv.slice(2);
const left = Number(startArg);
assert([280, 290, 340].includes(left));
mkdirSync(out, { recursive: true });
const setup = {
  configFile: false,
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
};
const srv = await createServer({
  ...setup,
  plugins: [
    {
      enforce: "pre",
      name: "preview-terrain",
      transform(code, id) {
        if (!id.endsWith("/edition/terrain.ts")) return;
        const patch = (find, value) => {
          assert.equal(code.split(find).length, 2, find);
          code = code.replace(find, value);
        };
        patch(
          "return { sections, creek, solids };",
          "if(globalThis.offset.solid && (!globalThis.offset.freight || [0,4,5].includes(index)))solids.push({...globalThis.offset.solid}); return { sections, creek, solids };",
        );
        patch(
          "start: { x: near - 205,",
          "start: { x: globalThis.offset.x??(near - 205),",
        );
        return code;
      },
    },
  ],
});
try {
  await R.init();
  const load = (n) => srv.ssrLoadModule("/src/games/edition/" + n + ".ts");
  const {
    river,
    courseBounds,
    jumpSpeed,
    walkSpeed,
    bank,
    water,
    riverbed,
    gravity,
    gap,
  } = await load("river");
  const { openRace } = await load("raceLink");
  const { cpuCourse } = await load("cpuCourses");
  const { makerWords, coursePiece } = await load("words");
  const result = [];
  const nearFeet = [
    ["outer12", 0, 135, 12, 416],
    ["cap12", 0, 135, 12, 344],
    ["cap8", 0, 135, 8, 344],
    ["cap6", 0, 135, 6, 344],
    ["cap1", 0, 135, 1, 344],
    ["cap4", 0, 135, 4, 344],
    ["lip12", 10, 135, 12, 344],
  ];
  const trials =
    left === 340
      ? nearFeet
      : left === 280
        ? [
            ["wide16", 16, 135],
            ["wide32", 32, 135],
            ["freight", 16, 135],
          ]
        : [
            ["control", 0, 135],
            ["start75", 0, 75],
            ["start105", 0, 105],
            ["start165", 0, 165],
            ["sill16", 16, 135],
            ["sill32", 32, 135],
          ];
  for (const [name, sill, x, width = 0, bottom = 320] of trials) {
    const solid =
      sill || width
        ? {
            kind: "rock",
            attachmentPoint: "Single",
            rigidity: 10,
            x: left,
            width: width || 340 - left,
            y: bank - sill,
            bottom,
          }
        : undefined;
    const freight = name === "freight";
    globalThis.offset = { solid, x, freight };
    // Flat water, unboosted walking speed, full 10-tick grace and both capsule radii.
    const reach =
      walkSpeed *
        ((jumpSpeed + Math.sqrt(jumpSpeed ** 2 + 2 * gravity * sill)) /
          gravity +
          10 / 120) +
      28;
    assert(reach < gap - width);
    const rec = {
      name,
      sill,
      x,
      left,
      solid,
      reach,
      legal: 0,
      spawns: 0,
      refused: [],
      crests: 0,
    };
    const shapes = new Set();
    for (let seed = 0; seed < 126; seed++) {
      const maker = seed % 6,
        scene = river(
          undefined,
          undefined,
          () => {},
          courseBounds,
          seed,
          false,
          7,
        );
      try {
        scene.lineUp();
        const hash = cpuCourse(maker, 0, seed).hash;
        const accepted = openRace(scene, hash);
        if (!accepted) {
          rec.refused.push([seed, hash]);
          continue;
        }
        for (const item of makerWords(scene.props))
          assert(scene.words.claim(maker, item));
        const t = scene.terrain;
        assert.deepEqual(
          [t.near, t.far, t.start.x, t.start.y, water, riverbed],
          [340, 660, x, bank - 26, 376, 416],
        );
        const hasCrate = JSON.parse(decodeURIComponent(hash.slice(8)))[2].find(
          (item) => item[0] === "fixed tiny crate",
        );
        assert.equal(!!hasCrate, [0, 4, 5].includes(maker));
        if (hasCrate) {
          assert.equal(hasCrate[1], maker === 4 ? 250 : 242);
          const crate = coursePiece(hasCrate[0]);
          assert.deepEqual(
            [crate.w, crate.h, hasCrate[2] - crate.h / 2],
            [38.5, 38.5, 281.5],
          );
          if (freight) assert(280 - hasCrate[1] - crate.w / 2 >= 10.75);
        }
        const added = !!solid && (!freight || !!hasCrate);
        assert.equal(t.path.solids.length, added ? 4 : 3);
        if (added) {
          assert.deepEqual(t.path.solids.at(-1), solid);
          rec.crests++;
        }
        shapes.add(
          [maker, t.path.creek.right - t.path.creek.left, t.upperOffset].join(
            ":",
          ),
        );
        scene.startRace();
        rec.legal++;
        for (const r of scene.racers) {
          const pos = r.body.translation(),
            v = r.body.linvel();
          assert.deepEqual([pos.x, pos.y, v.x, v.y], [x, 294, 0, 0]);
          rec.spawns++;
        }
      } finally {
        scene.dispose();
      }
    }
    console.log(
      name,
      rec.reach,
      rec.legal,
      rec.spawns,
      rec.refused.length,
      rec.crests,
    );
    assert.equal(shapes.size, 126);
    assert.equal(rec.legal, 126);
    result.push(rec);
  }
  writeFileSync(
    join(out, "layout" + left + ".json"),
    JSON.stringify(result, null, 2),
  );
} finally {
  await srv.close();
}
