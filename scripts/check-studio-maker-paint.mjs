import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { build, preview } from "vite";
import { crossFerry, ferryPrint, pinFerry } from "../src/games/edition/maker/opening.ts";

// Real M1 geometry and touches without adding a diagnostic entry to either site.
const root = "test-results/maker-paint";
await mkdir(root, { recursive: true });
await writeFile(
  `${root}/index.html`,
  `<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{margin:0}canvas{display:block;width:100vw;height:100dvh}</style>
<canvas></canvas>
<script type="module">
import "../../src/chibinauts/art/fonts.css";
import {paintFerry} from "../../src/games/edition/maker/paint.ts";
await document.fonts.load('16px "Lilita One"');
window.paint=view=>{
  const canvas=document.querySelector("canvas");
  const c=canvas.getContext("2d");
  const positions=[];
  const text=c.fillText.bind(c);
  c.fillText=(value,x,y,...rest)=>{
    const p=c.getTransform().transformPoint({x,y});
    positions.push([value,p.x/devicePixelRatio,p.y/devicePixelRatio]);
    text(value,x,y,...rest);
  };
  const {scale,project,unproject}=paintFerry(canvas,view);
  c.fillText=text;
  const points=[view.stage.from,view.stage.to,...view.edits.map(e=>e.body),...(view.aim?[view.aim]:[])];
  const error=Math.max(...points.map(p=>{
    const q=unproject(project(p));
    return Math.hypot(p.x-q.x,p.y-q.y);
  }));
  return {scale,positions,error,points:points.map(project),
    camera:view.riders?.map(project),size:[canvas.width,canvas.height]};
};
</script>`,
);
const settings = { root, configFile: false, logLevel: "error", build: { target: "esnext" } };
await build(settings);
const stage = await pinFerry();
const inspect = ferryPrint(stage);
const edits = [];
for (const [x, y] of [
  [49, 25.5],
  [17, 13],
  [39, 10],
  [66, 23],
  [78, 18],
  [87, 10],
]) {
  const stamp = { phrase: "spring", x: x * 1024, y: y * 1024, turn: 0 };
  const body = inspect(stamp, edits);
  assert.equal(typeof body, "object", String(body));
  edits.push({ stamp, body });
}
const traces = await crossFerry(edits.slice(0, 1), [
  "road",
  "spring",
  "road",
  "spring",
  "road",
  "spring",
]);
const server = await preview({
  ...settings,
  preview: { host: "127.0.0.1", port: 4196, strictPort: true },
});
const browser = await chromium.launch();
const errors = [];
try {
  for (const [width, height, dpr] of [
    [1280, 480, 1],
    [1024, 384, 1],
    [780, 234, 2],
    [568, 180, 2],
    [390, 300, 2],
    [320, 224, 2],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForFunction(() => window.paint !== undefined);
    const render = async (view) => {
      const result = await page.evaluate((v) => window.paint(v), view);
      assert.deepEqual(result.size, [width * dpr, height * dpr]);
      assert.ok(result.error < 1e-7);
      return result;
    };
    const inside = (p) => p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height;
    let other;
    for (const style of ["GTFM_Party", "Chibinauts"]) {
      const shot = (phase) =>
        page.screenshot({ path: `${root}/${style}-${width}-${phase}.png`, scale: "css" });
      const base = { stage, style, local: 2, edits: [] };
      const start = await render({ ...base, aim: { x: 49, y: 25.5 } });
      assert.ok(start.points.every(inside));
      for (const text of ["START", "EXIT"]) {
        const [, x, y] = start.positions.find(([value]) => value === text);
        assert.ok(
          x > 26 && width - x > 26 && y > 10 && height - y > 10,
          `${width}x${height} cropped ${text} at ${x},${y}`,
        );
      }
      const numbers = start.positions.filter(([n]) => /^[1-6]$/.test(n));
      assert.equal(new Set(numbers.map(([n]) => n)).size, 6);
      for (const [i, [, x, y]] of numbers.entries()) {
        assert.ok(inside({ x, y }));
        for (const [, a, b] of numbers.slice(0, i)) assert.ok(Math.hypot(a - x, b - y) > 10);
      }
      const opening = await shot("start");
      if (other) assert.ok(!opening.equals(other));
      other = opening;
      await render(base);
      let previous = await page.screenshot({ scale: "css" });
      assert.ok(!previous.equals(opening), "Print target missing");
      for (let count = 1; count <= 6; count++) {
        const view = { ...base, edits: edits.slice(0, count) };
        const card = await render(view);
        assert.ok(card.points.every(inside));
        const current = await page.screenshot({ scale: "css" });
        assert.ok(!current.equals(previous));
        previous = current;
      }
      await shot("accepted");
      for (const tick of [0, 566, 830, 1400, 1800]) {
        const riders = traces.map((trace) => {
          const point = trace[tick] ?? trace.at(-1);
          const prior = trace[tick - 1] ?? point;
          return { ...point, vx: (point.x - prior.x) * 60, vy: (point.y - prior.y) * 60 };
        });
        for (let local = 0; local < 6; local++) {
          const follow = await render({
            ...base,
            edits: edits.slice(0, 1),
            riders,
            local,
            run: true,
            seconds: tick / 60,
          });
          assert.ok(inside(follow.camera[local]) && follow.scale > start.scale);
          if (local === 1) await shot(`run-${tick}`);
        }
      }
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("G18d two styles, six sizes, six real prints and six follow views", root);
} finally {
  await browser.close();
  await server.close();
}
