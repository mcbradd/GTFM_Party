// Exercise the race painter at a fixed time, without players, HUD or simulator state.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { build } from "vite";
import { bank, gap, generateTerrain } from "../src/games/edition/terrain.ts";

const [art] = await build({
  configFile: false,
  logLevel: "error",
  build: {
    lib: { entry: "src/games/edition/millwater.ts", name: "art", formats: ["iife"] },
    write: false,
  },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.addScriptTag({ content: art.output[0].code });
  const fields = [0, 1, 6, 294336].map((seed) =>
    generateTerrain(seed, bank, gap, undefined, true, 10),
  );
  const reference = generateTerrain(1, bank, gap, undefined, true, 9);
  const { frames, solid, open } = await page.evaluate(
    ({ fields, bank, reference }) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 500;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      function digest(c, x = 0, y = 0, w = c.canvas.width, h = c.canvas.height) {
        let sum = 0x811c9dc5;
        for (const byte of c.getImageData(x, y, w, h).data) sum = Math.imul(sum ^ byte, 0x01000193);
        return sum >>> 0;
      }
      // Read the cached layer separately so a changed background cannot mask
      // an unseeded water or platform texture in front.
      let sky;
      ctx.drawImage = (layer) => {
        sky = digest(layer.getContext("2d"));
      };
      function render(field, x = 0, y = 0) {
        ctx.reset();
        ctx.translate(-x, -y);
        window.art.millwater(ctx, field, 0, true);
      }
      // Hold the reported seed 1 opening fixed. Across the band above
      // the runners, measure the unobstructed view between support rails.
      function coverage(field) {
        render(field);
        const pixels = ctx.getImageData(0, bank - 210, 1000, 100).data;
        let occupied = 0;
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i] >= 180) occupied++;
        return occupied / (pixels.length / 4);
      }
      const solid = coverage(reference);
      const open = coverage({ ...reference, generation: fields[0].generation });
      for (const field of fields) {
        if (coverage(field) > 0.24) throw Error(`The opening is obscured on seed ${field.seed}`);
        for (const [x, floor] of [
          [(field.near + field.far) / 2, field.riverbed],
          [(field.path.creek.left + field.path.creek.right) / 2, field.path.creek.floor],
        ]) {
          render(field, x - 500);
          const pixel = (y) => [...ctx.getImageData(500, y, 1, 1).data];
          if (
            pixel(field.water).join() !== "186,255,239,255" ||
            pixel(floor + 3).join() !== "255,251,237,255"
          )
            throw Error(`Waterline or bed off course for ${field.seed}`);
        }
      }
      // Isolate the art input. Letting the physical banks move between
      // renders would allow a static background and textures to pass.
      const frames = [0, 1, 0, 2, 3, 0].map((i) => {
        const field = { ...fields[0], seed: fields[i].seed };
        render(field);
        const quay = digest(ctx, field.start.x, bank, 132, 90);
        const ripples = digest(
          ctx,
          field.near + 10,
          field.water + 3,
          field.far - field.near - 20,
          field.riverbed - field.water - 7,
        );
        // A multiple of the canvas dither tile keeps gradient rounding equal.
        render(field, 32);
        if (quay !== digest(ctx, field.start.x - 32, bank, 132, 90))
          throw Error("The quay changed with the camera");
        render(field, field.mill - 280, field.base - 300);
        return { sky, quay, ripples, summit: digest(ctx, 300, 20, 550, 280) };
      });
      return { frames, solid, open };
    },
    JSON.parse(JSON.stringify({ fields, bank, reference })),
  );
  console.log("Seed 1 foreground coverage", { solid, open });
  assert.ok(solid > 0.4 && open > 0.025 && open < solid / 2, "Opaque or missing trestles");
  assert.deepEqual(frames[0], frames[2], "Returning to a cached map");
  assert.deepEqual(frames[0], frames[5], "Regenerating after eviction");
  for (const layer of Object.keys(frames[0]))
    assert.equal(new Set(frames.map((frame) => frame[layer])).size, fields.length, layer);
  console.log("Stable seeded skyline, quay, ripples and summit. Both waterlines and beds aligned.");
} finally {
  await browser.close();
}
