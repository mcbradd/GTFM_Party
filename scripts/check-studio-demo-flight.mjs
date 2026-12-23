import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const folder = "test-results/demo-flight";
const styles = ["GTFM_Party", "Chibinauts"];
const roles = ["fan", "flap", "lift", "thrust", "rotor", "drone"];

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
    const active = delta(frame(true, true));
    return { stowed, missing, stale, stalePoses, active, poses };
  } finally {
    scene.dispose();
  }
}

async function fixture(page, site) {
  await page.route(site.href, (r) =>
    r.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" }),
  );
  await page.goto(site.href);
  for (const style of styles) {
    const check = await page.evaluate(probe, { roles, style });
    await page.locator("canvas").screenshot({ path: `${folder}/${style}-six.png` });
    console.log(style, check);
    for (const [i, role] of roles.entries()) {
      assert(check.active[i] > 300, `${style} ${role} hidden under racer`);
      for (const key of ["stowed", "missing", "stale"])
        assert.equal(check[key][i], 0, `${role} ${key}`);
      for (const key of ["poses", "stalePoses"])
        assert.equal(check[key][i], "jump", `${role} ${key}`);
    }
  }
}

const server = await createServer({
  base: "/",
  server: { host: "127.0.0.1", port: 5196, strictPort: true, hmr: false },
});
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 720 } });
  await fixture(page, new URL(server.resolvedUrls.local[0]));
} finally {
  await browser.close();
  await server.close();
}
