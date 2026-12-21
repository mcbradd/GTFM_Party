// node scripts/level-qa-guards.mjs
// Build a temporary instrumented host under test-results. Ordinary physics,
// equipment, word claims, CPU timing, six active seats and scoring stay live.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const rev = git("rev-parse", "HEAD");
const sourceTree = git("rev-parse", "HEAD:src");
const instrument = "scripts/level-study/instrument.mjs";
assert.equal(
  git("status", "--porcelain", "--", "src", instrument, "package-lock.json", "vite.config.ts"),
  "",
);
mkdirSync("test-results", { recursive: true });
const output = `test-results/mill-guards-${rev.slice(0, 7)}.json`;
const hash = (data) => createHash("sha256").update(data).digest("hex");
const seconds = 120;
function diagnostics(patch, after) {
  after(
    'const chalkClaim = creationWords(crossingPiece("climbing chalk")!);',
    `
  function focused(i) { return globalThis.study?.maker === maker && globalThis.study?.seat === i }
  function logMill(i) {
    const r = scene.racers[i], route = millRoutes[i];
    if(!focused(i) || r.rested > scene.terrain.base) return;
    const record=scene.guard??={start:ticks,steps:[],items:[],capSamples:0};
    const site = recoverySite(scene,i,route);
    const items = [...r.tools].map(([k,v])=>[k,v.word,r.assists.has(v.useKey),v.creator]);
    const owned = scene.buildsBySeat[i];
    const hint = recoveryHint(i);
    const count = owned.length;
    if (globalThis.study.mode==="placed-above" && count===3) {
      const item = owned[2];
      const sample = {tick:ticks,layer:r.layer,owner:item.creator,deck:scene.objectLayer(item),
        ascending:r.ascending,used:r.usedPickups.has(item),credited:r.assists.has(item.useKey)};
      if (!record.placed) {
        record.placed = sample;
        record.remaining = choices.land.filter(phrase=>{
          const piece=crossingPiece(phrase);
          return piece && !scene.words.conflicts(creationWords(piece,phrase)).length;
        });
      }
      if (sample.used) record.contact??=sample;
      if (sample.credited && !sample.used) throw Error("Credit before contact");
    }
    if(count>7)throw Error("Eighth accepted build");
    if (count===7) {
      record.capSamples++;
      if (drafts[i] || recoveryChoices(scene,i).length || jumpChoices(scene,i).length || hint?.includes('Try equip'))throw Error("New draft at 7");
    }
    if (site?.item) {
      if (r.assists.has(site.item.useKey)||site.item.creator!==i) throw Error("Unavailable gear");
      // The live runner is untouched. A shadow read asks what a missing slot
      // would do, because a same-role second claim in this room is illegal.
      if(!record.shadow) {
        const tools = new Map(r.tools);
        tools.delete(site.item.fieldTool);
        const racers = scene.racers.slice();
        racers[i] = {...r,tools};
        const fallback=recoverySite({...scene,racers},i,route);
        if(fallback?.item===site.item) throw Error("Stale item");
        record.shadow = {missing:site.item.word, now:fallback?.item?.word??null};
      }
    }
    const step = {tick:ticks,layer:r.layer,stable:!!site?.stable,momentum:r.momentum,count,
      phase:route.phase,gear:site?.item?.word??null,hint,credits:[...r.assists],keys:items};
    const prev = record.steps.at(-1);
    if(!prev || JSON.stringify({...step,tick:0})!==JSON.stringify({...prev,tick:0})) record.steps.push(step);
    if (items.map(x=>x[1]).join(' ')!==record.items.at(-1)?.worn)
      record.items.push({tick:ticks,worn:items.map(x=>x[1]).join(' ')});
  }`,
  );
  after(
    "function tick(inputs?: Controls[]) {",
    `
  // One rival issues an ordinary request during the focal draft.
  if (globalThis.study?.mode==="claim" && scene.guard && focused(0) && drafts[0]?.phrase==="equip anchor")
    scene.guard.observed??=ticks;
  if (globalThis.study?.mode==="claim" && scene.guard && focused(0) && !scene.guard.claim &&
      drafts[0]?.phrase==="equip anchor" && ticks>scene.guard.observed) {
    const phrase=drafts[0].phrase, own=scene.buildsBySeat[1], n=own.length;
    if(scene.racers[1].finished || drafts[1] || n>=7) throw Error("Unavailable rival");
    receive(1,["buildCrossing",turn(),phrase]);
    scene.guard.claim={tick:ticks,phrase,accepted:own.length===n+1};
  }
  // Submit a prepared word while walking. Repeat once to exercise refusal.
  if(globalThis.study?.mode==="stride" && scene.guard && focused(globalThis.study.seat)) {
    const i = globalThis.study.seat, elapsed=ticks-scene.guard.start;
    if(elapsed===15 || elapsed===16) {
      const n=scene.buildsBySeat[i].length;
      receive(i,["buildCrossing",turn(),"equip boots"]);
      (scene.guard.requests??=[]).push([ticks,n,scene.buildsBySeat[i].length]);
    }
  }`,
  );
  patch(
    "const state = millRoutes[s.i];",
    `
      if (focused(s.i) && runner.rested === scene.terrain.base) {
        if (globalThis.study.mode==="stride" && own.length===2)continue;
        if (globalThis.study.mode.startsWith('seven') && own.length<7) {
          const extra=["equip gloves","equip ladder","equip paddle","brick","bucket"];
          const options=(globalThis.study.mode==="seven-owned" && own.length===6) ? ["equip skis"] : extra;
          if(!choose(options))throw Error("No next request for "+own.length);
          continue;
        }
      }
      const state = millRoutes[s.i];`,
  );
  patch(
    "// Reach is first known after physics tick one.",
    `
    if(focused(s.i)&&scene.guard) {
      if(globalThis.study.mode==="stride" && ticks-scene.guard.start<17) {
        direction=-1;
        up=down=false;
      }
      if(globalThis.study.mode.startsWith("seven") && scene.buildsBySeat[s.i].length<7) {
        direction=0;
        up=down=false;
      }
    }
    // Reach is first known after physics tick one.`,
  );
  after("recordTick();", "if (globalThis.study?.seat!==undefined) logMill(globalThis.study.seat);");
  patch(
    "intervals, startedMs, room:roomSeed,",
    "guard:scene.guard,intervals, startedMs, room:roomSeed,",
  );
}

// Insert the observation after the study host has installed its own hooks.
// Keep the original instrument immutable and check every replacement site.
const host = readFileSync(instrument, "utf8").replaceAll("\r\n", "\n");
const marker = "  return source;\n}";
assert.equal(host.split(marker).length, 2);
const patched = host.replace(marker, () => `  (${diagnostics})(patch,after);\n${marker}`);
const path = resolve("test-results", `mill-guard-host-${process.pid}.mjs`);
writeFileSync(path, patched);
const { startBrowser } = await import(pathToFileURL(path).href);
const browser = await startBrowser(4560);
const reports = [];
const cases = [
  // Mode, profile, assignment block, maker index, seat index.
  ["stride", 343019, 0, 4, 2],
  ["seven-owned", 80849, 1, 3, 4],
  ["seven-no-gear", 80849, 1, 3, 4],
  ["credited-wheel", 331275, 1, 3, 0],
  ["natural-seven", 349403, 1, 0, 0],
  ["sail", 325841, 0, 1, 5],
  ["brake", 345983, 0, 4, 2],
  ["failed-sail", 165103, 0, 5, 1],
  ["jump-anchor", 344513, 0, 0, 0],
  ["jump-brake", 351671, 0, 1, 4],
  ["claim", 344513, 0, 0, 0],
  ["summit-pickup", 319205, 0, 1, 5],
  ["ledge-pickup", 319205, 1, 1, 5],
  ["ledge-anchor", 320399, 1, 5, 1],
  ["worn-flag", 348611, 0, 3, 3],
  ["placed-above", 367535, 1, 2, 4],
];
try {
  const worker = await browser.worker(seconds);
  for (const [mode, profile, block, maker, seat] of cases) {
    const task = {
      mode,
      profile,
      room: Math.floor(profile / 6),
      layout: profile % 6,
      block,
      maker,
      seat,
    };
    const row = (await worker.match(task))[maker];
    const r = row.racers[seat];
    reports.push({
      task,
      guard: row.guard,
      builds: r.built,
      credits: r.used,
      times: row.racers.map((x) => x.finish),
      draws: row.draws.filter((d) => d.seat === seat),
    });
    writeFileSync(
      output,
      JSON.stringify(
        {
          rev,
          sourceTree,
          instrument: hash(host),
          script: hash(readFileSync(new URL(import.meta.url))),
          seconds,
          reports,
        },
        null,
        2,
      ),
    );
    console.log(mode, row.racers.map((x) => x.finish ?? "-").join(" "), r.used.join(", "));
  }
} finally {
  await browser.close();
}

for (const { task, guard, builds, credits, times, draws } of reports) {
  const { mode, seat } = task,
    finish = times[seat];
  const { steps, items, capSamples, requests, shadow } = guard;
  assert.equal(times.length, 6);
  if (mode !== "seven-no-gear" && mode !== "claim") assert(Number.isInteger(finish), mode);
  else assert.equal(finish, null);
  assert(steps.every((s) => s.phase !== "drop" || s.layer > 0));
  assert(
    steps.every(
      (s) =>
        !s.hint?.startsWith("Walk") ||
        (!s.layer && s.stable && s.gear && !s.credits.includes(s.gear)),
    ),
  );
  if (mode.includes("seven")) {
    assert.equal(builds.length, 7);
    assert(capSamples > 100);
    assert(steps.filter((s) => s.count === 7).every((s) => !s.hint?.startsWith("Try ")));
  }
  if (mode === "stride") {
    assert.deepEqual(
      requests.map((x) => x.slice(-2)),
      [
        [2, 3],
        [3, 3],
      ],
    );
    const outside = steps.findIndex((x) => x.momentum === 17 && x.gear === "boots");
    assert(outside > 0);
    assert(!steps[outside].credits.includes("boots"));
    assert.equal(steps[outside + 1].momentum, 0);
    assert.equal(steps[outside + 2].momentum, 1);
    assert(steps[outside + 2].credits.includes("boots"));
    assert.deepEqual(shadow, { missing: "boots", now: null });
  }
  if (mode === "seven-no-gear" || mode === "seven-owned") {
    assert.deepEqual(
      items.slice(0, 4).map((i) => i.worn),
      ["fins", "fins gloves", "fins ladder", "ladder paddle"],
    );
    assert(steps.every((s) => !s.gear || s.gear === "skis"));
    if (mode === "seven-no-gear") {
      assert.equal(credits.length, 2);
      assert.equal(steps.at(-1).phase, "hold");
      assert.equal(steps.at(-1).hint, "Need another item use");
      assert.equal(capSamples, seconds * 120 - steps.at(-1).tick + 1);
    } else {
      assert(
        steps.some((s) => s.count === 7 && s.gear === "skis" && s.hint?.includes("Walk with skis")),
      );
      assert(credits.includes("equip skis"));
    }
  }
  if (mode === "credited-wheel") {
    assert(steps[0].credits.includes("wheel"));
    assert.equal(steps[0].gear, "shoe");
    assert.deepEqual(shadow, { missing: "shoe", now: null });
    assert(steps.every((s) => s.gear !== "wheel"));
    assert(credits.includes("equip shoe"));
  }
  if (mode === "sail" || mode === "brake") {
    assert.equal(finish, mode === "sail" ? 4830 : 4452);
    assert(credits.includes(mode === "sail" ? "equip flag" : "equip anchor"));
    assert(steps.every((s) => !s.gear && !s.hint));
  }
  if (mode.startsWith("jump-") || mode === "claim") {
    const phrase = mode === "jump-brake" ? "equip brake" : "equip anchor";
    assert(steps.some((s) => s.hint === `For jumps · Try ${phrase}`));
    if (mode === "jump-anchor")
      assert(steps.some((s) => s.layer === 3 && s.hint === "For jumps · Try equip anchor"));
    assert(steps.every((s) => !s.gear && s.phase !== "drop" && s.phase !== "walk"));
    const late = draws.filter((d) => d.tick >= guard.start);
    assert.equal(late.length, 1);
    assert.equal(late[0].phrase, phrase);
    assert.equal(late[0].accepted, mode !== "claim");
    if (mode === "claim") {
      assert(guard.claim.accepted);
      assert.equal(guard.claim.phrase, phrase);
      assert(guard.claim.tick > late[0].tick && guard.claim.tick < late[0].submitted);
      assert.equal(builds.length, 2);
      assert.equal(credits.length, 2);
      assert.equal(steps.at(-1).phase, "hold");
      assert.equal(steps.at(-1).hint, "Need another item use");
    } else {
      assert(finish <= 5400);
      assert(credits.includes(phrase));
    }
  }
  if (mode === "failed-sail") {
    assert(!credits.includes("equip sail"));
    assert.deepEqual(
      steps.filter((s) => s.phase === "drop").map((s) => s.layer),
      [3, 2, 1],
    );
    assert(credits.includes("equip skis"));
  }
  if (mode === "placed-above") {
    const last = draws.at(-1);
    assert.deepEqual(
      [last.phrase, last.tick, last.submitted, last.accepted],
      ["parachute", 3882, 4236, true],
    );
    assert.deepEqual(guard.remaining, []);
    assert.deepEqual(guard.placed, {
      tick: 4237,
      layer: 2,
      owner: seat,
      deck: 3,
      ascending: true,
      used: false,
      credited: false,
    });
    assert.deepEqual(guard.contact, {
      tick: 4302,
      layer: 3,
      owner: seat,
      deck: 3,
      ascending: false,
      used: true,
      credited: true,
    });
    assert.equal(finish, guard.contact.tick);
  }
  if (mode.endsWith("-pickup") || mode === "ledge-anchor" || mode === "worn-flag") {
    const [phrase, start, done, firstFinish] = {
      "summit-pickup": ["wings", 3894, 4074, 4075],
      "ledge-pickup": ["wings", 3822, 4002, 4069],
      "ledge-anchor": ["equip anchor", 4338, 4992, 5060],
      "worn-flag": ["equip flag", 2940, 3600, 5235],
    }[mode];
    assert.equal(finish, firstFinish);
    const last = draws.at(-1);
    assert.deepEqual(
      [last.phrase, last.tick, last.submitted, last.accepted],
      [phrase, start, done, true],
    );
    assert(credits.includes(phrase));
    assert(steps.every((s) => s.phase !== "drop" && s.phase !== "walk"));
  }
}
console.log("Verified", reports.length, "six-racer cases at", rev, "in", output);
