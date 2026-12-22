// Exercise the live painter and project couriers against generated geometry.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { build } from "vite";
import { generateLandscape } from "../src/games/edition/landform.ts";

const fields = [0, 1, 6, 294336, 393215, 0].map(generateLandscape);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  for (const [name, file] of [
    ["art", "landscapeArt"],
    ["crew", "couriers"],
  ]) {
    const [bundle] = await build({
      configFile: false,
      logLevel: "error",
      build: {
        lib: { entry: `src/games/edition/${file}.ts`, name, formats: ["iife"] },
        write: false,
      },
    });
    await page.addScriptTag({ content: bundle.output[0].code });
  }
  const { samples, images } = await page.evaluate(
    ({ fields, capture }) => {
      const images = {};
      const canvas = document.createElement("canvas");
      canvas.width = 840;
      canvas.height = 480;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      function digest(x = 0, y = 0, w = 840, h = 480) {
        let sum = 0;
        for (const b of ctx.getImageData(x, y, w, h).data) sum = Math.imul(sum ^ b, 16777619);
        return sum >>> 0;
      }
      const save = (name) => {
        if (capture) images[name] = canvas.toDataURL().split(",")[1];
      };
      const samples = fields.map((land) => {
        const { features, lake, seed } = land;
        const house = features.find((n) => n.kind === "building");
        const slope = land.challenges.find((ch) => ch.kind === "hill");
        const a = land.ground.findIndex((p) => p.x === slope.left && p.y === slope.y);
        const b = land.ground[a + 1];
        if (b.x !== slope.right) throw Error("No continuous hill");
        paint((slope.left + b.x) / 2, (slope.y + b.y) / 2);
        for (const x of [-97, 0, 71]) {
          const py = 1 + Math.round(240 + (x * (b.y - slope.y)) / (b.x - slope.left));
          const rgba = ctx.getImageData(420 + x, py, 1, 1).data;
          if (rgba.slice(0, 3).join() !== "22,45,56")
            throw Error(`Hill contact mismatch ${seed} ${rgba} ${x}`);
        }
        const center = Math.round(house.x);
        const floor = house.y;
        function paint(x, y, racers = [], nodes = features, solved = new Set(), time = 0) {
          ctx.reset();
          ctx.translate(420 - x, 240 - y);
          window.art.landscapeBack(ctx, land, time, racers, nodes, solved);
          for (const [i, r] of racers.entries()) window.crew.courier(ctx, i, r, 1);
          const before = digest(345, 95, 150, 220);
          window.art.landscapeFront(ctx, land, time, racers, nodes, solved);
          if (racers.length && before !== digest(345, 95, 150, 220))
            throw Error("Foreground covered racers");
        }
        const tree = features.find((n) => n.kind === "tree");
        paint(tree.x, tree.y - tree.height);
        for (const offset of [-0.38, 0, 0.38]) {
          const pixel = ctx.getImageData(Math.round(420 + offset * tree.width), 241, 1, 1).data;
          if (pixel.slice(0, 3).join() !== "22,45,56")
            throw Error(`Missing treetop contact ${seed}`);
        }
        const village = (r = [], n = features) => paint(center, floor - 132, r, n);
        village();
        const facade = digest(355, 372 - house.height, 130, house.height);
        const valley = digest();
        save(`${seed}-village`);
        const racers = Array.from({ length: 6 }, (_, i) => ({
          x: center + ((i % 3) - 1) * 42,
          y: floor - 27 - Math.floor(i / 3) * 63,
        }));
        village(racers);
        save(`${seed}-cutaway`);
        if (digest(355, 372 - house.height, 130, house.height) === facade)
          throw Error("Racers hidden");
        // Sample the top floor away from the actors. Merely drawing the
        // sprites over an opaque facade must not pass as a cutaway.
        const upper = 372 - house.height + 20;
        const interior = digest(390, upper, 60, 15);
        village();
        if (digest(390, upper, 60, 15) === interior) throw Error("No cutaway");
        const changed = new Set([facade]);
        for (const [name, state] of Object.entries({
          burning: { burn: 160 },
          wet: { wet: 60 },
          frozen: { frost: 90 },
          ruins: { ruined: true },
          burst: { blast: 28, ruined: true },
        })) {
          village(
            [],
            features.map((n) => (n === house ? { ...n, ...state } : n)),
          );
          save(`${seed}-${name}`);
          changed.add(digest(355, 372 - house.height, 130, house.height));
        }
        if (changed.size !== 6) throw Error(`Missing reaction art on ${seed}`);
        paint((lake.left + lake.right) / 2, lake.water + 122);
        save(`${seed}-water`);
        const water = digest(350, 137, 120, 90);
        window.art.landscapeBack(ctx, land, 0, []);
        const [r, g, blue] = ctx.getImageData(420, 120, 1, 1).data;
        if (r !== 197 || g !== 255 || blue !== 245) throw Error(`Misaligned water ${seed}`);
        for (const ch of land.challenges) {
          paint(ch.right, land.top + 265);
          const blocked = digest(350, 0, 90, 480);
          paint(ch.right, land.top + 265, [], features, new Set([ch.kind]));
          if (blocked === digest(350, 0, 90, 480)) throw Error(`Invisible barrier ${ch.kind}`);
          paint(ch.left + 240, ch.y - 120);
          save(`${seed}-${ch.kind}`);
        }
        paint(land.left + 420, land.start.y - 130);
        save(`${seed}-start`);
        const sky = digest(0, 0, 280, 310);
        const rock = digest(50, 409, 290, 64);
        const initial = ctx.getImageData(50, 409, 290, 64).data;
        paint(land.left + 452, land.start.y - 130);
        // Browser subpixel rasterisation can differ by a few colour levels.
        const moved = ctx.getImageData(18, 409, 290, 64).data;
        if (moved.some((v, i) => Math.abs(v - initial[i]) > 4))
          throw Error("Camera displaced rock detail");
        ctx.reset();
        const mx = (x) => ((x - land.left) * 840) / (land.right - land.left);
        const my = (y) => ((y - land.top) * 480) / (land.bottom - land.top);
        window.art.landscapeOverview(ctx, land, mx, my);
        save(`${seed}-overview`);
        const map = digest();
        const at = ctx.getImageData(
          mx((lake.left + lake.right) / 2),
          my((lake.water + lake.floor) / 2),
          1,
          1,
        ).data;
        if (at[0] !== 68 || at[1] !== 214 || at[2] !== 236) throw Error("Lake not mapped");
        return { valley, sky, rock, water, map };
      });
      return { samples, images };
    },
    { fields, capture: process.argv.includes("--capture") },
  );
  if (Object.keys(images).length) {
    await mkdir("test-results/landscape", { recursive: true });
    for (const [name, data] of Object.entries(images))
      await writeFile(`test-results/landscape/${name}.png`, Buffer.from(data, "base64"));
  }
  assert.deepEqual(samples[0], samples.at(-1), "Replaying a seed");
  for (const key of Object.keys(samples[0]))
    assert.equal(new Set(samples.map((s) => s[key])).size, 5, key);
  console.log(
    "Five landscapes reproduced. Checked six simultaneous cutaways, fire, ice, water, ruins, blast, barriers, contact points and overview.",
  );
} finally {
  await browser.close();
}
