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
          "if (card.innerHTML !== label) card.innerHTML = label;",
          `if (card.innerHTML !== label) card.innerHTML = label;
          const r = scene.racers[i];
          if (phase === "race" && state !== r.lastCard) {
            r.lastCard = state;
            if (state.startsWith("Built ")) {
              const count = scene.buildsBySeat[i].length;
              if (count <= (r.announced ?? 0) || state !== "Built " + scene.buildsBySeat[i].at(-1).word)
                throw Error("Stale build announcement P"+(i+1)+" "+state+" at "+ticks);
              r.announced = count;
            }
          }`,
        );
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
          "if (ticks >= 120 / scene.dt || remaining <= 0 || scene.racers.every",
        );
        s = inject(
          s,
          "          const timing = typingTime(",
          `          const eligible = options.filter(name => {
            const candidate = crossingPiece(name);
            return candidate && !scene.words.conflicts(creationWords(candidate,name)).length;
          });
          const timing = typingTime(`,
        );
        s = inject(s, "          masks[s.i] = [typingBit,0,0];", `
          masks[s.i] = [typingBit,0,0];
          (scene.draws ??= []).push({seat:s.i,phrase,eligible,x:Math.round(p.x),y:Math.round(p.y),tick:ticks,wpm:speeds[s.i],due:drafts[s.i].due,corrections:timing.corrections});`);
        s = inject(s, "        s.nextCargo = nextCargo;", `
          if (racer.typing && (move.direction || move.vertical || move.jump || move.use || move.take)) throw Error("Input while typing");
          s.nextCargo = nextCargo;`);
        s = inject(
          s,
          "function endRound() {",
          `function endRound() {
      console.log("SAMPLE "+JSON.stringify({seed:scene.terrain.seed,maker,draws:scene.draws,racers:scene.racers.map((r,i)=>({
        finish:seats[i].finish, built:scene.buildsBySeat[i].map(p=>p.name),
        used:scene.buildsBySeat[i].filter(p=>r.assists.has(p.useKey)).map(p=>p.name),
        route:r.pathTaken,landings:r.landings, actions:[...r.history??[]], at:r.finished?null:[Math.round(r.body.translation().x),Math.round(r.body.translation().y)]
      }))}));`,
        );
        return inject(
          s,
          "\n    ticks++;\n    scene.racers.forEach",
          `
      if (status.textContent.includes("No room for")) throw Error("Spectator received a private build refusal");
      for(const r of scene.racers) {
        const ascent = r.tether ?? r.rising;
        if (ascent && ascent !== r.lastAscent) {
          const tool = r.tether?.tool ?? r.rising.item;
          if (!tool) throw Error("Unaided ascent at " + ticks);
          // A completed physical rope can be ridden once per seat. A
          // consumable cannot reappear in a second inventory.
          if (tool.climbingChalk && (!r.usedPickups.has(tool) || r.chalk))
            throw Error("Unspent chalk at " + ticks);
          r.launched ??= new Set();
          if (r.launched.has(tool)) throw Error("Reused " + tool.name + " at " + ticks);
          r.launched.add(tool);
          if (!r.tether) {
            scene.consumed ??= new Set();
            if (scene.consumed.has(tool)) throw Error("Shared consumable " + tool.name);
            scene.consumed.add(tool);
          }
        }
        r.lastAscent = ascent;
        r.history ??= new Set();
        r.pathTaken ??= [];
        const pos = r.body.translation();
        if (r.rested < bank && r.rested !== r.lastFloor) {
          r.lastFloor = r.rested;
          (r.landings ??= []).push([Math.round(pos.x),r.rested]);
        }
        const tier = scene.terrain.shelves.filter(p=>p.kind==="viaduct"||p.kind==="mill")
          .findIndex(p=>p.y < r.rested && p.bearings[0].floor >= r.rested);
        if (tier >= 0 && (ascent || pos.y < r.rested - 48))
          r.pathTaken[tier] ??= r.tether ? "line" : r.rising?.tool ??
            (pos.x < scene.terrain.mill + scene.terrain.upperOffset + 218 ? "left" : "right");
        for(const item of [r.mode?.item,r.standing,r.cargo?.item,r.tether?.hit && r.tether.tool,r.tools?.get(r.activeTool) ?? Array.from(r.usedPickups).find(o=>r.activeTool && o.fieldTool===r.activeTool),...Array.from(r.usedPickups).filter(o=>!o.fieldTool && !rigs.includes(o.name))])
          if(item?.name) r.history.add(item.name);
      }
      ticks++;
      scene.racers.forEach`,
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
    await page.goto(new URL("?online", srv.resolvedUrls.local[0]).href);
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
          process.env.ROOM_SEED ? Number(process.env.ROOM_SEED) : ((start + offset / 6) * 3797) % 65536,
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
