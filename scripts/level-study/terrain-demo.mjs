// Observe fresh Demo launches. Each page uses the real untimed room, six CPU
// choices and successive course rotation. Only the generator receives a probe.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";
import { build, preview } from "vite";
import { observePiers } from "./piers.mjs";
import { verifyTerrain } from "./terrain-geometry.mjs";

const [out, port, list, arm = "control", limit = "14400", pool = "7"] = process.argv.slice(2);
const pathTrace = process.env.DEMO_PATH === "1";
const targetTrace = process.env.DEMO_TARGET === "1";
const inlet = process.env.DEMO_INLET === "1";
const shore = process.env.DEMO_SHORE === "1";
const attribution = process.env.DEMO_CAUSE === "1";
const measureWindow = process.env.DEMO_WINDOW === "12" ? 12 : 0;
const rooms = list.split(",").map(Number),
  censor = Number(limit);
assert(
  ["control", "v6", "mirrorUpper", "compactUpper", "wideUpper", "minus120", "log72"].includes(arm),
);
assert(rooms.every((n) => Number.isInteger(n) && n >= 0 && n < 65536));
assert.equal(new Set(rooms).size, rooms.length);
assert(Number.isInteger(censor) && censor >= 14400 && !(censor % 2));
const shift = {
  offset76: 76,
  offset92: 92,
  offset116: 116,
  landing: 0,
  terrace92: 92,
  terrace116: 116,
}[arm];
const rotated = arm === "rotation" || arm === "varied";
const startX = { start75: 75, start105: 105, start165: 165 }[arm];
const sill = { sill16: 16, sill32: 32, wide16: 16, wide32: 32 }[arm];
const cap = { cap1: 1, cap4: 4, cap8: 8, cap12: 12, lip12: 12 }[arm];
const freight = arm === "freight";
const upstream = arm.startsWith("wide") ? 280 : 290;
const terrace = rotated || arm === "landing" || arm === "terrace92" || arm === "terrace116";
function distance(key) {
  const phase = `(Math.floor(${key} / 6) + ${key})`;
  if (arm === "rotation") return `[0,92,116][${phase} % 3]`;
  if (arm === "varied") return `(${phase} % 2 === 0 ? 92 : 116)`;
  return String(shift);
}
assert(
  rotated ||
    freight ||
    Number.isInteger(startX) ||
    Number.isInteger(sill) ||
    Number.isInteger(cap) ||
    Number.isInteger(shift) ||
    [
      "control",
      "center",
      "mirror",
      "near",
      "far",
      "narrow",
      "wide",
      "span730",
      "span760",
      "minus120",
      "minus60",
      "log96",
      "log192",
      "log96away",
      "log72",
      "bedlog",
      "v6",
      "mirrorUpper",
      "compactUpper",
      "wideUpper",
    ].includes(arm),
);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sha = (b) => createHash("sha256").update(b).digest("hex");
assert.equal(git("status", "--porcelain", "--", "src", "package-lock.json", "vite.config.ts"), "");
const manifest = {
  revision: git("rev-parse", "HEAD"),
  src: git("rev-parse", "HEAD:src"),
  observer: sha(readFileSync(new URL(import.meta.url))),
  piers: sha(readFileSync(new URL("./piers.mjs", import.meta.url))),
  geometryCheck: sha(readFileSync(new URL("./terrain-geometry.mjs", import.meta.url))),
  rooms,
  arm,
  censor,
  inlet,
  shore,
  attribution,
  measureWindow,
  pathTrace,
  targetTrace,
  started: new Date().toISOString(),
};
mkdirSync(out);
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 2));
function transform(source, id) {
  const patch = (needle, value) => {
    const parts = source.split(needle);
    assert.equal(parts.length, 2, needle);
    source = parts[0] + value + parts[1];
  };
  const after = (needle, value) => patch(needle, `${needle}\n${value}`);
  if (id.endsWith("/edition/cpuCourses.ts")) {
    patch(
      "hash: courseHash([seed, ...course.layout], course.switches)",
      arm === "v6"
        ? "hash: courseHash([seed, null, []], false, 0, 6)"
        : "hash: courseHash([seed, null, []])",
    );
    patch("briefing: course.briefing", 'briefing: ""');
    return source;
  }
  if (arm === "v6" && id.endsWith("/edition/party.ts"))
    patch("generation: CourseGeneration = 7", "generation: CourseGeneration = 6");
  if (id.endsWith("/edition/raceRoom.ts")) {
    patch("Math.floor(Math.random() * 65536)", "globalThis.demoRoom");
    return source;
  }
  // Preserve the complete tower and deck as a unit. The approach, terrain.mill,
  // stock staging point, ground and every CPU decision use their original rules.
  if ((shift || terrace) && id.endsWith("/edition/collapse.ts")) {
    // A wider first cap can carry a translated upper stack. Keep the first
    // wall's grip and bearing in place, so ground launches still have it.
    const offset = terrace ? `(i < size * 2 ? 0 : ${distance("seed")})` : String(shift);
    patch("col === 7 ? mill + 218 :", `col === 7 ? mill + 218 + ${offset} :`);
    if (terrace)
      patch(
        "add(kind, x, y + 54, 368, [base]);",
        "add(kind, x, y + 54, i < size * 2 ? 608 : 368, [base]);",
      );
    return source;
  }
  if (arm === "wideUpper" && id.endsWith("/edition/collapse.ts")) {
    patch("first ? tower.landingWidth : 368", "first ? tower.landingWidth : 440");
    return source;
  }
  if (id.endsWith("/edition/terrain.ts")) {
    if (arm === "mirrorUpper") patch("[0, 92, 116]", "[0, -92, -116]");
    if (arm === "compactUpper") patch("[0, 92, 116]", "[0, 68, 92]");
    if (startX) patch("x: near - 205,", `x: extended ? ${startX} : near - 205,`);
    if (arm === "minus120" || arm === "minus60")
      patch(
        "610 + ((seed * 137 + Math.floor(seed / 6)) % 7) * 30",
        `(610 + ((seed * 137 + Math.floor(seed / 6)) % 7) * 30 - ${arm === "minus120" ? 120 : 60})`,
      );
    if (arm === "bedlog")
      patch(
        "x: log - 66, width: 132, y: bank - 46, bottom: bank",
        "x: left + width / 2 - 66, width: 132, y: bank + 50, bottom: bank + 96",
      );
    if (arm === "log96" || arm === "log192" || arm === "log96away" || arm === "log72")
      patch(
        "const log = upstream ? left - 144 : creek.right + 176;",
        `const log = upstream ? left - 144 + ${arm === "log96away" ? -96 : arm === "log72" ? 72 : arm === "log96" ? 96 : 192} : creek.right + 176 - ${arm === "log96away" ? -96 : arm === "log72" ? 72 : arm === "log96" ? 96 : 192};`,
      );

    // Append a rock to the shared physical terrain list. It participates in
    // placement, contacts, drawing, line casts and the usual obstacle check.
    if (freight)
      patch(
        "] as const;\n  return { sections, creek, solids };",
        `  ...([0, 4, 5].includes(index) ? [{ kind: "rock", attachmentPoint: "Single" as const,
          rigidity: 10, x: 280, width: 60, y: bank - 16, bottom: bank }] : []),
      ] as const;
      return { sections, creek, solids };`,
      );
    if (sill || cap)
      patch(
        "] as const;\n  return { sections, creek, solids };",
        `  { kind: "rock", attachmentPoint: "Single" as const, rigidity: 10,
      x: ${cap ? 340 : upstream}, width: ${cap || 340 - upstream},
      y: bank - ${sill || (arm === "lip12" ? 10 : 0)}, bottom: bank + ${cap ? 24 : 0} },
      ] as const;
      return { sections, creek, solids };`,
      );
    if (shift || rotated) patch("x: mill + offset,", `x: mill + offset + ${distance("round")},`);
    const width = { narrow: 610, wide: 790, span730: 730, span760: 760 }[arm];
    if (width) patch("610 + ((seed * 137 + Math.floor(seed / 6)) % 7) * 30", String(width));
    if (arm === "near" || arm === "far")
      patch(
        "upstream ? left - 144 : creek.right + 176",
        arm === "near"
          ? "upstream ? left - 112 : creek.right + 142"
          : "upstream ? left - 176 : creek.right + 210",
      );
    if (arm === "center" || arm === "mirror")
      patch(
        "x: mill + offset,",
        arm === "mirror"
          ? "x: mill + 436 - width - offset,"
          : `
        x: mill + offset + 218 - biome.profiles[index].at(-1)![0] - biome.profiles[index].at(-1)![2] / 2,`,
      );
    return source;
  }
  // Optional diagnostic. Observe the branch that rejected the actual request.
  // A competing claim alone does not prove it reached the word check.
  if (attribution && id.endsWith("/edition/river.ts")) {
    const boundary =
      "let best: Point | undefined;\n    let distance = Infinity;\n    for (const x of xs)";
    patch(
      boundary,
      `if (globalThis.demoAttempt && rooted && idea.w >= 320) {
        (globalThis.demoAttempt.tests ??= []).push({
          target, w, h, below, layer, cable, bases, blocked,
          bodies: racers.map(r=>r.finished ? null : r.body.translation()),
          bounds: [left,right,top,bottom]
        });
      }
      ${boundary}`,
    );
    after(
      "const alternate = nearestCrossing(idea, behind, pos, shared, racer.layer);",
      `if(globalThis.demoAttempt)globalThis.demoAttempt.options = [spot, alternate];`,
    );
    for (const [guard, reason] of [
      ["if (!idea)", '"unrecognized"'],
      ["if (idea.fixed && idea.climbPath && !planted(racer, pos))", '"not planted"'],
      ["else if (idea.fixed && idea.climbPath)", '"no reachable route"'],
      [
        "if (!spot || !words.claim(seat, creationWords(idea, phrase)))",
        'spot ? "word claim rejected" : "no legal placement"',
      ],
    ])
      patch(
        `${guard} return false;`,
        `${guard} {
          if (globalThis.demoAttempt) globalThis.demoAttempt.reason=${reason};
          return false;
        }`,
      );
  }
  if (id.endsWith("/edition/river.ts")) {
    after(
      "const underfoot = hit?.collider.parent()?.handle;",
      `
      const log=terrain.path?.solids.find(s=>s.kind==="log");
      const hitPos=hit?.collider.translation();
      if(log && hitPos && Math.abs(hitPos.x-(log.x+log.width/2))<0.1 &&
          Math.abs(hitPos.y-(log.y+log.bottom)/2)<0.1){
        const runner=racers.find(other=>other.body===hero);
        if(runner){
          const record=runner.logSupport??={first:raceTick,last:raceTick,ticks:0,startX:p.x,endX:p.x};
          record.last=raceTick;record.ticks++;record.endX=p.x;
        }
      }
    `,
    );
  }
  if (shore && id.endsWith("/edition/river.ts")) {
    // travel() sees real grounding and the pre-integration body center. A
    // post-step position alone cannot establish whether a water tool fired.
    const walkEnd = "(terrain.path?.solids.find(s=>s.x===terrain.near&&s.bottom>bank)?.width??0)";
    after(
      "function travel(r: Racer, seat: number, direction: number, grounded: boolean) {",
      "const wasCredited=r.assists.size;",
    );
    for (const role of ["surf", "ferry"]) {
      after(
        `if (use("${role}")) {`,
        `
      if(x>terrain.near&&x<=terrain.near+Math.max(${walkEnd},${measureWindow}))
        (r.bankUse??=[]).push([raceTick,x,y,grounded,"${role}",wasCredited,r.assists.size]);`,
      );
    }
  }
  if (inlet && id.endsWith("/edition/river.ts")) {
    // Read the exact ray already used by drive, plus the solver's touching
    // colliders. A capsule can be in contact while the vertical ray misses.
    after(
      "const underfoot = hit?.collider.parent()?.handle;",
      `
      if (raceTick && racers.length && Math.abs(p.x-terrain.near)<60 &&
          (raceTick < 1200 || raceTick % 600 === 0)) {
        const runner=racers.find(other=>other.body===hero);
        if (runner) {
          const bodies=[];
          world.contactPairsWith(courier, other=>{
            const key=other.parent()?.handle;
            const item=buildsBySeat.flat().find(piece=>piece.body.handle===key);
            const center=other.translation();
            bodies.push([item?.name??null,center.x,center.y,item?.w,item?.h]);
          });
          (runner.inlet??=[]).push([raceTick,p.x,p.y,v.x,v.y,grace,direction,jump,hit?.timeOfImpact??null,bodies]);
        }
      }`,
    );
  }
  if (!id.endsWith("/edition/party.ts")) return observePiers(source, id);
  if (attribution) {
    after(
      "const count = own.length;",
      `globalThis.demoAttempt = draft.observation.attempt = {
        position: runner.body.translation(), velocity: runner.body.linvel(), layer: runner.layer,
        conflicts: scene.words.conflicts(draft.words),
      };`,
    );
    after(
      "if (own.length === count) failed[s.i].add(draft.phrase);",
      `if (own.length > count) globalThis.demoAttempt.itemKey = own[count].useKey;
      else globalThis.demoAttempt.reason ??= "unknown";
      globalThis.demoAttempt = undefined;`,
    );
  }
  after(
    'const chalkClaim = creationWords(crossingPiece("climbing chalk")!);',
    `
    function traceDemo(){
      const {terrain}=scene, {near,far,mill,base,path}=terrain;
      const walkEnd=near+(path.solids.find(s=>s.x===near&&s.bottom>bank)?.width??0);
      const {left,right}=path.creek;
      scene.racers.forEach((r,i)=>{
        if(seats[i].finish!==null)return;
        const p=r.body.translation();
        const t = r.trace ??= {route:[], actions:{}, waterTicks:[0,0], typing:0, chalk:0};
        if(${targetTrace} && ticks%12===0)
          (t.targets??=[]).push([ticks,p.x,p.y,r.layer,r.cpuObservedTarget??null,
            r.mode?.kind??null,r.grace,r.body.linvel().x,r.body.linvel().y]);
        if(${pathTrace} && ticks%30===0)
          (t.path??=[]).push([ticks,p.x,p.y,r.layer,r.grace,r.mode?.kind??null,
            r.mode?.item?.name??null,r.activeTool??null,r.assists.size]);
        if(r.typing)t.typing++;
        if(r.sprint)t.sprint=(t.sprint??0)+1;
        if(${shore} && p.x>=near && !t.arrival)
          t.arrival=[ticks,p.x,p.y,r.grace,r.body.linvel().x,r.body.linvel().y];
        if(${shore} && walkEnd>near){
          if(p.x>=walkEnd && !t.walkOff)t.walkOff=[ticks,p.x,p.y,r.grace,r.body.linvel().x,r.body.linvel().y];
          if(p.x>near && p.x<=walkEnd && p.y>bank-40)
            (t.overhang??=[]).push([ticks,p.x,p.y,r.grace,r.activeTool,r.assists.size]);
        }
        if(p.x>=near)t.nearTick??=ticks;
        if(p.x>=far)t.farTick??=ticks;
        if(p.x>=left)t.creekTick??=ticks;
        if(p.x>=right)t.bankTick??=ticks;
        if(p.x>=mill+270)t.millTick??=ticks;
        if(p.x>=far && !t.firstDry && r.rested===bank && scene.launchReady(r,p))
          t.firstDry=[ticks,p.x];
        if(p.x>=right && !t.secondDry && r.rested===bank && scene.launchReady(r,p))
          t.secondDry=[ticks,p.x];
        if(r.mode?.kind==="Climb" && r.mode.item.climbPath==="cable"){
          const item=r.mode.item, progress=r.mode.progress;
          if(!r.cableObservation || r.cableObservation.item!==item){
            const entry=[ticks,item.name,item.creator??null,progress,progress,p.x,p.x,0,0,0];
            (t.cables??=[]).push(entry);r.cableObservation={item,entry};
          }
          const e=r.cableObservation.entry;
          if(progress>e[4])e[7]++;
          if(progress<e[4])e[8]++;
          if(p.x!==e[6])e[9]+=p.x-e[6];
          e[4]=progress;e[6]=p.x;
        }else r.cableObservation=null;
        for(const piece of [r.standing,r.mode?.item]){
          if(!piece)continue;
          const used=t.supports??=[];
          let link=used.find(a=>a[0]===piece.name && a[1]===(piece.creator??null));
          if(!link){link=[piece.name,piece.creator??null,ticks,0,p.x,p.x];used.push(link);}
          link[3]++;link[5]=p.x;
        }
        if(p.y+24>=water){
          if(p.x>=near&&p.x<=far)t.waterTicks[0]++;
          if(p.x>=left&&p.x<=right)t.waterTicks[1]++;
        }
        if(r.assists.size>=3)t.third??=ticks;
        if(r.chalk&&!t.touch){
          const b=r.chalk.item.body.translation();
          t.touch=[ticks,p.x,p.y,b.x,b.y,r.chalk.item.creator??null,r.chalk.doses,r.layer];
        }
        const active=r.tether??r.rising;
        if(active&&active!==r.observedActive){
          const item=r.tether?.tool??r.rising?.item;
          if(item.climbingChalk){
            if(!r.usedPickups.has(item)||(r.chalk?.doses??0)!==5-t.chalk)throw Error("unfunded");
            t.chalk++;
          }
          t.route.push([ticks,p.x,p.y,item.name,item.creator??null,item.climbingChalk?"chalk":r.tether?"line":r.rising.tool]);
        }
        r.observedActive=active;
        for(const key of [r.mode?.item?.name,r.activeTool,r.standing?.name])
          if(key)t.actions[key]=(t.actions[key]??0)+1;
        if(ticks%600===0)(t.samples??=[]).push([ticks,p.x,p.y,r.layer,r.assists.size,t.chalk]);
      });
    }
    function reportDemo(censored){
      if(!demo || buildSeconds!==0 || raceSeconds!==Infinity || !shareItems || rematches || seats.some(s=>s.control!=="CPU"))throw Error("wrong room");
      const {terrain}=scene;
      const finishes=seats.map(s=>s.finish);
      globalThis.emitRace({
        room:roomSeed,profile:terrain.seed,hash:new URL(opening).hash,turn:maker+1,wpm:speeds,ticks,openingState:scene.openingState,
        shore:${shore}?{near:terrain.near,far:terrain.far,
          walkEnd:terrain.near+(terrain.path.solids.find(s=>s.x===terrain.near&&s.bottom>bank)?.width??0)}:undefined,
        draws:scene.draws,censored,
        racers:scene.racers.map((r,i)=>({
          ...r.trace, finish:seats[i].finish,
          inlet:r.inlet,
          bankUse:r.bankUse,logSupport:r.logSupport,
          built:scene.buildsBySeat[i].map(p=>p.name),
          used:scene.buildsBySeat[i].filter(p=>r.assists.has(p.useKey)).map(p=>p.name),
          assists:r.assists.size,at:r.finished?null:[r.body.translation().x,r.body.translation().y],
        })),
      });
    }
  `,
  );
  after(
    "scene.startRace();\n    for (const prop of scene.props) playInstrument(prop);",
    `scene.draws=[];
    (${verifyTerrain.toString()})(scene.terrain,scene.terrain.seed,${JSON.stringify(arm)});
    scene.openingState={props:scene.props.length,parcel:!!scene.parcel,
      switch:scene.requireSwitch,snacks:scene.snackGoal,
      builds:scene.buildsBySeat.map(a=>a.length)};
    if(scene.openingState.props || scene.openingState.parcel || scene.openingState.switch ||
      scene.openingState.snacks || scene.openingState.builds.some(Boolean))throw Error("nonempty opening");`,
  );
  if (targetTrace)
    after(
      "s.direction = direction;",
      `const observed=scene.racers[s.i].trace;
    if(observed){
      const state=[direction,move.jump,down,move.use,move.take,cpuTyping];
      const key=JSON.stringify(state);
      if(key!==scene.racers[s.i].observedControlKey){
        (observed.controls??=[]).push([ticks,...state]);
        scene.racers[s.i].observedControlKey=key;
      }
    }`,
    );
  if (targetTrace)
    after(
      "const { target, device, goal, aim, route } = cpuTarget(s.i);",
      "r.cpuObservedTarget=[goal.x,goal.y,aim,route];",
    );
  after(
    'receive(s.i, ["buildCrossing", turn(), draft.phrase]);',
    `Object.assign(draft.observation,{submitted:ticks,accepted:own.length>count});
    if(${shore} && own.length>count){
      const item=own[count],pos=item.body.translation();
      draft.observation.placed={name:item.name,x:pos.x,y:pos.y,w:item.w,h:item.h,fixed:item.fixed};
      if(item.fixed && pos.x-item.w/2<scene.terrain.far)
        draft.observation.pressure=scene.racers.map(q=>{const p=q.body.translation();return [p.x,p.y,q.grace];});
    }`,
  );
  after(
    "drafts[s.i] = { phrase, words, due: ticks + Math.ceil(timing.seconds / scene.dt) };",
    `
    const entry={seat:s.i,phrase,tick:ticks,x:p.x,y:p.y,layer:runner.layer,due:drafts[s.i].due,corrections:timing.corrections};
    drafts[s.i].observation=entry;scene.draws.push(entry);
  `,
  );
  patch(
    "\n    ticks++;\n    scene.racers.forEach",
    "\n    ticks++;\n    traceDemo();\n    scene.racers.forEach",
  );
  after("showCourse(maker);", "reportDemo(false);");
  patch("const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));", "const dt = 1/60;");
  patch("}, 4000);", "}, 1);");
  // A rendered frame can straddle the observation boundary. Stop after
  // the exact 120 Hz step. A natural last finish still reaches endRound.
  after(
    "tick(room ? masks : undefined);",
    `
    if(demo && ticks===${censor} && !scene.racers.every(r=>r.finished)){
      reportDemo(true);return;
    }`,
  );
  patch(
    "const density = frameWorld();",
    `
    if(demo){
      if(phase==="race"||phase==="ready")queueMicrotask(()=>frame(performance.now()));
      else if(!(phase==="result"&&maker===5))setTimeout(()=>frame(performance.now()),1);
      return;
    }
    const density = frameWorld();`,
  );
  return observePiers(source, id);
}
function verify(rows, room) {
  assert(rows.length && rows.length <= 6);
  for (const [i, r] of rows.entries()) {
    assert.equal(r.room, room);
    assert.equal(r.turn, i + 1);
    assert.equal(r.profile, room * 6 + i);
    assert.deepEqual(r.openingState, {
      props: 0,
      parcel: false,
      switch: false,
      snacks: 0,
      builds: [0, 0, 0, 0, 0, 0],
    });
    assert.equal(r.racers.length, 6);
    if (r.censored) {
      assert.equal(r.ticks, censor);
      assert.equal(i + 1, rows.length);
    }
    for (const p of r.racers) {
      if (p.finish === null) assert(r.censored);
      else assert(p.finish <= r.ticks && p.assists >= 3);
    }
  }
  assert(rows.length === 6 || rows.at(-1).censored);
}
const config = {
  build: { outDir: `test-results/initial/${port}`, emptyOutDir: true },
  logLevel: "error",
};
await build({ ...config, plugins: [{ name: "observe-terrain-only", enforce: "pre", transform }] });
const server = await preview({
  ...config,
  preview: { host: "127.0.0.1", port: Number(port), strictPort: true },
});
const browser = await chromium.launch();
const record = (data) =>
  appendFileSync(
    join(out, "events.jsonl"),
    `${JSON.stringify({ at: new Date().toISOString(), ...data })}\n`,
    { flush: true },
  );
async function run(room) {
  const page = await browser.newPage();
  const rows = [];
  let timer;
  try {
    let finish, fail;
    const done = new Promise((resolve, reject) => {
      finish = resolve;
      fail = reject;
    });
    page.on("pageerror", fail);
    page.on("crash", () => fail(Error("crash")));
    await page.exposeFunction("emitRace", (row) => {
      rows.push(row);
      if (row.censored || rows.length === 6) finish();
    });
    await page.addInitScript((seed) => (globalThis.demoRoom = seed), room);
    await page.goto(server.resolvedUrls.local[0]);
    await page.click("#demo");
    timer = setTimeout(
      () => fail(Error(`observer timeout ${room}`)),
      Number(process.env.DEMO_TIMEOUT ?? 120000),
    );
    await done;
    verify(rows, room);
    const bytes = gzipSync(JSON.stringify({ room, arm, rows }));
    writeFileSync(join(out, `${room}.json.gz`), bytes, { flag: "wx" });
    const trace = { room, sha256: sha(bytes), races: rows.length, censored: rows.at(-1).censored };
    record(trace);
    console.log(JSON.stringify(trace));
  } finally {
    clearTimeout(timer);
    await page.close();
  }
}
try {
  let index = 0;
  await Promise.all(
    Array.from({ length: Math.min(rooms.length, Number(pool)) }, async () => {
      while (index < rooms.length) await run(rooms[index++]);
    }),
  );
  record({ complete: true, rooms: rooms.length });
} finally {
  await browser.close();
  await server.close();
}
