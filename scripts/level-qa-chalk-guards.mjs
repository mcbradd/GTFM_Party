// Six active CPUs, no race timer. Keep the observation out of the shipped
// bundle. The two explicit input stress cases never enter panel comparisons.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { observeApproach } from "./level-study/approach.mjs";
import { startBrowser } from "./level-study/instrument.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const rev = git("rev-parse", "HEAD");
const tree = git("rev-parse", "HEAD:src");
assert.equal(
  git(
    "status",
    "--porcelain",
    "--",
    "src",
    "scripts/level-study",
    "package-lock.json",
    "vite.config.ts",
  ),
  "",
);
const out = `test-results/chalk-guards-${rev.slice(0, 7)}.json`;
mkdirSync("test-results", { recursive: true });
function observe(source, id) {
  const before = (marker, code) => {
    assert.equal(source.split(marker).length, 2, marker);
    source = source.replace(marker, () => code + "\n" + marker);
  };
  if (id.endsWith("/edition/cpuCourses.ts")) {
    // Only the maker layout helper, never the discovery CPU steering.
    source = observeApproach(source, id);
    const key = 'onBank(coursePiece("stone").name,site.stone)';
    assert.equal(source.split(key).length, 2);
    return source.replace(key, "onBank(coursePiece(site.blocker).name,site.stone)");
  }
  if (id.endsWith("/edition/raceRoom.ts")) {
    before(
      "const settings = panel.read();",
      `
      if(globalThis.study.private)document.querySelector("#itemSharing").value="creator";
    `,
    );
    return source;
  }
  if (!id.endsWith("/edition/party.ts")) return;
  before(
    "if (!loadLayout(hash)) {",
    `if(!loadLayout(hash,true)) throw Error("Invalid layout "+hash);`,
  );
  before(
    "scene.startRace();\n    for (const prop of scene.props) playInstrument(prop);",
    `
    if(globalThis.study.profile===271325){
      const item=coursePiece("umbrella");
      const log=scene.terrain.path.solids.find(s=>s.kind==="log");
      scene.edge=[log.x+log.width,...[3080,3090].map(x=>scene.fits(item,{x,y:bank-item.h/2}))];
    }
    scene.seen=seats.map(()=>({steps:0,presses:[],landings:[],typing:0}));
  `,
  );
  before(
    "const priorCargo = scene.racers.map((r) => r.cargo);",
    `
    // A long open draft interrupts the second stress case. Only the input
    // changes. The clock, body, contacts, credit and budget remain real.
    const test = globalThis.study;
    const note=scene.seen[1];
    if(test.mode==="elapsed" && !maker && note.first && ticks-note.first<1000){
      inputs=inputs.slice();
      inputs[1]=[typingBit,0,0];
    }
    scene.racers.forEach((r,i)=>{
      const item=chalkSupply(scene,i);
      if (item) {
        const rec=scene.seen[i];
        rec.target??=[ticks+1,item.creator??null,scene.objectLayer(item)];
        if(test.private && item.creator!==i)throw Error("Rival targeted a private bag");
      }
    });
  `,
  );
  before(
    "// Reach is first known after physics tick one.",
    `
    if (mill.pursuing) {
      const rec=scene.seen[s.i], b=mill.pursuits.get(mill.pursuing);
      rec.first??=ticks+1;
      rec.last=ticks+1;
      rec.steps++;
      if(rec.first!==b.first||rec.steps!==b.steps||rec.steps>480||ticks+1-rec.first>=1200)
        throw Error("Pursuit restarted or expired");
      // Stress only P2's first race. Alternate horizontal direction and
      // jump on landings to keep an otherwise reachable bag out of reach.
      if(!maker && s.i===1 && test.stall){
        const at=racer.body.translation(), dx=at.x-scene.terrain.mill-320;
        direction=Math.abs(dx)>9 ? -Math.sign(dx) : Math.sign(s.direction)||1;
        up=!s.up&&s.direction===direction&&scene.launchReady(racer,at);
      }
    }
  `,
  );
  before(
    "s.nextCargo = nextCargo;",
    `
    const rec=scene.seen[s.i];
    if(racer.typing && rec.first) rec.typing++;
    if(mill.pursuing && move.jump) {
      if(!move.direction||Math.sign(s.direction)!==Math.sign(move.direction))
        throw Error("Unsteered jump");
      rec.presses.push([ticks+1,s.direction,move.direction,racer.body.translation().x]);
    }
    if(rec.first && !mill.pursuing && !racer.typing && !rec.receipt)
      rec.ordinary??=[ticks+1,move.direction,move.jump];
  `,
  );
  before(
    "const t = r.trace ??= {route:[], actions:{}, waterTicks:[0,0], typing:0, chalk:0};",
    `
    const rec=scene.seen[i];
    if(rec.first && rec.air && !r.ascending && !rec.launch)rec.landings.push(ticks);
    rec.air=r.ascending;
    const launch=r.rising?.item??r.tether?.tool;
    if (launch) rec.launch??=[ticks,launch.name,p.x];
    if (r.chalk&&!rec.receipt) {
      const b=r.chalk.item;
      const gap=r.shape.contactCollider(b.body.collider(0),1)?.distance;
      if(!Number.isFinite(gap)||gap>1||r.chalk.doses!==6||!r.usedPickups.has(b)||scene.objectLayer(b)!==r.layer||
        chalkSupply(scene,i)) throw Error("Invalid receipt "+JSON.stringify([ticks,i,gap,r.chalk.doses,r.layer,scene.objectLayer(b)]));
      rec.receipt=[ticks,b.creator??null,p.x,p.y,gap,r.chalk.doses];
    }
  `,
  );
  before(
    "if (room?.seat === 0)\n        targets[ticks % staleTicks]",
    'if(r.chalk && millRoutes[i].pursuing) throw Error("Pursuit survived receipt");',
  );
  before(
    "if (remaining <= 0 || scene.racers.every((r) => r.finished)) {",
    `
    if(raceSeconds!==Infinity)throw Error("Expected untimed host");
    if(ticks>=6200){
      // Record an ongoing untimed race well after the longer deadline.
      scene.unfinished=ticks;
      endRace.click(); get("#scoreNow button").click(); scoreNow.close();
    } else
  `,
  );
  before(
    "intervals, startedMs, room:roomSeed,",
    "seen:scene.seen,shareItems,edge:scene.edge,open:scene.unfinished,",
  );
  return source;
}
const browser = await startBrowser(5560, observe);
const runs = [];
try {
  const worker = await browser.worker(0);
  for (const mode of ["stone", "wall", "steps", "elapsed", "private", "log"]) {
    const profile = mode === "log" ? 271325 : mode === "private" ? 103175 : 113150;
    const task = {
      mode,
      profile,
      room: Math.floor(profile / 6),
      layout: profile % 6,
      block: mode === "private" ? 1 : 0,
      private: mode === "private",
      stall: mode === "steps" || mode === "elapsed",
    };
    if (profile === 113150)
      task.site = { stone: 3170, blocker: mode === "wall" ? "wall" : "stone", bag: 3270, y: 237 };
    const w = task.private ? await browser.worker(0) : worker;
    const rows = await w.match(task);
    if (w !== worker) await w.close();
    const { hash, shareItems, edge, open, seen, racers, scores, ticks } = rows[0];
    const result = {
      task,
      hash,
      shareItems,
      edge,
      open,
      seen,
      scores,
      ticks,
      finishes: racers.map((r) => r.finish),
      credits: racers.map((r) => r.used),
    };
    runs.push(result);
    writeFileSync(out, JSON.stringify({ rev, tree, runs }, null, 2));
    console.log(mode, JSON.stringify(result.finishes), JSON.stringify(seen[task.private ? 2 : 1]));
  }
} finally {
  await browser.close();
}
for (const {
  task: { mode },
  seen,
  open,
  edge,
  finishes,
  shareItems,
} of runs) {
  const p = seen[1];
  assert.equal(seen.length, 6);
  if (mode === "stone") {
    assert(p.presses.length && p.receipt[2] > 3170 && p.launch[0] > p.receipt[0]);
    assert(finishes.every(Number.isInteger));
  }
  if (mode === "wall") {
    assert(open >= 6200);
    assert(seen.every((r) => r.target?.[2] === 0 && r.launch && !r.receipt && !r.steps));
  }
  if (mode === "steps" || mode === "elapsed") {
    assert(open >= p.first + 1200);
    assert(p.landings.length >= 2 && !p.receipt && p.launch[0] > p.last);
    if (mode === "steps") assert.equal(p.steps, 480);
    else {
      assert.equal(p.typing, 1000);
      assert(p.steps < 480);
      assert.equal(p.last - p.first, 1199);
    }
    assert.equal(p.ordinary[0], p.last + 1);
    assert(finishes.every((n, i) => i === 1 || Number.isInteger(n)));
  }
  if (mode === "private") {
    assert.equal(shareItems, false);
    assert.equal(seen.filter((r) => r.target).length, 1);
    assert.equal(seen.filter((r) => r.receipt).length, 1);
    assert(seen.every((r, i) => !r.receipt || r.receipt[1] === i));
  }
  if (mode === "log") assert.deepEqual(edge, [3048, false, true]);
}
console.log("Passed", runs.length, "cases on", rev, "in", out);
