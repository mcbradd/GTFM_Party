import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { runtime, resolve } from "../item-qa/catalog.mjs";
import { idle } from "../item-qa/simulation.mjs";

// World units map to canvas pixels. Contact poses use the production physics
// tick. No selection pointer, focus label or UI prompt is supplied.
async function fixture({ piece, inputs }) {
  const { river, R } = await import("/src/games/edition/river.ts");
  const { painter } = await import("/src/games/edition/draw.ts");
  await R.init();
  const s = river(),
    canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 420;
  const ctx = canvas.getContext("2d"),
    draw = painter(ctx);
  const sheet = document.createElement("canvas");
  sheet.width = 1600;
  sheet.height = 1260;
  const out = sheet.getContext("2d");
  try {
    s.lineUp();
    const at = { x: 500, y: 280 };
    s.drop(piece, at);
    s.startRace();
    const item = s.props[0];
    if (!item || item.word !== piece.word || s.racers.length !== 6)
      throw Error("Missing shared fixture");
    const top = at.y - piece.h / 2;
    const pickup = !!(
      piece.lootKind ||
      (piece.pickupOnly && (piece.edible || piece.drinkable))
    );
    const frames = [];
    function frame(time) {
      const positions = [];
      for (const [seat, r] of s.racers.entries()) {
        const { x, y } = r.body.translation();
        positions.push([x, y]);
        ctx.reset();
        ctx.translate(400 - x, 0);
        draw(
          s,
          0,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          time,
          { seat, maker: 0, reduced: false },
        );
        out.drawImage(canvas, (seat % 2) * 800, Math.floor(seat / 2) * 420);
      }
      frames.push({
        positions,
        credited: s.racers.map((r) => Number(r.snacks.has(item))).join(""),
        standing: s.racers.map((r) => r.standing === item),
        present: s.props.includes(item),
        png: sheet.toDataURL().split(",")[1],
      });
    }
    s.racers.forEach((r, i) =>
      r.body.setTranslation({ x: 260 + i * 96, y: 200 }, true),
    );
    frame(0);
    if (pickup) {
      for (let wave = 0; wave < 2; wave++) {
        s.racers.forEach((r, i) => {
          if (i % 2 === wave) r.body.setTranslation(at, true);
        });
        s.race(inputs);
        frame(142 + wave * 100);
      }
    } else {
      s.racers.forEach((r, i) =>
        r.body.setTranslation(
          {
            x: 500 + (i - 2.5) * Math.min(26, piece.w / 8),
            y: Math.max(30, top - 32),
          },
          true,
        ),
      );
      for (let i = 0; i < 30; i++) s.race(inputs);
      frame(500);
    }
    return { pickup, top, w: piece.w, h: piece.h, frames };
  } finally {
    s.dispose();
  }
}

export async function scene(row, folder) {
  if (row.library) throw Error("Library-only item has no shared course");
  const g = await runtime();
  let browser;
  try {
    await g.server.listen();
    browser = await chromium.launch();
    const page = await browser.newPage({ serviceWorkers: "block" });
    const origin = g.server.resolvedUrls.local[0];
    await page.route("**/*", (route) => {
      const url = route.request().url();
      if (url === origin)
        return route.fulfill({
          contentType: "text/html",
          body: "<!doctype html>",
        });
      return url.startsWith(origin) ? route.continue() : route.abort();
    });
    await page.goto(origin);
    const result = await page.evaluate(fixture, {
      piece: resolve(g, row),
      inputs: idle,
    });
    for (const [i, f] of result.frames.entries()) {
      f.file = "scene-" + i + ".png";
      writeFileSync(folder + "/" + f.file, Buffer.from(f.png, "base64"));
      delete f.png;
    }
    return result;
  } finally {
    await browser?.close();
    await g.server.close();
  }
}
