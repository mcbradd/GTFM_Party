// Focused display and grip fixture only. Never start or modify Demo.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { build, preview } from "vite";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const revision = git("rev-parse", "HEAD"),
  src = git("rev-parse", "HEAD:src");
assert.equal(git("status", "--porcelain", "--", "src"), "");
const port = 5560;
const config = {
  build: { outDir: "test-results/wall-fixture", emptyOutDir: true },
  logLevel: "error",
};
function transform(source, id) {
  if (!id.endsWith("/edition/party.ts")) return;
  const marker = "let last = performance.now();";
  assert.equal(source.split(marker).length, 2);
  return source.replace(
    marker,
    `${marker}
 globalThis.wallTest=({profile,generation,x,bankStart})=>{
   if(room.live||demo)throw Error("Fixture must run separately from Demo");
   const previous=scene, prior=phase;
   scene=courseRiver(profile,generation);
   try{
    scene.lineUp();
    scene.startRace();
    phase="race";
    const r=scene.racers[0];
    const inputs=scene.racers.map(()=>({direction:0,jump:false,down:false,
       dropPressed:false,use:false,take:false,nextCargo:false,nextDevice:false}));
    // Seed only the initial pose. The capsule must actually settle and
    // the normal item claim, pickup and press must authorize the climb.
    const surface=bankStart?bank:scene.terrain.shelves.find(p=>p.kind==="viaduct").y;
    r.body.setTranslation({x,y:surface-27},true);
    for(let t=0;t<40;t++)scene.race(inputs);
    if(!scene.buildCrossing(0,"climbing harness",true))throw Error("Missing harness");
    scene.race(inputs);
    const p=r.body.translation(), tool=r.rig;
    if(!tool||r.rested!==surface||!scene.launchReady(r,p)||r.assists.size)
      throw Error("Setup failed "+JSON.stringify([profile,x,surface,p,r.rested,tool?.name]));
    const hook=anchor(scene.terrain,p,0);
    const legal=!!hook&&Math.abs(hook.x-p.x)<32&&hasGrip(scene.terrain,p,hook);
    onlineGoal(0,scene.raceDevices(0));
    const goal=goalText.textContent;
    inputs[0].jump=true;
    scene.race(inputs);
    inputs[0].jump=false;
    const rise=r.rising?.tool??null;
    let highest=r.body.translation().y;
    for(let t=0;t<245;t++){
      scene.race(inputs);
      highest=Math.min(highest,r.body.translation().y);
    }
    return {profile,generation,shift:scene.terrain.upperOffset,x,bankStart,surface,goal,legal,
      hook,rise,highest,rested:r.rested,ready:scene.launchReady(r,r.body.translation()),
      retained:r.rig===tool,uses:[...r.assists]};
   }finally{scene.dispose();scene=previous;phase=prior;}
 };
 `,
  );
}
await build({ ...config, plugins: [{ name: "wall-test", enforce: "pre", transform }] });
const site = await preview({ ...config, preview: { host: "127.0.0.1", port, strictPort: true } });
const browser = await chromium.launch();
const rows = [];
try {
  const p = await browser.newPage();
  p.on("pageerror", console.error);
  await p.goto(`${site.resolvedUrls.local[0]}?online`);
  await p.waitForFunction(() => globalThis.wallTest !== undefined);
  for (const [profile, d] of [0, 92, 116].entries()) {
    const left = 2846 + d,
      right = 3110 + d;
    const positions = [
      ...new Set([
        left - 15,
        left - 14,
        left,
        left + 14,
        left + 15,
        2978 + d,
        3110,
        right - 15,
        right - 14,
        right,
        right + 14,
        right + 15,
      ]),
    ];
    for (const x of positions) {
      const r = await p.evaluate((data) => globalThis.wallTest(data), {
        profile,
        generation: 7,
        x,
        bankStart: false,
      });
      rows.push(r);
      const expected = Math.min(Math.abs(left - x), Math.abs(right - x)) <= 14;
      assert.equal(r.shift, d);
      assert.equal(r.legal, expected);
      assert.equal(r.ready, true);
      assert.equal(r.rise, expected ? "climb" : null);
      assert.equal(r.retained, !expected);
      assert.equal(r.rested, expected ? -376 : -1);
      assert.deepEqual(r.uses, expected ? ["climbing harness"] : []);
      if (!d) continue;
      const direction = r.goal.match(/([←→]) (\d+) · Mill/);
      if (expected) {
        assert.match(r.goal, /Stop \+ ↑ Climb/);
        assert(!direction, r.goal);
      } else {
        assert(direction, r.goal);
        const at = x + Number(direction[2]) * (direction[1] === "←" ? -1 : 1);
        assert(at === left || at === right, r.goal);
        assert(!r.goal.includes("↑ Climb"), r.goal);
      }
    }
    // Where the wall has not moved, require the original display and action.
    for (const bankStart of [true, false]) {
      if (!bankStart && d) continue;
      const results = [];
      for (const generation of [6, 7]) {
        const r = await p.evaluate((data) => globalThis.wallTest(data), {
          profile,
          generation,
          x: 3110,
          bankStart,
        });
        rows.push(r);
        results.push([r.goal, r.rise, r.retained, r.rested, r.uses]);
      }
      assert.deepEqual(...results);
      assert.equal(results[0][1], "climb");
    }
  }
  console.log("Wall cases passed", rows.length, revision);
} finally {
  mkdirSync("test-results", { recursive: true });
  writeFileSync(
    `test-results/wall-${revision.slice(0, 7)}.json`,
    JSON.stringify({ revision, src, rows }, null, 2),
  );
  await browser.close();
  await site.close();
}
