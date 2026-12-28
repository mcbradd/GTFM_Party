// Instrument the production Demo at build time. Never ship the diagnostic clock.
import { build, preview } from "vite";

// Preserve module initialization order.

import { chromium } from "playwright";

// Preserve module initialization order.

import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";

// Preserve module initialization order.

import assert from "node:assert/strict";
import {
  bank,
  currentCourseGeneration,
  gap,
  generateTerrain,
} from "../src/games/edition/terrain.ts";
import { controlMapDraw, legacyTerrain, observeTyping } from "./race-sample/typing.ts";

// PHOTO_PROOF=1 node scripts/race-sample.mjs photo-1
// Reproduce six fixed maps starting at 294336 for Photo 1. The instrumented
// sampler controls map draws separately from the room's CPU typing seed.
// LEGACY_PHOTO=1 additionally selects the old versioned geometry in this diagnostic bundle only.
const legacyPhoto = process.env.LEGACY_PHOTO === "1";
const photoProof = legacyPhoto || process.env.PHOTO_PROOF === "1";
const [tag = "sample", countArg = photoProof ? "6" : "100", startArg = "0"] = process.argv.slice(2);
const count = Number(countArg),
  start = Number(startArg);
const roomSeed = process.env.ROOM_SEED
  ? Number(process.env.ROOM_SEED)
  : photoProof
    ? 49056
    : undefined;
if (photoProof) assert.equal(count, 6, "Photo 1 needs six rounds");

function checkPhotoRound({ seed, roundIndex, refusal, racers, generation, draws, ticks }, round) {
  assert.equal(seed, roomSeed * 6 + round, "Unexpected profile");
  assert.equal(roundIndex, round);
  assert.equal(racers.length, 6);
  assert.equal(generation, legacyPhoto ? 10 : currentCourseGeneration);
  const terrain = generateTerrain(seed, bank, gap, undefined, true, generation);
  const tiers = terrain.shelves.filter((s) => s.kind === "viaduct" || s.kind === "mill").length;
  assert.ok(refusal?.rejected, "Did not exercise P1's rejected duplicate");
  const finishes = racers.map((r) => r.finish).filter((t) => t !== null);
  assert.ok(finishes.length, "No viable finisher on " + seed);
  const deadline = 2 * Math.min(...finishes);
  assert.ok(finishes.every((t) => t <= deadline));
  assert.equal(ticks, finishes.length === 6 ? Math.max(...finishes) : deadline);
  for (const [seat, r] of racers.entries()) {
    const who = "Map " + seed + " P" + (seat + 1);
    if (!legacyPhoto && r.finish === null) {
      assert.deepEqual(r.start, racers[0].start, who + " unequal start");
      continue;
    }
    assert.ok(Number.isInteger(r.finish) && r.finish > 0, who + " missed the flag");
    assert.ok(new Set(r.personal).size >= 3, who + " needs three distinct personal uses");
    if (!legacyPhoto) {
      const { finish, start } = terrain.landscape;
      assert.ok(
        draws.filter((d) => d.seat === seat && d.due > d.tick).length >= 3,
        who + " missing draft time",
      );
      assert.ok(
        r.start[0] >= start.x &&
          r.start[0] < start.x + start.width &&
          Math.abs(r.start[1] + 24 - start.y) < 4,
        who + " bad start",
      );
      assert.deepEqual(r.start, racers[0].start, who + " unequal start");
      assert.ok(
        r.end[0] >= finish.x &&
          r.end[0] <= finish.x + finish.width &&
          Math.abs(r.end[1] + 24 - finish.y) < 55,
        who + " missed the finish platform",
      );
      assert.ok(r.climbed > 150 && r.fell > 150, who + " no vertical travel");
      assert.ok(r.objectives, who + " incomplete course objective");
      assert.deepEqual(
        r.solved,
        terrain.landscape.challenges.map((c) => c.kind),
        who + " missed an obstacle",
      );
      continue;
    }
    assert.equal(r.route.length, tiers, who + " incomplete ascent");
    assert.ok(r.route.every(Boolean), who + " missing physical route evidence");
    assert.ok(
      r.launches.some((l) => l.action === r.route[0]),
      who + " unverified first launch",
    );
  }
  if (!legacyPhoto) {
    console.log(
      seed,
      finishes.length,
      "finishes from",
      racers[0].start,
      "to",
      racers.find((r) => r.finish).end,
      "at ticks",
      racers.map((r) => r.finish).join("/"),
      "P1 duplicate rejected",
    );
    return;
  }
  const grips = racers.flatMap((r) => r.launches).filter((l) => l.action === "climb");
  assert.ok(grips.length <= 1, "More than one grip launch on " + seed);
  const paths = racers.map((r) => r.route.slice(1));
  const variety = new Set(paths.map((path) => path.join("/"))).size;
  assert.ok(
    variety >= 2 &&
      paths[0].some(
        (_, tier) =>
          paths.some((path) => path[tier] === "stone") &&
          paths.some((path) => path[tier] === "timber"),
      ),
    "No split between stone and timber landings on " + seed,
  );
  console.log(
    seed,
    "6 finishes,",
    variety,
    "upper routes,",
    grips.length,
    "grip launches, P1 duplicate rejected",
  );
}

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
        if (legacyPhoto && id.endsWith("/edition/terrain.ts"))
          return legacyTerrain(s, currentCourseGeneration);
        if (id.endsWith("/mapSeed.ts")) return controlMapDraw(s);
        if (id.endsWith("/raceRoom.ts"))
          return inject(s, "Math.floor(Math.random() * 65536)", "globalThis.sampleSeed");
        if (legacyPhoto && id.endsWith("/edition/river.ts"))
          return inject(
            s,
            "r.rested = landing?.y ?? bank;",
            `
            r.sampleLanding = landing;
            r.rested = landing?.y ?? bank;`,
          );
        if (!id.endsWith("/edition/party.ts")) return;
        if (photoProof) {
          // Force a real duplicate through the host, once per course. Neither an
          // ignored packet nor a silent grant is evidence of a rejected request.
          s = inject(
            s,
            "else if (seat === room.seat) buildReply(false);",
            `
            else if (seat === room.seat) {
              if (scene.testingRejection) scene.refusal.rejected = true;
              buildReply(false);
            }`,
          );
          s = inject(
            s,
            'receive(s.i, ["buildCrossing", turn(), draft.phrase]);',
            `
            receive(s.i, ["buildCrossing", turn(), draft.phrase]);
            if (demo && s.i === 0 && own.length > count && !scene.refusal) {
              const before = status.textContent;
              scene.refusal = { tick: ticks, word: draft.phrase, rejected: false };
              scene.testingRejection = true;
              receive(0, ["buildCrossing", turn(), draft.phrase]);
              scene.testingRejection = false;
              if (!scene.refusal.rejected || own.length !== count + 1 || status.textContent !== before)
                throw Error("P1 duplicate must be refused privately at " + ticks);
            }`,
          );
        }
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
        s = observeTyping(s);
        s = inject(
          s,
          "        s.nextCargo = nextCargo;",
          `
          const origin = racer.body.translation();
          racer.origin ??= [origin.x,origin.y];
          racer.lastY = origin.y;
          if (racer.typing && (move.direction || move.vertical || move.jump || move.use || move.take)) throw Error("Input while typing");
          s.nextCargo = nextCargo;`,
        );
        s = inject(
          s,
          "function endRound() {",
          `function endRound() {
      console.log("SAMPLE "+JSON.stringify({seed:scene.terrain.seed,generation:scene.terrain.generation,roundIndex,ticks,draws:scene.draws,refusal:scene.refusal,racers:scene.racers.map((r,i)=>({
        finish:seats[i].finish, built:scene.buildsBySeat[i].map(p=>p.name),
        used:scene.buildsBySeat[i].filter(p=>r.assists.has(p.useKey)).map(p=>p.name),
        personal:scene.buildsBySeat[i].filter(p=>p.creator===i && r.assists.has(p.useKey)).map(p=>p.useKey),
        start:r.origin, end:[r.body.translation().x,r.body.translation().y],
        climbed:Math.round(r.climbed), fell:Math.round(r.fell),
        objectives:(!scene.parcel||r.collected)&&(!scene.requireSwitch||r.switched), solved:[...r.solved],
        launches:r.launches ?? [],
        route:r.pathTaken,landings:r.landings, actions:[...r.history??[]], at:r.finished?null:[Math.round(r.body.translation().x),Math.round(r.body.translation().y)]
      }))}));`,
        );
        return inject(
          s,
          "\n    ticks++;\n    scene.racers.forEach",
          `
      if (status.textContent.includes("No room for")) throw Error("Spectator received a private build refusal");
      const caps = scene.sampleCaps ??= scene.terrain.shelves.filter(p=>p.kind==="viaduct"||p.kind==="mill");
      const tierAt = floor => caps.findIndex(p=>p.y < floor && p.bearings[0].floor >= floor);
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
        r.climbed = (r.climbed ?? 0) + Math.max(0, r.lastY - pos.y);
        r.fell = (r.fell ?? 0) + Math.max(0, pos.y - r.lastY);
        // A fired line only counts on attachment. Record a launch in the route
        // after landing beyond its main deck, never from an ordinary bank jump.
        if ((r.rising || r.tether?.hit) && ascent !== r.lastLaunch) {
          r.lastLaunch = ascent;
          r.departure = { floor: r.rested, action: r.tether ? "line" : r.rising.tool, tick: ticks + 1 };
          (r.launches ??= []).push(r.departure);
        }
        if (r.rested !== r.lastFloor) {
          r.lastFloor = r.rested;
          if (r.rested < bank) (r.landings ??= []).push([Math.round(pos.x),r.rested]);
          const floor = r.sampleLanding;
          if (r.departure) {
            const tier = tierAt(r.departure.floor);
            if (tier >= 0 && r.rested <= caps[tier].y) r.pathTaken[tier] ??= r.departure.action;
            r.departure = undefined;
          }
          if (floor?.kind === "balcony") {
            const tier = tierAt(floor.y);
            r.pathTaken[tier] ??= floor.rigidity === 8 ? "timber" : "stone";
          }
        }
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
        Object.assign(globalThis, { sampleSeed: seed, sampleProfile: seed * 6, realtime }),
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
    const timer = setTimeout(() => page.close(), (realtime ? 75000 : 12000) * n);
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
          roomSeed ?? ((start + offset / 6) * 3797) % 65536,
          Math.min(6, count - offset),
        );
        appendFileSync(log, rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
        if (photoProof) {
          rows.forEach(checkPhotoRound);
          if (legacyPhoto && roomSeed === 49056)
            assert.ok(
              rows.some((row) =>
                row.racers.some(
                  (r) =>
                    r.launches.some((l) => l.action === "climb") &&
                    r.used.includes("climbing chalk"),
                ),
              ),
              "Exercise a real chalk climb in the reproduced match",
            );
        }
        console.log(
          offset,
          rows.map((r) => r.racers.filter((p) => p.finish).length).join(" "),
          Date.now() - begin,
        );
      }
    }),
  );
  if (process.env.PARITY) {
    const seed = roomSeed ?? (start * 3797) % 65536;
    const n = Math.min(count, Number(process.env.PARITY));
    const [regular, fast] = await Promise.all([match(seed, n, true), match(seed, n)]);
    writeFileSync(dir + "/parity.json", JSON.stringify({ regular, fast }));
    assert.deepEqual(regular, fast);
    console.log("Matched real-time replay");
  }
} finally {
  await browser.close();
  await srv.close();
}
