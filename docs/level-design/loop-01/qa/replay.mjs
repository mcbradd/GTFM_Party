import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Run from a clean copy of the original game. Keep the instrumented host in test-results.
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
assert.equal(git("rev-parse", "HEAD:src"), "ef27223ba653bc93f2f1c4cb022e94db67e89fe9");
assert.equal(git("status", "--porcelain", "--", "src", "package-lock.json", "vite.config.ts"), "");
const sha = (data) => createHash("sha256").update(data).digest("hex");
const panel = JSON.parse(readFileSync(new URL("./panel.json", import.meta.url)));
const cases = process.argv.slice(2);
const known = new Set(["summit", "all", ...panel.map(([profile]) => String(profile))]);
assert(cases.length && cases.every((id) => known.has(id)), "Pass summit, all, or a panel profile");
const source = execFileSync(
  "git",
  ["show", "8949e2f9f33e74f029e5aa4c1f72735e835769be:scripts/level-study/instrument.mjs"],
  { encoding: "utf8" },
);
assert.equal(sha(source), "a820151135e86ff845b4035285ee627f9ce36d4715d1ec5b60f359509adf0794");

// The observer patches CPU choices only. Fields added to a trace have no gameplay effect.
function diagnostics(patch, after) {
  after(
    "if (log) aim = Math.max(aim, log.x + log.width + 22);",
    `
   if(grip && r.rested<bank-140){
     const left=scene.terrain.mill+86, right=scene.terrain.mill+350;
     const at={x:left,y:r.rested-24}, hook=anchor(scene.terrain,at,0);
     const legal=hook && Math.abs(hook.x-left)<32 && hasGrip(scene.terrain,at,hook);
     const mode=globalThis.study.mode, t=r.trace;
     if(t && t.decision===undefined && mode==="securedChalk" && r.chalk &&
       !r.cargo && !r.rig && !r.tether && !r.rising &&
       ![...r.tools.keys()].some(k=>highTools.has(k)) && scene.launchReady(r,p))
         t.decision=!!legal && p.x<(left+right)/2 && r.assists.size>=3;
     if(legal && (t?.decision || mode==="left" || mode==="nearest" && p.x<(left+right)/2))aim=left;
   }`,
  );
  after(
    'const chalkClaim = creationWords(crossingPiece("climbing chalk")!);',
    `
   const subject=i=>globalThis.study?.seat===i && globalThis.study.maker===maker && ticks>=globalThis.study.trigger;`,
  );
  patch(
    "if (own.length && lock) {",
    `
   if(subject(s.i) && globalThis.study.mode==="return" && runner.assists.size<3){
     if(own.length<3)choose(["equip skis","equip bicycle","equip boots"]);
     continue;
   }
   if (own.length && lock) {`,
  );
  patch(
    "} else if (s.pad >= 0) {",
    `
   if(subject(s.i)){
     const mode=globalThis.study.mode;
     if(r.assists.size<3 && mode==="pause"){direction=0;up=down=false;}
     if(mode==="return"){
       if(r.assists.size<3){
         up=false;
         down=r.layer>0 && ticks%60<12;
         direction=!r.layer && !r.descending && r.grace ? 1 : 0;
         if(direction)r.qaStep??=ticks;
       }
       if(ticks-r.qaStep<12){direction=1;up=down=false;}
     }
   }
   } else if (s.pad >= 0) {`,
  );
}
const marker = 'if (!id.endsWith("/edition/party.ts")) return;';
const landing = "if (p.x >= far) t.farTick ??= ticks;";
assert(source.includes(marker) && source.includes(landing));
const patched = source.replace(marker, marker + "\n(" + diagnostics + ")(patch,after);").replace(
  landing,
  landing +
    `
   if(r.rested<bank-140 && r.rested>base+5 && !t.landing){
     t.landing=ticks;
     const mode=globalThis.study.mode;
     if(mode==="landing" || mode==="securedLanding"){
       const at={x:mill+86,y:r.rested-24},hook=anchor(scene.terrain,at,0);
       t.decision=!!hook && Math.abs(hook.x-at.x)<32 && hasGrip(scene.terrain,at,hook) &&
         p.x<mill+218 && (mode==="landing" || r.assists.size>=3);
     }
   }`,
);
mkdirSync("test-results", { recursive: true });
const host = resolve("test-results/qa-replay-" + process.pid + ".mjs");
writeFileSync(host, patched);
const { startBrowser } = await import(pathToFileURL(host).href);
const browser = await startBrowser(4551);

const words = {
  bounce: "equip ball",
  step: "equip steps",
  vault: "equip pole",
  flap: "equip wing",
  fan: "equip fan",
  spring: "equip spring",
  thrust: "equip jet",
  lift: "equip balloon",
  line: "grappling gun",
};
const modes = ["stock", "nearest", "left", "landing", "securedLanding", "securedChalk"];
const field = (profile) => ({ profile, room: Math.floor(profile / 6), layout: profile % 6 });
const fingerprint = (p) =>
  JSON.stringify([p.waterTicks.map((t) => t > 0), p.route.map((t) => t[5])]);
try {
  const pool = await Promise.all(Array.from({ length: 4 }, () => browser.worker(45)));
  if (cases.includes("summit")) {
    const long = await browser.worker(120);
    for (const [profile, block, maker, seat, late, early] of [
      [165103, 0, 5, 1, 9401, null],
      [243839, 0, 1, 5, 9406, 4906],
      [80849, 1, 3, 4, 9766, 5146],
    ]) {
      for (const [mode, trigger, expected] of [
        ["stock", 9000, null],
        ["pause", 9000, null],
        ["return", 9000, late],
        ...(early ? [["return", 4500, early]] : []),
      ]) {
        const worker = trigger === 4500 ? pool[0] : long;
        const row = (await worker.match({ ...field(profile), block, mode, trigger, maker, seat }))[
          maker
        ];
        const racer = row.racers[seat];
        if (expected === null) assert.equal(racer.missed, "items 2/3");
        assert.equal(racer.finish, expected);
        console.log(profile, mode, trigger, racer.finish, racer.used);
      }
    }
  }
  for (const [profile, , order, ...expected] of panel) {
    if (!cases.includes("all") && !cases.includes(String(profile))) continue;
    const kits = order.map((mechanic) => ({ mechanic, word: words[mechanic] }));
    for (const [i, mode] of modes.entries()) {
      const rows = (
        await Promise.all(
          pool.map((w, j) =>
            w.match({ ...field(profile), mode, kits, block: j % 2, shift: j < 2 ? 0 : 3 }),
          ),
        )
      ).flat();
      const stable = rows.map(({ intervals, startedMs, racers, ...r }) => ({
        ...r,
        racers: racers.map(({ landing, decision, ...p }) => p),
      }));
      assert.equal(sha(JSON.stringify(stable)), expected[i], mode + " " + profile);
      let spatial = 0,
        coarse = 0,
        finish = 0,
        maker = 0;
      for (const r of rows) {
        const ok = r.racers.filter((p) => p.finish !== null);
        finish += ok.length;
        maker += Number(!!r.racers[r.maker].finish);
        const first = Math.min(...ok.map((p) => p.finish));
        const near = ok.filter((p) => p.finish <= first + 120);
        const xs = near.map((p) => p.route.slice(1).find((t) => t[5] === "chalk")?.[1]);
        if (xs.some((x) => Math.abs(x - 2846) <= 15) && xs.some((x) => Math.abs(x - 3110) <= 15))
          spatial++;
        if (new Set(near.map(fingerprint)).size >= 2) coarse++;
      }
      console.log(JSON.stringify({ profile, mode, spatial, coarse, finish, maker }));
    }
  }
} finally {
  await browser.close();
}
