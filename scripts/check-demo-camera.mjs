// Replay a jump, a pan and a leader swap without a browser or a random course.
import assert from "node:assert/strict";
import { demoCamera } from "../src/games/edition/demoCamera.ts";
import { raceTags } from "../src/games/edition/raceTags.ts";
import { bank, gap, generateTerrain } from "../src/games/edition/terrain.ts";

// Photo 1, measured relative to the right-hand lip. P3's overhead
// number used to cover the platform just as they approached from below.
const shelf = { x: 2800, y: -1000, width: 368 };
const scene = {
  bounds: { left: -120, right: 3460 },
  terrain: { shelves: [shelf], ledges: [] },
  flag: { x: 3150, y: -2430 },
  racers: [
    [0, 0],
    [327, -40],
    [315, 62],
    [0, 0],
    [58, 0],
    [0, 0],
  ].map(([x, y]) => ({
    finished: !x,
    fuel: [],
    body: { translation: () => ({ x: shelf.x + x, y: shelf.y + y }) },
  })),
};
const tags = raceTags(scene, [], shelf.y - 160);
assert.deepEqual(
  tags.map((t) => t.i),
  [1, 2, 4],
);
function checkTags(tags) {
  for (const tag of tags) {
    for (const edge of scene.terrain.shelves)
      assert.ok(
        tag.x + tag.right <= edge.x ||
          tag.x - tag.left >= edge.x + edge.width ||
          tag.y + tag.height < edge.y - 1 ||
          tag.y - tag.height > edge.y + 22,
        "Badge covered a landing edge",
      );
    assert.ok(
      tags.every((t) => t === tag || Math.hypot(t.x - tag.x, t.y - tag.y) >= t.height + tag.height),
    );
  }
}
checkTags(tags);
scene.terrain.shelves.push({ ...shelf, y: -1068 }, { ...shelf, y: -932 });
for (const unit of [1, 2, 5]) {
  for (const y of [0, 18, 36, 44, 62, 89]) {
    const crowded = {
      ...scene,
      racers: Array.from({ length: 6 }, () => ({
        fuel: [],
        body: { translation: () => ({ x: shelf.x + 305, y: shelf.y + y }) },
      })),
    };
    const view = {
      left: 3000 - 440 * unit,
      right: 3000 + 440 * unit,
      bottom: shelf.y + 160 * unit,
    };
    const group = raceTags(crowded, [], shelf.y - 160 * unit, view, unit);
    assert.equal(group.length, 6);
    checkTags(group);
  }
}

const viewport = { width: 900, height: 360, centerY: 240, maxScale: 3 };
const pack = (x, y = 0, gap = 50) => [
  { x: x - gap, y },
  { x, y: 0 },
  { x: x + gap, y },
];
for (const fps of [30, 60, 120]) {
  const camera = demoCamera();
  const step = (players, area = viewport) => {
    const frame = camera(players, area, 1 / fps);
    for (const p of players) {
      assert.ok((Math.abs(p.x - frame.x) + 24) * frame.scale <= area.width / 2);
      assert.ok((Math.abs(p.y - frame.y) + 32) * frame.scale <= area.height / 2);
    }
    return frame;
  };
  const initial = step(pack(0));
  for (let i = 0; i < fps; i++) {
    assert.deepEqual(step(pack(249, 119 * Math.sin(i), 50)), initial);
  }
  const first = step(pack(251));
  const second = step(pack(251));
  assert.ok(first.x > 0 && second.x - first.x > first.x, "ease into the pan");
  for (let i = 0; i < fps; i++) assert.equal(step(pack(251)).scale, initial.scale);
  const still = step(pack(251));
  assert.deepEqual(step(pack(245)), still);
  const tallerHud = step(pack(245), { ...viewport, centerY: 250, height: 340 });
  assert.equal(250 - tallerHud.y * tallerHud.scale, 240 - still.y * still.scale);

  // A distant third racer must enter the frame immediately. A brief
  // regroup should not reverse the zoom, even when it happens repeatedly.
  const split = pack(250, -900, 550);
  let wide = step(split);
  for (let i = 0; i < 2 * fps; i++) wide = step(split);
  assert.ok(wide.scale < initial.scale);
  for (let i = 0; i < fps; i++) {
    assert.equal(step(i % 2 ? split : pack(250, -450)).scale, wide.scale);
  }
  const pair = pack(250, -50).slice(0, 2);
  assert.ok(step(pair).scale > wide.scale);
  for (let i = 0; i < 4 * fps; i++) step(pair.slice(1));
  assert.equal(step(pair.slice(1)).scale, initial.scale);
}
// The last runner can be under the HUD before the flag comes into view.
const finalShot = demoCamera();
const last = { x: 3188, y: -2305 };
const flag = { x: 3000, y: -2539 };
finalShot([last], viewport, 1 / 60);
const frame = finalShot([last], viewport, 1 / 60, flag);
for (const p of [last, { x: flag.x - 67, y: flag.y - 38 }]) {
  assert.ok(Math.abs(p.x - frame.x) * frame.scale < viewport.width / 2);
  assert.ok(Math.abs(p.y - frame.y) * frame.scale < viewport.height / 2);
}
console.log(
  "Demo held inside the margins, eased at the edge and kept the leaders framed at 30/60/120 fps.",
);

// Anchor the difficult split to generated contact points. A leader may
// be diving below the former map bottom as a rival reaches the high finish.
for (const seed of [0, 1, 6, 294336, 393215]) {
  const { landscape: land, flag, start } = generateTerrain(seed, bank, gap);
  const swim = { x: (land.lake.left + land.lake.right) / 2, y: land.lake.floor - 24 };
  const hill = land.challenges.find((c) => c.kind === "hill");
  const crest = { x: hill.left + 5, y: hill.y - 24 };
  const finish = { x: flag.x - 46, y: land.finish.y - 24 };
  for (const [width, height] of [
    [468, 186],
    [250, 320],
    [900, 360],
  ]) {
    const view = { width, height, maxScale: 3, centerY: height / 2 };
    const camera = demoCamera();
    for (const group of [[start], [start, swim, crest], [crest, swim, finish], [finish]]) {
      const ending = group.includes(finish);
      const shot = camera(group, view, 1 / 60, ending ? flag : undefined);
      for (const p of ending ? [...group, { x: flag.x - 67, y: flag.y - 38 }] : group) {
        assert.ok((Math.abs(p.x - shot.x) + 24) * shot.scale <= width / 2 + 0.001);
        assert.ok((Math.abs(p.y - shot.y) + 32) * shot.scale <= height / 2 + 0.001);
      }
    }
  }
}
console.log("Generated starts, lakes, split leaders and high and low finishes framed.");
