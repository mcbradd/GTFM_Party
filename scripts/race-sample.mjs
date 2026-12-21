// Instrument the production Demo at build time. Never ship the diagnostic clock.
import { build, preview } from "vite";
import { chromium } from "playwright";
import { writeFileSync, appendFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const [tag = "sample", countArg = "100", startArg = "0"] =
  process.argv.slice(2);
const count = Number(countArg),
  start = Number(startArg);
const dir = "test-results/races/" + tag;
mkdirSync(dir, { recursive: true });
const log = dir + "/races.jsonl";
writeFileSync(log, "");
function inject(s, marker, code) {
  assert.ok(s.includes(marker), marker);
  return s.replace(marker, code);
}
await build({
  build: { outDir: dir + "/dist", emptyOutDir: true },
  logLevel: "error",
  plugins: [
    {
      name: "measure-races",
      enforce: "pre",
      transform(s, id) {
        if (id.endsWith("/raceRoom.ts"))
          return inject(
            s,
            "Math.floor(Math.random() * 65536)",
            "globalThis.sampleSeed",
          );
        if (!id.endsWith("/edition/party.ts")) return;
        s = inject(
          s,
          "const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));",
          "const dt = globalThis.realtime ? Math.max(0, Math.min(0.1, (now-last)/1000)) : 1/60;",
        );
        s = inject(
          s,
          "const density = frameWorld();",
          `
      if (demo && !globalThis.realtime) {
        if (phase === 'race' || phase === 'ready') queueMicrotask(()=>frame(performance.now()));
        else setTimeout(()=>frame(performance.now()), 1);
        return;
      }
      const density = frameWorld();`,
        );
        s = inject(s, "}, 4000);", "}, globalThis.realtime ? 4000 : 1);");
        s = inject(
          s,
          "if (remaining <= 0 || scene.racers.every",
          "if (ticks >= 60 / scene.dt || remaining <= 0 || scene.racers.every",
        );
        s = inject(
          s,
          "          const count = own.length;",
          `          const count = own.length;
          const eligible = options.filter(name => {
            const candidate = crossingPiece(name);
            return candidate && !scene.words.conflicts(creationWords(candidate,name)).length;
          });`,
        );
        s = inject(
          s,
          "if (own.length > count) return true;",
          `if (own.length > count) {
          (scene.draws ??= []).push({seat:s.i,phrase,eligible,tick:ticks});
          return true;
        }`,
        );
        s = inject(
          s,
          "function endRound() {",
          `function endRound() {
      console.log("SAMPLE "+JSON.stringify({seed:scene.terrain.seed,maker,draws:scene.draws,racers:scene.racers.map((r,i)=>({
        finish:seats[i].finish, built:scene.buildsBySeat[i].map(p=>p.name),
        used:scene.buildsBySeat[i].filter(p=>r.assists.has(p.useKey)).map(p=>p.name),
        route:r.pathTaken, actions:[...r.history??[]], at:r.finished?null:[Math.round(r.body.translation().x),Math.round(r.body.translation().y)]
      }))}));`,
        );
        return inject(
          s,
          "    ticks++;",
          `    for(const r of scene.racers) {
        r.history ??= new Set();
        r.pathTaken ??= [];
        const pos = r.body.translation();
        for(const [i, stage] of scene.terrain.routes.entries()){
          if(r.pathTaken[i] || pos.y + 24 > stage.bottom - 140 || pos.y + 24 < stage.top) continue;
          r.pathTaken[i] = r.tether ? "line" : r.ladder ? "ladder" : r.rising?.tool ?? "spring";
        }
        for(const item of [r.mode?.item,r.standing,r.cargo?.item,r.tether?.hit && r.tether.tool,r.tools?.get(r.activeTool) ?? Array.from(r.usedPickups).find(o=>r.activeTool && o.fieldTool===r.activeTool),...Array.from(r.usedPickups).filter(o=>!o.fieldTool && !rigs.includes(o.name))])
          if(item?.name) r.history.add(item.name);
      }
      ticks++;`,
        );
      },
    },
  ],
});
const srv = await preview({
  build: { outDir: dir + "/dist" },
  preview: { port: 4319 },
  logLevel: "error",
});
const browser = await chromium.launch();
async function match(seed, n, realtime = false) {
  const page = await browser.newPage();
  const rows = [];
  try {
    await page.addInitScript(
      ([seed, realtime]) =>
        Object.assign(globalThis, { sampleSeed: seed, realtime }),
      [seed, realtime],
    );
    const done = new Promise((resolve, reject) => {
      page.on("pageerror", reject);
      page.on("console", (msg) => {
        if (msg.text().startsWith("SAMPLE ")) {
          rows.push(JSON.parse(msg.text().slice(7)));
          if (rows.length === n) resolve();
        }
      });
      page.on("close", () => reject(Error("page closed")));
    });
    await page.goto(srv.resolvedUrls.local[0]);
    await page.click("#demo", { noWaitAfter: true });
    const timer = setTimeout(
      () => page.close(),
      (realtime ? 75000 : 12000) * n,
    );
    try {
      await done;
    } finally {
      clearTimeout(timer);
    }
    return rows;
  } finally {
    await page.close();
  }
}
try {
  const begin = Date.now();
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(4, Math.ceil(count / 6)) }, async () => {
      while (next < count) {
        const offset = next;
        next += 6;
        const rows = await match(
          ((start + offset / 6) * 3797) % 65536,
          Math.min(6, count - offset),
        );
        appendFileSync(
          log,
          rows.map((r) => JSON.stringify(r)).join("\n") + "\n",
        );
        console.log(
          offset,
          rows.map((r) => r.racers.filter((p) => p.finish).length).join(" "),
          Date.now() - begin,
        );
      }
    }),
  );
  if (process.env.PARITY) {
    const seed = (start * 3797) % 65536;
    const n = Math.min(count, Number(process.env.PARITY));
    const [regular, fast] = await Promise.all([
      match(seed, n, true),
      match(seed, n),
    ]);
    writeFileSync(dir + "/parity.json", JSON.stringify({ regular, fast }));
    assert.deepEqual(regular, fast);
    console.log("Matched real-time replay");
  }
} finally {
  await browser.close();
  await srv.close();
}
