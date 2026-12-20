import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { resolve } from "./catalog.mjs";

function paint(items) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const draw = window.painter(ctx);
  const plate = document.createElement("canvas");
  plate.width = 304;
  plate.height = 52;
  const caption = plate.getContext("2d", { willReadFrequently: true });
  function tag(p) {
    caption.reset();
    const labels = [];
    const fill = caption.fillText.bind(caption);
    caption.fillText = (text, ...args) => {
      labels.push(text);
      fill(text, ...args);
    };
    const info = window.itemTag(caption, p, { x: 152, y: 49 });
    delete caption.fillText;
    const data = caption.getImageData(0, 0, 304, 52).data;
    let area = 0,
      ink = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]) area++;
      if (data[i] > 210 && data[i + 2] > 175 && data[i + 3] > 220) ink++;
    }
    return { ...info, area, ink, labels, png: plate.toDataURL().split(",")[1] };
  }
  draw.racePixels();
  function frame(p, time, label) {
    ctx.reset();
    ctx.save();
    if (p.opacity < 1) ctx.globalAlpha *= p.opacity;
    const labels = [];
    if (!label) ctx.strokeText = () => {};
    const fill = ctx.fillText.bind(ctx);
    ctx.fillText = (text, ...args) => {
      labels.push(String(text));
      if (label || !/[a-z0-9]/i.test(text)) fill(text, ...args);
    };
    const scale = Math.min(label ? 1 : 4, 100 / Math.max(p.w, p.h));
    ctx.translate(64, 64);
    ctx.scale(scale, scale);
    draw.object(p, { x: 0, y: 0 }, p.initialAngle ?? 0, time);
    ctx.restore();
    delete ctx.strokeText;
    delete ctx.fillText;
    const pixels = ctx.getImageData(0, 0, 128, 128).data;
    let area = 0,
      edge = 0,
      alpha = 0,
      contrast = 0;
    let x0 = 128,
      x1 = 0,
      y0 = 128,
      y1 = 0;
    const mask = new Uint8Array(256);
    const rgb = [0, 0, 0];
    for (let i = 0; i < pixels.length; i += 4) {
      const a = pixels[i + 3];
      if (!a) continue;
      const x = (i / 4) % 128,
        y = i >> 9;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      if (!x || !y || x === 127 || y === 127) edge++;
      area++;
      alpha += a;
      for (let c = 0; c < 3; c++) rgb[c] += pixels[i + c];
      const lum = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
      contrast += (Math.abs(lum - 150) * a) / 255;
      mask[(x >> 3) + 16 * (y >> 3)]++;
    }
    return {
      area,
      edge,
      scale,
      alpha: Math.round(alpha / (area || 1)),
      contrast: Math.round(contrast / (area || 1)),
      rgb: rgb.map((c) => Math.round(c / (area || 1))),
      bounds: area ? [x0, y0, x1, y1] : [],
      mask: Array.from(mask, (v) => (v >= 12 ? "1" : "0")).join(""),
      labels,
      png: canvas.toDataURL().split(",")[1],
    };
  }
  return items.map((p) => {
    if (!p) return null;
    try {
      const result = {
        shown: frame(p, 0, true),
        identity: tag(p),
        idle: frame(p, 0, false),
        later: frame({ ...p, reacting: !!p.objectSpec }, 142, false),
      };
      if (p.objectSpec) result.recovery = frame(p, 0, false);
      return result;
    } catch (e) {
      delete ctx.strokeText;
      delete ctx.fillText;
      return { error: e.stack };
    }
  });
}

export async function render(g, rows, root) {
  mkdirSync(root + "/images", { recursive: true });
  const browser = await chromium.launch({ args: ["--disable-background-networking"] });
  try {
    await g.server.listen();
    const origin = g.server.resolvedUrls.local[0];
    const page = await browser.newPage({ serviceWorkers: "block" });
    await page.route("**/*", (route) => {
      const url = route.request().url();
      if (url === origin)
        return route.fulfill({
          contentType: "text/html",
          body: "<!doctype html><meta charset=utf-8>",
        });
      return url.startsWith(origin) ? route.continue() : route.abort();
    });
    await page.goto(origin);
    await page.evaluate(async () => {
      window.painter = (await import("/src/games/edition/draw.ts")).painter;
      window.itemTag = (await import("/src/games/edition/itemIdentity.ts")).itemTag;
    });
    const views = await page.evaluate(async () => {
      const { river, R } = await import("/src/games/edition/river.ts");
      const { coursePiece } = await import("/src/games/edition/words.ts");
      await R.init();
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 420;
      const ctx = canvas.getContext("2d");
      const draw = window.painter(ctx),
        output = [];
      for (const word of [
        "shirt",
        "building",
        "rubberized block",
        "collectible fan",
        "yellow apple",
        "magnet",
        "fire extinguisher",
      ]) {
        const s = river();
        try {
          s.lineUp();
          s.drop(coursePiece(word), { x: 500, y: 190 });
          s.startRace();
          for (let seat = 0; seat < 6; seat++)
            s.racers[seat].body.setTranslation({ x: 290 + seat * 70, y: 300 }, true);
          for (let seat = 0; seat < 6; seat++) {
            ctx.reset();
            const focus = s.racers[seat].body.translation();
            ctx.translate(400 - focus.x, 0);
            draw(s, 0, undefined, undefined, undefined, undefined, undefined, 0, {
              seat,
              maker: 0,
              reduced: false,
              identify: { x: 500, y: 190 },
            });
            output.push({
              word,
              seat: seat + 1,
              focus: [focus.x, focus.y],
              png: canvas.toDataURL().split(",")[1],
            });
          }
        } finally {
          s.dispose();
        }
      }
      return output;
    });
    for (const [i, v] of views.entries()) {
      v.file = "images/seat-" + i + ".png";
      writeFileSync(root + "/" + v.file, Buffer.from(v.png, "base64"));
      delete v.png;
    }
    const seen = new Set();
    for (let i = 0; i < rows.length; i += 80) {
      const batch = rows.slice(i, i + 80);
      const output = await page.evaluate(
        paint,
        batch.map((r) => (r.name ? resolve(g, r) : null)),
      );
      for (const [k, frames] of output.entries()) {
        if (!frames) continue;
        const row = batch[k];
        row.frames = frames;
        if (frames.error) continue;
        for (const frame of Object.values(frames)) {
          const bytes = Buffer.from(frame.png, "base64");
          const key = createHash("sha256").update(bytes).digest("hex").slice(0, 24);
          const path = root + "/images/" + key + ".png";
          if (!seen.has(key) && !existsSync(path)) writeFileSync(path, bytes);
          seen.add(key);
          frame.key = key;
          delete frame.png;
        }
      }
      if (i % 2000 === 0) console.log("Painted", i + batch.length, "unique PNGs", seen.size);
    }
    return { browser: browser.version(), images: seen.size, views };
  } finally {
    await browser.close();
  }
}
