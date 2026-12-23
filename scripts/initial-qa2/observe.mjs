import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

// Keep path resolution after the archive reader.

import { join } from "node:path";
import { chromium } from "playwright";
import { build, preview } from "vite";

const [out, roomArg = "48116", focusArg = "4"] = process.argv.slice(2);
const room = +roomArg,
  focus = +focusArg;
mkdirSync(out, { recursive: true });
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const logs = {
  src: git("rev-parse", "HEAD:src"),
  revision: git("rev-parse", "HEAD"),
  room,
  focus,
  errors: [],
  completed: [],
};
const save = () => writeFileSync(join(out, room + ".json.gz"), gzipSync(JSON.stringify(logs)));
function observe(source, id) {
  const after = (key, extra) => {
    assert.equal(source.split(key).length, 2, key);
    source = source.replace(key, key + "\n" + extra);
  };
  if (id.endsWith("/edition/river.ts")) {
    after(
      "const underfoot = hit?.collider.parent()?.handle;",
      `
    if(terrain.seed===${room * 6 + focus}&&raceTick&&Math.abs(p.x-terrain.near)<50&&(raceTick<1600||raceTick%600===0)){
      const who=racers.find(q=>q.body===hero);
      if(who){
        const contacts=[];
        world.contactPairsWith(courier,other=>{
          const item=buildsBySeat.flat().find(a=>a.body.handle===other.parent()?.handle);
          world.contactPair(courier,other,m=>{
             const pt=other.translation(),size=other.halfExtents?.();
             contacts.push([item?.name??null,pt.x,pt.y,size?.x,size?.y,m.numContacts(),m.numSolverContacts(),m.normal().x,m.normal().y]);
          });
        });
        (who.qa??=[]).push([raceTick,p.x,p.y,v.x,v.y,grace,direction,jump,hit?.timeOfImpact??null,contacts]);
      }
    }`,
    );
    return source;
  }
  if (!id.endsWith("/edition/party.ts")) return;
  after(
    "scene.startRace();\n    for (const prop of scene.props) playInstrument(prop);",
    `
    if(!demo||buildSeconds!==0||raceSeconds!==Infinity||!shareItems||rematches||seats.some(s=>s.control!=='CPU'))throw Error("wrong Demo");
    scene.qa={generation:scene.terrain.generation,solids:scene.terrain.path.solids,maker,room:roomSeed,profile:scene.terrain.seed,hash:new URL(opening).hash,wpm:speeds,start:scene.racers.map(q=>[q.body.translation(),q.body.linvel()]),accepted:[]};
   `,
  );
  after(
    'receive(s.i, ["buildCrossing", turn(), draft.phrase]);',
    `
   if(own.length>count){
     const item=own[count];
     const placed={tick:ticks,name:item.name,owner:s.i,w:item.w,h:item.h,at:item.body.translation()};
     if(item.fixed&&placed.at.x<scene.terrain.far)placed.positions=scene.racers.map(q=>[q.body.translation(),q.grace]);
     scene.qa.accepted.push(placed)
   }`,
  );
  after(
    "showCourse(maker);",
    `
   globalThis.resultDemo({...scene.qa,held:scene.racers.map(q=>[...q.assists]),finish:seats.map(s=>s.finish),totals:seats.map(s=>s.score),scores:raceScores(maker,seats.map(s=>s.finish)),ticks,completed:true});
 `,
  );
  after(
    "    ticks++;\n    scene.racers.forEach((r, i) => {\n      releaseChalk(scene, i, millRoutes[i]);",
    `
   if(maker===${focus}&&r.standing?.name==="fixed plank"){
     const a=scene.qa.stood??=[];
     if(!a[i])a[i]=[ticks,r.standing.creator,r.standing.useKey,[...r.assists]];
   }
   if(i===0&&maker===${focus}&&[1200,5400,14400].includes(ticks)){
     globalThis.resultDemo({...scene.qa,ticks,active:true,finish:seats.map(s=>s.finish),priorTotals:seats.map(s=>s.score),
       observations:scene.racers.map(q=>q.qa??[]),held:scene.racers.map(q=>[...q.assists])});
   }`,
  );
  return source;
}
const config = {
  logLevel: "error",
  build: { outDir: "test-results/demo-inlet", emptyOutDir: true },
};
await build({
  ...config,
  plugins: [{ name: "observe-river", enforce: "pre", transform: observe }],
});
const srv = await preview({
  ...config,
  preview: { port: 4555, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1250, height: 740 },
  });
  let finish, fail;
  const done = new Promise((ok, bad) => {
    finish = ok;
    fail = bad;
  });
  page.on("pageerror", (e) => {
    logs.errors.push(e.message);
    save();
    fail(e);
  });
  await page.exposeFunction("resultDemo", (r) => {
    if (r.completed) logs.completed.push(r);
    else logs.observed = r;
    save();
    console.log(r.maker, r.ticks, r.finish);
    if ((r.active && r.ticks >= 14400) || (r.maker === 5 && r.completed)) finish();
  });
  await page.goto(srv.resolvedUrls.local[0]);
  await page.waitForSelector("#demo");
  assert.match(await page.innerText("#devPanel summary"), /Timers off/);
  await page.evaluate((seed) => {
    const old = Math.random;
    Math.random = () => {
      Math.random = old;
      return seed / 65536;
    };
    document.querySelector("#demo").click();
    if (Math.random !== old) throw Error("Missing seed draw");
  }, room);
  await done;
  logs.lastClock = await page.innerText("time");
  logs.cards = await page.locator("section article").allInnerTexts();
  save();
  if (logs.observed?.ticks === 14400) await page.screenshot({ path: join(out, room + ".png") });
} finally {
  await browser.close();
  await srv.close();
}
