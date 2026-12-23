import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

// For an exact source comparison extract "git archive 0dc15b99 src" under
// test-results/h20-source and set GUIDE_REFERENCE=1. The contact and label
// checks also run in shallow checkouts without the historical branch.
const server = await createServer({
  server: { host: "127.0.0.1", port: 5192, strictPort: true, hmr: false },
  preview: { port: 4192 },
});
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route("**/guide-check", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<canvas width="1000" height="500"></canvas>',
    }),
  );
  await page.goto(new URL("guide-check", server.resolvedUrls.local[0]).href);
  const count = await page.evaluate(async (compare) => {
    const { opening } = await import("./src/chibinauts/paint.ts");
    const original =
      compare && (await import("./test-results/h20-source/src/chibinauts/paint.ts")).opening;
    const { wheelAt } = await import("./src/chibinauts/wheel.ts");
    const canvas = document.querySelector("canvas");
    const labels = [];
    const c = canvas.getContext("2d");
    const text = c.fillText.bind(c);
    c.fillText = (label, ...args) => {
      labels.push(label);
      text(label, ...args);
    };
    // The shared sky now paints cable lanterns where the old banner had
    // pennants. Compare the two overlays over the same full-size background.
    let backdrop;
    const image = c.drawImage.bind(c);
    c.drawImage = (layer, ...args) => {
      if (layer.width !== 1800 || layer.height !== 900) throw Error("Unexpected background scale");
      backdrop = layer;
      image(layer, ...args);
    };
    let frames = 0;
    for (const style of ["GTFM_Party", "Chibinauts"]) {
      document.documentElement.dataset.presentation = style;
      for (const log of [false, true]) {
        for (const tick of [0, 118, 119, 358, 359, 365, 366, 720]) {
          const seconds = (tick + 0.1) / 240;
          const stamp = `${style} / ${log ? "log" : "cork"} / ${tick}`;
          const sample = wheelAt(log ? "log" : "cork", seconds);
          const before = JSON.stringify(sample);
          labels.length = 0;
          backdrop = undefined;
          opening(c, seconds, log);
          if (JSON.stringify(sample) !== before) throw Error(`Contact mutated: ${stamp}`);
          if (labels.includes("Splash!") !== (log && tick >= 359)) throw Error(`Splash: ${stamp}`);
          if (labels.includes("CORK · delivered") !== (!log && tick >= 366))
            throw Error(`Landing: ${stamp}`);
          if (labels.includes("LOG · jammed") !== (log && tick >= 359))
            throw Error(`Jam: ${stamp}`);
          if (original) {
            const source = canvas.cloneNode();
            const context = source.getContext("2d");
            const draw = context.drawImage.bind(context);
            context.drawImage = (_layer, ...args) => draw(backdrop, ...args);
            original(context, seconds, log);
            if (source.toDataURL() !== canvas.toDataURL()) throw Error(`Image differs: ${stamp}`);
          }
          frames++;
        }
      }
    }
    return frames;
  }, process.env.GUIDE_REFERENCE === "1");
  assert.equal(count, 32);
  assert.equal(await page.locator("body > *").count(), 1);
  assert.equal(await page.locator("canvas").count(), 1);
  console.log(
    "H20 paint",
    count,
    "frames across two styles",
    process.env.GUIDE_REFERENCE === "1" ? "matched 0dc15b99 on shared sky" : "passed",
  );
} finally {
  await browser.close();
  await server.close();
}
