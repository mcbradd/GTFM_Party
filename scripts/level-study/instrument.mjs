// Keep instrumentation out of the shipped bundle. Fail on changed injection points.
// Adapted from scripts/race-sample.mjs. The host still steps all six bodies at once.
import assert from "node:assert/strict";
import { build, preview } from "vite";

// Vite must initialize before Playwright so the study starts with the same Node resources.

import { chromium } from "playwright";

export const openings = [
  "equip fins",
  "equip boat",
  "equip car",
  "coffee",
  "equip wheel",
  "equip board",
];
// Every kit appears once per round, twice per seat, twice as maker and twice per opening.
export const schedule = [
  [0, 1, 2, 3, 4, 5],
  [2, 0, 1, 5, 3, 4],
  [3, 5, 4, 0, 1, 2],
  [4, 3, 0, 2, 5, 1],
  [5, 4, 3, 1, 2, 0],
  [1, 2, 5, 4, 0, 3],
  [3, 0, 4, 1, 2, 5],
  [1, 5, 2, 3, 4, 0],
  [2, 1, 5, 0, 3, 4],
  [0, 2, 1, 4, 5, 3],
  [4, 3, 0, 5, 1, 2],
  [5, 4, 3, 2, 0, 1],
];
export function transform(source, id) {
  function patch(needle, replacement) {
    const parts = source.split(needle);
    assert.equal(parts.length, 2, "Expected a single " + needle + " in " + id);
    source = parts[0] + replacement + parts[1];
  }
  function after(needle, code) {
    patch(needle, needle + "\n" + code);
  }
  if (id.endsWith("/edition/terrain.ts")) {
    // Rebuild *all* dependent geometry from this width, including piers and the log.
    patch("const width = 610 +", "const width = globalThis.study?.width ?? 610 +");
    return source;
  }
  if (id.endsWith("/edition/raceRoom.ts")) {
    patch("Math.floor(Math.random() * 65536)", "globalThis.study.room");
    if (source.includes("setRoute(routeChoice.selectedIndex);"))
      patch("setRoute(routeChoice.selectedIndex);", "setRoute(-1);");
    return source;
  }
  if (id.endsWith("/edition/cpuCourses.ts")) {
    patch(
      "hash: courseHash([seed, ...course.layout], course.switches),",
      `hash: courseHash([seed,course.layout[0],globalThis.study?.bag
        ? [...course.layout[1],onBank("climbing chalk",globalThis.study.bag)]
        : course.layout[1]], course.switches),`,
    );
    return source;
  }
  if (!id.endsWith("/edition/party.ts")) return;
  const profile = source.includes("profile = courseProfile(") ? "courseProfile(" : "((roomSeed";
  patch("profile = " + profile, "profile = globalThis.study?.profile ?? " + profile);
  patch(
    "startSharedCourse(cpuCourse(maker, rematches, scene.terrain.seed).hash);",
    "startSharedCourse(cpuCourse(globalThis.study.layout ?? maker, rematches, scene.terrain.seed).hash);",
  );
  // Rematch into an independent block on the same page. Reinitialize speed RNG and maker layout.
  after("rematches++;", "roomSeed = globalThis.study.room; rematches = 0;");
  after(
    'const chalkClaim = creationWords(crossingPiece("climbing chalk")!);',
    `
    const openings = ${JSON.stringify(openings)};
    const kitSchedule = ${JSON.stringify(schedule)};
    function kit(i) {
      const {kits,block,shift}=globalThis.study;
      return kits?.[(kitSchedule[6*block+maker][i]+shift)%6];
    }
    function policy(i) {
      const shift = i + maker;
      return globalThis.study.block === 1 ? (13 - shift) % 6 : shift % 6;
    }
    let startedMs, segmentMs, intervals;
    function wallMs() { return performance.timeOrigin + performance.now(); }
    function sampleInterval() {
      const end = wallMs();
      // Discard suspended windows; no simulator time is inferred from an idle browser.
      if (end - segmentMs < 1500) {
        if (intervals.at(-1)?.[1] === segmentMs) intervals.at(-1)[1] = end;
        else intervals.push([segmentMs, end]);
      }
      segmentMs = end;
    }
    function recordTick() {
      if (ticks % 120 === 0) sampleInterval();
      const {near, far, mill, path, base} = scene.terrain;
      const {left, right} = path.creek;
      scene.racers.forEach((r,i) => {
        if (seats[i].finish !== null) return;
        const p = r.body.translation();
        const t = r.trace ??= {route:[], actions:{}, waterTicks:[0,0], typing:0, chalk:0};
        if (r.typing) t.typing++;
        if (r.sprint) t.sprint=(t.sprint??0)+1;
        if (p.x >= far) t.farTick ??= ticks;
        if (p.x >= left) t.creekTick ??= ticks;
        if (p.x >= right) t.bankTick ??= ticks;
        if (p.x >= mill + 270) t.millTick ??= ticks;
        if (r.rested <= base + 5) t.topTick ??= ticks;
        if (p.y + 24 >= water) {
          if (p.x > near && p.x < far) t.waterTicks[0]++;
          if (p.x > left && p.x < right) t.waterTicks[1]++;
        }
        if (r.chalk) t.chalkTick ??= ticks;
        const ascent = r.tether ?? r.rising;
        if (ascent && ascent !== r.lastAscent) {
          const item = r.tether?.tool ?? r.rising?.item;
          if (!item) throw Error("No ascent tool");
          if (item.climbingChalk) {
            if (!r.usedPickups.has(item) || (r.chalk?.doses ?? 0) !== 5-t.chalk)
              throw Error("Unfunded chalk ascent");
            t.chalk++;
          } else {
            r.launched ??= new Set();
            if (r.launched.has(item)) throw Error("Reused "+item.name);
            r.launched.add(item);
          }
          t.route.push([ticks, Math.round(p.x), Math.round(p.y), item.name, item.creator ?? null,
            item.climbingChalk ? "chalk" : r.tether ? "line" : r.rising?.tool ?? "launch"]);
        }
        r.lastAscent = ascent;
        for (const key of [r.mode?.item?.name,r.activeTool,r.standing?.name]) {
          if (key) t.actions[key] = (t.actions[key] ?? 0)+1;
        }
      });
    }
  `,
  );
  after(
    "scene.startRace();\n    for (const prop of scene.props) playInstrument(prop);",
    "scene.draws=[]; intervals=[]; startedMs=segmentMs=wallMs();",
  );
  after(
    'receive(s.i, ["buildCrossing", turn(), draft.phrase]);',
    "Object.assign(draft.observation,{submitted:ticks,accepted:own.length>count});",
  );
  // Preserve independent CPU timing, host submission, word conflicts and fallback decisions.
  patch(
    "const timing = typingTime(phrase, speeds[s.i], randomRoll(seed*97 + ticks*13 + s.i));",
    `
    const study = globalThis.study;
    const durationPhrase = !own.length && study.keys ? "x".repeat(study.keys)
      : phrase==="climbing chalk" && study.chalkKeys ? "x".repeat(study.chalkKeys) : phrase;
    const timing = typingTime(durationPhrase, speeds[s.i], randomRoll(seed*97 + ticks*13 + s.i));
  `,
  );
  after(
    "drafts[s.i] = { phrase, words, due: ticks + Math.ceil(timing.seconds / scene.dt) };",
    `
    const observation = {seat:s.i, phrase, tick:ticks, due:drafts[s.i].due, corrections:timing.corrections};
    drafts[s.i].observation=observation;
    scene.draws.push(observation);
  `,
  );
  patch(
    "for (const options of buildPriorities(scene, s.i, route, offset === 0))",
    `
    if (!own.length && !globalThis.study.stock && choose([openings[policy(s.i)]])) continue;
    for (const options of buildPriorities(scene, s.i, route, offset === 0))`,
  );
  patch(
    "if (choose(options)) break;",
    `
    {
      const preferred=kit(s.i);
      if (preferred && options.includes(preferred.word) && choose([preferred.word])) break;
      if (choose(options)) break;
    }`,
  );
  patch(
    "\n    ticks++;\n    scene.racers.forEach",
    "\n    ticks++;\n    recordTick();\n    scene.racers.forEach",
  );
  after("function endRound() {", "sampleInterval();");
  after(
    "showCourse(maker);",
    `
    const {terrain} = scene;
    const {left, right} = terrain.path.creek;
    const scores = raceScores(maker, seats.map(s=>s.finish));
    globalThis.emitRace({
      intervals, startedMs, room:roomSeed, profile:terrain.seed, hash:new URL(opening).hash, left, right, maker,
      policies:globalThis.study.stock ? [] : seats.map(s=>policy(s.i)),
      assigned:globalThis.study.kits?seats.map(s=>kit(s.i).mechanic):[],
      wpm:speeds, ticks, draws:scene.draws, scores, totals:seats.map(s=>s.score),
      racers:scene.racers.map((r,i)=>({
        ...r.trace, finish:seats[i].finish, missed:seats[i].finish===null?rounds[maker].missed[i]:null,
        built:scene.buildsBySeat[i].map(p=>p.name),
        used:scene.buildsBySeat[i].filter(p=>r.assists.has(p.useKey)).map(p=>p.name),
        assists:r.assists.size, at:r.finished?null:[Math.round(r.body.translation().x),Math.round(r.body.translation().y)]
      }))
    });
  `,
  );
  patch(
    "const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));",
    "const dt = globalThis.study?.realtime ? Math.max(0, Math.min(0.1, (now-last)/1000)) : 1/60;",
  );
  patch("}, 4000);", "}, globalThis.study?.realtime ? 4000 : 1);");
  patch(
    "const density = frameWorld();",
    `
    if (demo && !globalThis.study.realtime) {
      if (phase === "race" || phase === "ready") queueMicrotask(()=>frame(performance.now()));
      else if (maker === 5 && phase === "result") {
        globalThis.rematch = () => { go.click(); frame(performance.now()); };
      } else setTimeout(()=>frame(performance.now()),1);
      return;
    }
    const density = frameWorld();`,
  );
  return source;
}

export async function startBrowser(port, observer) {
  const config = {
    build: { outDir: "test-results/level-study/" + port, emptyOutDir: true },
    logLevel: "error",
  };
  await build({
    ...config,
    plugins: [
      { name: "level-study", enforce: "pre", transform },
      ...(observer ? [{ name: "level-observer", enforce: "pre", transform: observer }] : []),
    ],
  });
  const server = await preview({
    ...config,
    preview: { port, strictPort: true, host: "127.0.0.1" },
  });
  const browser = await chromium.launch();
  async function worker(seconds = 45) {
    const page = await browser.newPage();
    let receive,
      reject,
      first = true;
    page.on("pageerror", (err) => reject?.(err));
    page.on("crash", () => reject?.(Error("Renderer crashed")));
    await page.exposeFunction("emitRace", (r) => receive(r));
    await page.goto(new URL("?online", server.resolvedUrls.local[0]).href);
    await page.waitForSelector("#demo");
    if (seconds) {
      await page.click("#devPanel summary");
      await page.fill("#devPanel input[type=number] >> nth=1", String(seconds));
      await page.check('[aria-label="Race timer"]');
    }
    async function match(task) {
      const rows = [];
      let timer;
      const result = new Promise((resolve, fail) => {
        reject = fail;
        timer = setTimeout(
          () => fail(Error("Timed out " + JSON.stringify(task))),
          task.realtime ? 600000 : 90000,
        );
        receive = (row) => {
          rows.push(row);
          if (rows.length === 6) resolve(rows);
        };
      });
      try {
        await Promise.all([
          result,
          page.evaluate(
            ([task, first]) => {
              globalThis.study = task;
              if (first) document.querySelector("#demo").click();
              else globalThis.rematch();
            },
            [task, first],
          ),
        ]);
        first = false;
        return rows;
      } finally {
        clearTimeout(timer);
      }
    }
    return { match, close: () => page.close() };
  }
  return {
    worker,
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
}
