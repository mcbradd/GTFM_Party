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

  const boxes=[], arrows=[],feet=[];
  const pos=(x,y)=>{
    const p=c.getTransform().transformPoint({x,y});
    return {x:p.x/devicePixelRatio,y:p.y/devicePixelRatio};
  };
  const round=c.roundRect.bind(c), begin=c.beginPath.bind(c), line=c.lineTo.bind(c), ellipse=c.ellipse.bind(c);
  let path=[];
  c.beginPath=()=>{path=[];begin()};
  c.lineTo=(x,y)=>{
    path.push(pos(x,y));
    if (path.length===3) arrows.push(path);
    line(x,y);
  };
  c.roundRect=(x,y,w,h,r)=>{
    boxes.push({...pos(x,y),right:pos(x+w,y+h).x,bottom:pos(x+w,y+h).y,r});
    round(x,y,w,h,r);
  };
  c.ellipse=(x,y,a,b,...rest)=>{
    if (b===3) feet.push(pos(x,y));
    ellipse(x,y,a,b,...rest);
  };
  const {scale,project,unproject}=paintFerry(canvas,view);
  c.roundRect=round;c.beginPath=begin;c.lineTo=line;c.ellipse=ellipse;
  const post=project({x:56,y:21});
  const bright=({x,y})=>{
    const [r,g,b]=c.getImageData(Math.floor(x*devicePixelRatio),Math.floor(y*devicePixelRatio),1,1).data;
    return r>190&&g>190&&b>180;
  };
  const left=arrows.some(([a,b,d])=>a.x>b.x&&a.y<b.y&&d.x>b.x&&d.y>b.y&&
    Math.abs(a.x-post.x-scale/2)<Math.max(9,scale/2)&&
    Math.abs(b.y-post.y-2.5*scale)<scale&&bright(b));
  const plates=view.edits.map(({body})=>{
    const p=project(body);
    const count=Math.round(body.width*scale*devicePixelRatio);
    // Sample below the cream highlight on the upper lip.
    const row=c.getImageData(Math.round(p.x*devicePixelRatio-count/2),Math.floor((p.y+0.025*body.width*scale)*devicePixelRatio),count,1).data;
    let red=0;
    for(let i=0;i<row.length;i+=4) if(row[i]>215&&row[i+1]<150&&row[i+2]<120) red++;
    return red/count;
  });
  c.fillText=text;
  const points=[view.stage.from,view.stage.to,...view.edits.map(e=>e.body),...(view.aim?[view.aim]:[])];
  const error=Math.max(...points.map(p=>{
    const q=unproject(project(p));
    return Math.hypot(p.x-q.x,p.y-q.y);
  }));
  return {scale,positions,error,points:points.map(project),plates,post,left,feet,
    boxes:boxes.filter(b=>b.r===10||b.r===9||Math.abs(b.bottom-b.y-5*scale)<0.01||b.bottom-b.y>3&&b.right-b.x<=4),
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
const policies = ["road", "spring", "road", "spring", "road", "spring"];
const stock = edits.slice(0, 1);
const stamp = { phrase: "spring", x: 48 * 1024, y: 26.5 * 1024, turn: 0 };
const body = inspect(stamp, stock);
assert.equal(typeof body, "object", String(body));
const overhead = [...stock, { stamp, body }];
const traces = await crossFerry(stock, policies);
const blocked = await crossFerry(overhead, policies);
const server = await preview({
  ...settings,
  preview: { host: "127.0.0.1", port: Number(process.env.PREVIEW_PORT ?? 4196), strictPort: true },
});
const browser = await chromium.launch();
const errors = [];
try {
  for (const [width, height, dpr] of [
    [320, 197, 1],
    [1280, 573, 1],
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
      if (height === 197 || height === 573) {
        const mapWidth = width === 320 ? 90 : 225;
        const mapTop = 6,
          mapLeft = width - mapWidth - 24,
          mapBottom = 24 + (mapWidth * stage.height) / stage.width;
        const near = (a, b) => Math.abs(a - b) < 0.01;
        for (const [prints, runs] of [
          [stock, traces],
          [overhead, blocked],
        ]) {
          for (const x of [44, 45.5, 46.2, 47.5, 48.2, 49]) {
            const tick = runs[0].findIndex((p) => p.x >= x);
            const riders = runs.map((run) => run[tick]);
            for (let local = 0; local < 6; local++) {
              const me = riders[local];
              const follow = await render({
                ...base,
                edits: prints,
                riders,
                local,
                run: true,
                seconds: tick / 60,
                aim: { x: me.x + 3.5, y: me.y + 0.9 },
              });
              const tag = [style, width, x, prints.length, local + 1].join("/");
              if (x === 46.2 && local === 0) await shot(`takeoff-${prints.length}`);
              const { positions, boxes, camera, scale, points, feet } = follow;
              const ids = positions.filter(([n]) => /^[1-6]$/.test(n));
              assert.equal(new Set(ids.map(([n]) => n)).size, 6, tag);
              for (const [i, [, a, b]] of ids.entries()) {
                assert.ok(
                  inside({ x: a - 10, y: b - 10 }) && inside({ x: a + 10, y: b + 10 }),
                  `${tag} cropped number`,
                );
                for (const [, u, v] of ids.slice(0, i))
                  assert.ok(Math.hypot(a - u, b - v) > 19, `${tag} merged numbers`);
                const badge = boxes.find(
                  (q) => q.r === 10 && q.x <= a && q.right >= a && q.y <= b && q.bottom >= b,
                );
                assert.ok(badge, `${tag} missing badge`);
                assert.ok(
                  badge.right < mapLeft || badge.y > mapBottom || badge.bottom < mapTop,
                  `${tag} badge over map`,
                );
                for (const [j, { body }] of prints.entries()) {
                  const p = points[2 + j],
                    half = (body.width * scale) / 2;
                  assert.ok(
                    badge.right < p.x - half ||
                      badge.x > p.x + half ||
                      badge.bottom < p.y - half * 0.25 ||
                      badge.y > p.y + half * 0.25,
                    `${tag} badge over spring ${j}`,
                  );
                }
              }
              assert.ok(
                feet.some(
                  (p) => near(p.x, camera[local].x) && near(p.y, camera[local].y + 0.61 * scale),
                ),
                `${tag} wrong sole`,
              );
              if (x <= 46.2)
                assert.ok(
                  follow.plates.every((f) => f > 0.52),
                  `${tag} obscured plate ${follow.plates}`,
                );
            }
          }
        }
        const riders = traces.map((run) => run[586]);
        for (const [phase, view] of [
          ["editor", {}],
          ["proof", { riders }],
          ["run", { riders, run: true }],
        ]) {
          const { boxes, scale, post, left } = await render({ ...base, ...view });
          await shot(`fender-${phase}`);
          const tag = `${style} ${width} ${phase}`;
          assert.ok(
            boxes.some(
              (b) =>
                near(b.x, post.x) &&
                near(b.y, post.y) &&
                near(b.right, post.x + scale) &&
                near(b.bottom, post.y + 5 * scale),
            ),
            `${tag} missing true fender`,
          );
          for (const b of boxes.filter((b) => b.r === 10)) {
            assert.ok(
              b.right < post.x ||
                b.x > post.x + scale ||
                b.bottom < post.y ||
                b.y > post.y + scale * 5,
              `${tag} badge over fender`,
            );
          }
          assert.ok(left, `${tag} missing left chevron`);
          if (view.run) {
            const map = boxes.find((b) => b.r === 9 && near(b.right - b.x, mapWidth + 18));
            assert.ok(
              map && (map.right < post.x || map.x > post.x + scale),
              `${tag} map over fender`,
            );
            const m = mapWidth / stage.width;
            assert.ok(
              boxes.some(
                (b) =>
                  near((b.x + b.right) / 2, map.x + 9 + 56.5 * m) &&
                  near(b.y, 15 + 15 * m) &&
                  near(b.bottom, 15 + 20 * m),
              ),
              `${tag} missing map fender`,
            );
          }
        }
        continue;
      }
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
  console.log(
    "G18d/H31d,e two styles, eight sizes, six prints, takeoff and turn across six views",
    root,
  );
} finally {
  await browser.close();
  await server.close();
}
