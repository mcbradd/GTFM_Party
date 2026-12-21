// Replay a jump, a pan and a leader swap without a browser or a random course.
import assert from "node:assert/strict";
import { demoCamera } from "../src/games/edition/demoCamera.ts";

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
console.log(
  "Demo held inside the margins, eased at the edge and kept the leaders framed at 30/60/120 fps.",
);
