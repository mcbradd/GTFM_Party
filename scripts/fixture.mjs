import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 5199, strictPort: true } });
await server.listen();
const browser = await chromium.launch();
mkdirSync("test-results/fixture", { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.goto("http://127.0.0.1:5199/GTFM_Party/");
  for (const reduced of [false, true]) {
    const result = await page.evaluate(async (reduced) => {
      const base = "./src/games/gtfm_party/";
      const { drawCourse } = await import(`${base}art.ts`);
      const { drawCast } = await import(`${base}cast.ts`);
      const { create } = await import(`${base}match.ts`);
      const s = create([true]);
      s.phase = "race";
      s.start = 0;
      s.end = 90;
      s.stamps = [
        "fire",
        "water",
        "fiery tree",
        "frozen rock",
        "sticky star",
        "bouncy crate",
        "spike",
        "spring",
      ].map((word, i) => ({ word, cell: i + 1 }));
      s.runners = Array.from({ length: 6 }, () => ({ cell: 0, done: false, wait: 0 }));
      const c = document.createElement("canvas");
      c.width = 1040;
      c.height = 560;
      c.style.cssText =
        "position:fixed;top:10px;left:10px;width:312px;height:168px;z-index:100;image-rendering:auto";
      document.body.append(c);
      const ctx = c.getContext("2d");
      const times = [];
      for (let i = 0; i < 120; i++) {
        const now = performance.now();
        drawCourse(ctx, s);
        drawCast(ctx, s, 0, 1000 + i * 16, reduced);
        times.push(performance.now() - now);
      }
      await new Promise(requestAnimationFrame);
      return times.sort((a, b) => a - b)[113];
    }, reduced);
    console.log({ reduced, p95DrawMs: result });
    await page.screenshot({
      path: `test-results/fixture/overlap-${reduced}.png`,
      clip: { x: 10, y: 10, width: 312, height: 168 },
    });
  }
} finally {
  await browser.close();
  await server.close();
}
