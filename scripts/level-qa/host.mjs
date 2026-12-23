// #3. Build-only observers and a deterministic packet wire. The game handles every
// control, word, batch, collision, finish, point and reset. No state setters.
import { build, preview } from "vite";

// Match the study host. Vite initializes before Playwright.

import { chromium } from "playwright";

// Load the study bindings after both browser dependencies.

import assert from "node:assert/strict";
import { openings } from "../level-study/instrument.mjs";

function transform(source, id) {
  function patch(marker, replacement) {
    const parts = source.split(marker);
    assert.equal(parts.length, 2, "Expected one " + marker + " in " + id);
    source = parts[0] + replacement + parts[1];
  }
  function after(marker, extra) {
    patch(marker, marker + "\n" + extra);
  }
  if (id.endsWith("/edition/raceRoom.ts")) {
    after(
      "function send(packet: unknown[]) {",
      "globalThis.qa.wire.push(structuredClone(packet));",
    );
    after(
      "let seed = 0;",
      `
   globalThis.qa.join=(settings)=>{
     seed=Math.floor(settings.profile/6);
     seat=settings.seat;
     launch(settings.humans,{building:0,race:settings.seconds,shareItems:true});
   };
   globalThis.qa.receive=receive;
   `,
    );
    return source;
  }
  if (!id.endsWith("/edition/party.ts")) return;
  source = source
    .replaceAll("performance.now()", "globalThis.qa.now")
    .replaceAll("requestAnimationFrame(frame)", "void 0");
  source =
    'import {millGrips as queryGrips, nearerPier as querySide} from "./airspace";\n' + source;
  const route = "millRoutes[i]";
  const profile = source.includes("profile = courseProfile(") ? "courseProfile(" : "((roomSeed";
  patch("profile = " + profile, "profile = globalThis.qa.test?.profile ?? " + profile);
  patch(
    "startSharedCourse(cpuCourse(maker, rematches, scene.terrain.seed).hash);",
    "startSharedCourse(cpuCourse(globalThis.qa.test.profile%6,rematches,scene.terrain.seed).hash);",
  );
  patch("if (demo && maker < 5) {", "if (demo && maker < 5 && !globalThis.qa) {");
  patch(
    "for (const options of buildPriorities(scene, s.i, route, offset === 0))",
    `
   const openingWord=${JSON.stringify(openings)}[qa.test.block?(13-s.i-maker)%6:(s.i+maker)%6];
   if(!own.length && choose([openingWord]))continue;
   for (const options of buildPriorities(scene, s.i, route, offset === 0))`,
  );
  patch(
    "if (choose(options)) break;",
    `{
   const first=qa.test.kits?.[maker]?.[s.i];
   if(first&&options.includes(first)&&choose([first]))break;
   if(choose(options))break;
 }`,
  );
  after(
    "drafts[s.i] = { phrase, words, due: ticks + Math.ceil(timing.seconds / scene.dt) };",
    "qa.draws.push([maker,ticks,s.i,phrase,drafts[s.i].due,own.length,recovery??null]);",
  );
  after(
    'receive(s.i, ["buildCrossing", turn(), draft.phrase]);',
    "qa.replies.push([maker,ticks,s.i,draft.phrase,count,own.length]);",
  );
  patch(
    "        return move;",
    `
   qa.moves[s.i]=(direction<0?1:direction>0?2:0)+(up?4:0)+(down?8:0)+(use?16:0)+(take?32:0)+(nextCargo?64:0)+(nextDevice?128:0)+(racer.typing?256:0);
   return move;`,
  );
  after("if (!sandbox && r.finished) seats[i].finish ??= ticks;\n    });", "snap();");
  after("scene.startRace();\n    for (const prop of scene.props) playInstrument(prop);", "snap();");
  after(
    'phase = "result";\n    crossingForm.hidden = true;',
    "qa.beforeResult=seats.map(s=>s.finish);",
  );
  patch(
    "seats.forEach((s, i) => (s.finish = value[i]));",
    "qa.beforeAssignment=seats.map(s=>s.finish);seats.forEach((s, i) => (s.finish = value[i]));",
  );
  patch("const density = frameWorld();", "if(!qa.paint)return;const density=frameWorld();");
  after(
    "let last = globalThis.qa.now;",
    `
   const qa=globalThis.qa;
   qa.frame=frame;qa.paintOnce=()=>{qa.paint=true;frame(qa.now);qa.paint=false};
   qa.summitChecks=()=>summitChecked.slice();
   qa.state=()=>({phase,maker,ticks,totals:seats.map(s=>s.score),goal:goalText.textContent,
     hash:opening&&new URL(opening).hash,hidden:goalBar.hidden,info:status.textContent});
   qa.open=()=>{
     if(phase==="build"&&room.seat===maker){
       const hash=cpuCourse(qa.test.profile%6,rematches,scene.terrain.seed).hash;
       if(!loadLayout(hash))throw Error("Course load failed");
       go.click();
     }
   }
   function snap(){
     if(qa.test.focus!==undefined&&qa.test.maker===maker){
       const i=qa.test.focus,r=scene.racers[i];
       if(r.rested<=scene.terrain.base){
         const hint=recoveryHint(i)??null;
         if(!qa.summit||qa.summit.at(-1)?.[1]!==hint)(qa.summit??=[]).push([ticks,hint]);
       }
     }
     qa.trace.push(scene.racers.map((r,i)=>{
       const p=r.body.translation(), route=${route};
       return [route?.side??null,route?.phase??null,r.layer,p.x,p.y,r.chalk?.doses??0,
         [...r.tools].map(([k,v])=>[k,v.name,v.useKey,v.creator]), [...r.assists], seats[i].finish,
         r.rested, r.rising?.item.name??r.tether?.tool.name??null, r.rising?.x??null, r.rising?.hook.y??null,
         ticks?qa.moves[i]:0, r.descending??false, scene.launchReady(r,p), scene.buildsBySeat[i].map(v=>v.name),
         route?.key??null, r.momentum, r.activeTool??null, r.rig?.name??null,
         r.tether?.tool.creator??r.rising?.item?.creator??null,
         route.recovering,route.jumpedFrom,route.direction,route.steps,
         [...route.attempts].map(([v,n])=>[v.name,v.creator,n])];
     }));
   }
   qa.geometry=()=>{
     const grips=queryGrips(scene.terrain,scene.racers[0].rested);
     return {grips,bank:queryGrips(scene.terrain,bank),
       mid:[2978,2979,2985,2986].map(x=>[x,querySide(grips,x),querySide(grips,x,"left")])};
   };
   qa.now=1000;
   qa.booted=true;
 `,
  );
  return source;
}

export async function server(port = 4553, observer) {
  const config = {
    build: { outDir: "test-results/level-qa/" + port, emptyOutDir: true },
    logLevel: "error",
  };
  await build({
    ...config,
    plugins: [
      { name: "level-qa", enforce: "pre", transform },
      ...(observer ? [{ name: "level-qa2", enforce: "pre", transform: observer }] : []),
    ],
  });
  const site = await preview({ ...config, preview: { port, strictPort: true, host: "127.0.0.1" } });
  const browser = await chromium.launch();
  const url = site.resolvedUrls.local[0];
  async function open(task, driver, options = {}) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
    page.on("pageerror", (e) => console.error(e));
    await page.addInitScript(() => {
      window.qa = { now: 1000, wire: [], draws: [], replies: [], trace: [], moves: [] };
    });
    await page.goto(url + "?online" + (task.portrait ? "&portrait" : ""));
    await page.waitForFunction(() => window.qa?.booted);
    if (task.humans.length > 1) {
      await page.evaluate(() => {
        const f = document.createElement("iframe");
        f.src = location.href;
        f.style = "position:absolute;left:110vw;top:0;width:1440px;height:900px";
        f.id = "peer";
        document.body.append(f);
      });
      await page.waitForFunction(() => document.querySelector("#peer").contentWindow.qa?.booted);
    }
    await page.evaluate(driver, task);
    return page;
  }
  return {
    open,
    close: async () => {
      await browser.close();
      await site.close();
    },
  };
}
