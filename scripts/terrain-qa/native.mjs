import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

// Retain the original launch order, with Playwright before Vite.

import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { build, preview } from "vite";

const [out, roomArg] = process.argv.slice(2),
  room = Number(roomArg);
assert(Number.isInteger(room) && room >= 0 && room < 65536);
mkdirSync(out, { recursive: true });
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const log = { src: git("rev-parse", "HEAD:src"), room, completed: [], errors: [] };
const save = () => writeFileSync(join(out, room + ".json.gz"), gzipSync(JSON.stringify(log)));
function observe(source, id) {
  const after = (key, extra) => {
    assert.equal(source.split(key).length, 2, key);
    source = source.replace(key, key + "\n" + extra);
  };
  if (id.endsWith("/edition/cpuCourses.ts")) {
    const start = source.indexOf("export function cpuCourse(");
    assert(start >= 0);
    return (
      source.slice(0, start) +
      `export function cpuCourse(maker: number, rematches: number, seed = maker) {
   return {hash:courseHash([seed,null,[]],false,0),briefing:'Reach the red flag!'};
  }`
    );
  }
  if (!id.endsWith("/edition/party.ts")) return source;
  after(
    "scene.startRace();\n    for (const prop of scene.props) playInstrument(prop);",
    `
  if(!demo||buildSeconds!==0||raceSeconds!==Infinity||!shareItems||rematches||seats.some(s=>s.control!=='CPU'))throw Error('wrong Demo');
  if(scene.props.length||scene.parcel||scene.requireSwitch||scene.snackGoal)throw Error('nonempty course');
  scene.qa={maker,room:roomSeed,profile:scene.terrain.seed,hash:location.hash,props:scene.props.length,
    start:scene.racers.map(q=>[q.body.translation(),q.body.linvel()])};
 `,
  );
  after(
    "showCourse(maker);",
    `globalThis.resultDemo({...scene.qa,finish:seats.map(s=>s.finish),ticks,
   held:scene.racers.map(q=>[...q.assists]),completed:true});`,
  );
  return source;
}
const config = {
  logLevel: "error",
  build: { outDir: "test-results/terrain-native", emptyOutDir: true },
};
await build({
  ...config,
  plugins: [{ name: "terrain-native-observer", enforce: "pre", transform: observe }],
});
const srv = await preview({
  ...config,
  preview: { port: 4556, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  let finish, fail;
  const done = new Promise((a, b) => {
    finish = a;
    fail = b;
  });
  page.on("pageerror", (e) => {
    log.errors.push(e.message);
    save();
    fail(e);
  });
  await page.exposeFunction("resultDemo", (r) => {
    log.completed.push(r);
    save();
    if (r.maker === 5) finish();
  });
  await page.goto(srv.resolvedUrls.local[0]);
  await page.waitForSelector("#demo");
  await page.evaluate((seed) => {
    const old = Math.random;
    Math.random = () => {
      Math.random = old;
      return seed / 65536;
    };
    document.querySelector("#demo").click();
    if (Math.random !== old) throw Error("missing seed");
  }, room);
  await done;
  save();
} finally {
  await browser.close();
  await srv.close();
}
