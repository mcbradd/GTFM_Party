import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { generateLandscape, groundY } from "../src/games/edition/landform.ts";
import { observeMap } from "./observe-race-map.mjs";

const folder = "test-results/demo-flight";
const styles = ["GTFM_Party", "Chibinauts"];
const roles = ["fan", "flap", "lift", "thrust", "rotor", "drone"];

// Read the mounted equipment transforms, then match their exact world
// positions to the six minimap dots painted in the same frame. The local
// fixture below exercises these signatures before using them on a release.
function observeRigs() {
  const ctx = CanvasRenderingContext2D.prototype;
  const { translate, scale, moveTo } = ctx;
  let last, mount, rotor;
  const rigs = [];
  window.rigs = rigs;
  ctx.translate = function (x, y) {
    if (this.canvas.id === "worldView") {
      if (mount) {
        if (x === -23 && y === 8) rigs.push({ ...mount, role: "fan" });
        if (x === -24 && y === 0) rigs.push({ ...mount, role: "thrust" });
        if (x === 0 && y === -37) rigs.push({ ...mount, role: "lift" });
        if (x === 0 && y === -49) rotor = mount;
        mount = undefined;
      }
      last = { x, y };
    }
    return translate.call(this, x, y);
  };
  ctx.scale = function (x, y) {
    if (this.canvas.id === "worldView") {
      if (mount && x === 1.9 && y === 1.55) rigs.push({ ...mount, role: "flap" });
      mount = Math.abs(x) === 1 && y === 1 ? last : undefined;
      last = undefined;
    }
    return scale.call(this, x, y);
  };
  ctx.moveTo = function (x, y) {
    if (rotor && this.canvas.id === "worldView") {
      if (x === -17 && y === 0) rigs.push({ ...rotor, role: "drone" });
      if (x === -21 && y === -3) rigs.push({ ...rotor, role: "rotor" });
      rotor = undefined;
    }
    return moveTo.call(this, x, y);
  };
  const frames = [];
  window.flightFrames = frames;
  Object.defineProperty(window, "raceMap", {
    set(map) {
      if (window.recordFlight && map.dots.length === 6)
        frames.push({ dots: map.dots, rigs: rigs.slice() });
      rigs.length = 0;
    },
  });
}

// Isolate the renderer contract. Hold bodies and time fixed, toggling
// only ownership and active power. These frames are not motion evidence.
async function probe({ roles, style }) {
  const { initMatter } = await import("/src/games/edition/matter/solver.ts");
  await initMatter();
  const { preferences } = await import("/src/ui/settings/store.ts");
  if (!preferences.preview({ presentation: style })) throw Error(style);
  const { crew } = (await import("/src/chibinauts/product/adapter.ts")).default;
  const { painter } = await import("/src/games/edition/draw.ts");
  const { river, courseBounds } = await import("/src/games/edition/river.ts");
  const scene = river(undefined, undefined, undefined, courseBounds, 1008);
  const canvas = document.createElement("canvas");
  canvas.id = "worldView";
  canvas.width = 900;
  canvas.height = 240;
  document.body.replaceChildren(canvas);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const poses = [];
  const draw = painter(ctx, {
    ...crew,
    draw(...args) {
      poses[args[1]] = args[8];
      crew.draw(...args);
    },
  });
  const kits = ["fan", "wing", "balloon", "jetpack", "helicopter", "drone"];
  const columns = roles.map((_, seat) => 75 + 150 * seat);
  scene.lineUp();
  scene.startRace();
  if (scene.racers.length !== 6) throw Error("Missing Demo racers");
  function frame(power, owned, grip = false) {
    for (const [i, r] of scene.racers.entries()) {
      r.body.setTranslation({ x: columns[i], y: -500 }, true);
      r.body.setLinvel({ x: 35, y: -180 }, true);
      r.facing = i % 2 ? -1 : 1;
      r.tools.clear();
      if (owned) r.tools.set(roles[i], { word: kits[i], fieldTool: roles[i] });
      r.activeTool = power ? roles[i] : undefined;
      r.gripping = grip;
    }
    ctx.save();
    ctx.clearRect(0, 0, 900, 240);
    ctx.translate(0, 620);
    draw(scene, 350, undefined, undefined, undefined, undefined, undefined, 0, {
      seat: 0,
      maker: 0,
      reduced: true,
      tagTop: -620,
    });
    ctx.restore();
    return columns.map((x) => new Uint32Array(ctx.getImageData(x - 69, 30, 138, 165).data.buffer));
  }
  try {
    const idle = frame(false, false);
    function delta(tiles) {
      return tiles.map((tile, i) => {
        let pixels = 0;
        for (let j = 0; j < tile.length; j++) if (tile[j] !== idle[i][j]) pixels++;
        return pixels;
      });
    }
    const stowed = delta(frame(false, true));
    const missing = delta(frame(true, false));
    const stale = delta(frame(false, false, true));
    const stalePoses = [...poses];
    const inactive = window.rigs.slice();
    window.rigs.length = 0;
    const active = delta(frame(true, true));
    return { stowed, missing, stale, stalePoses, active, poses, inactive, rigs: window.rigs };
  } finally {
    scene.dispose();
  }
}

async function fixture(page, site) {
  await page.route(site.href, (r) =>
    r.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" }),
  );
  await page.goto(site.href);
  await page.evaluate(observeRigs);
  for (const style of styles) {
    const check = await page.evaluate(probe, { roles, style });
    await page.locator("canvas").screenshot({ path: `${folder}/${style}-six.png` });
    console.log(style, check);
    assert.deepEqual(check.inactive, []);
    assert.deepEqual(
      check.rigs.sort((a, b) => a.x - b.x).map((r) => r.role),
      roles,
    );
    await page.evaluate(() => {
      window.rigs.length = 0;
    });
    for (const [i, role] of roles.entries()) {
      assert(check.active[i] > 300, `${style} ${role} hidden under racer`);
      for (const key of ["stowed", "missing", "stale"])
        assert.equal(check[key][i], 0, `${role} ${key}`);
      for (const key of ["poses", "stalePoses"])
        assert.equal(check[key][i], "jump", `${role} ${key}`);
    }
  }
}

async function demo(page, site) {
  const response = await page.request.get(new URL(`build.json?run=${Date.now()}`, site).href);
  assert(response.ok());
  const { sha, product, upstream } = await response.json();
  if (process.env.RELEASE_SHA || !["127.0.0.1", "localhost"].includes(site.hostname))
    assert.equal(sha, process.env.RELEASE_SHA);
  if (process.env.RELEASE_UPSTREAM) assert.equal(upstream, process.env.RELEASE_UPSTREAM);
  const dir = `${folder}/${product}-${sha}`;
  mkdirSync(dir, { recursive: true });
  await page.addInitScript(observeMap);
  await page.addInitScript(observeRigs);
  const bundle = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await page.goto(new URL(`?online&rev=${sha}`, site).href);
  assert((await (await bundle).text()).includes(sha));
  const style = await page.locator("html").getAttribute("data-presentation");
  assert.equal(style, product);
  // A cliff immediately after spawn allows the camera to see takeoff.
  await page.click("#devPanel summary");
  await page.locator("#devPanel .map-seed-settings input[type=number]").fill("151343");
  await page.click("#devPanel summary");
  await page.click("#demo");
  await page.locator("time").filter({ hasText: "Ready" }).waitFor();
  const seed = Number((await page.innerText("#inspectTerrain")).match(/\d+/)[0]);
  assert.equal(seed, 151343);
  const land = generateLandscape(seed);
  await page.evaluate(() => {
    window.recordFlight = true;
  });
  await page.waitForFunction(
    ({ left, right, top, bottom }) =>
      window.flightFrames.some(
        ({ rigs, dots }) =>
          rigs.length &&
          dots.some(
            (p) =>
              p.x > 0 &&
              p.x < 1 &&
              p.y > 0 &&
              p.y < 1 &&
              rigs.some(
                (r) =>
                  Math.hypot(left + p.u * (right - left) - r.x, top + p.v * (bottom - top) - r.y) <
                  0.01,
              ),
          ),
      ),
    land,
    { timeout: 120000 },
  );
  await page.screenshot({ path: `${dir}/flight.png` });
  await page.waitForFunction(
    () => document.querySelector("header strong")?.textContent === "Round 1 complete",
    undefined,
    { timeout: 150000 },
  );
  const frames = await page.evaluate(() => window.flightFrames);
  const traces = roles.map((_, i) =>
    frames.map(({ dots, rigs }) => {
      const { u, v } = dots[i];
      const x = land.left + u * (land.right - land.left),
        y = land.top + v * (land.bottom - land.top);
      const role = rigs.find((r) => Math.hypot(x - r.x, y - r.y) < 0.01)?.role;
      return { x, y, role };
    }),
  );
  writeFileSync(`${dir}/motion.json`, JSON.stringify({ sha, upstream, style, seed, traces }));
  const observed = traces.map((trace, i) => {
    const flight = trace.filter((p) => p.role);
    assert(flight.length > 1, `Missing powered P${i + 1}`);
    assert.equal(new Set(flight.map((p) => p.role)).size, 1);
    // Require a continuous powered rise and then an unpowered landing.
    // A later flight can cross the finish in midair and end the trace.
    let launch;
    const airborne = trace.findIndex((p) => {
      if (!p.role) launch = undefined;
      else launch ??= p.y;
      return launch !== undefined && launch - p.y > 24;
    });
    assert(airborne > 0, `P${i + 1} did not rise under power`);
    const later = trace.slice(airborne + 1);
    assert(
      later.some((p) => !p.role && Math.abs(p.y + 24 - groundY(land, p.x)) < 5),
      `No unpowered landing P${i + 1}`,
    );
    return flight[0].role;
  });
  assert.deepEqual(new Set(observed), new Set(roles));
  console.log("J05", product, sha, seed, observed, dir);
}

const server = process.env.SITE
  ? null
  : await createServer({
      base: "/",
      server: { host: "127.0.0.1", port: 5196, strictPort: true, hmr: false },
    });
await server?.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 720 } });
  if (server) await fixture(page, new URL(server.resolvedUrls.local[0]));
  else await demo(page, new URL(process.env.SITE));
} finally {
  await browser.close();
  await server?.close();
}
