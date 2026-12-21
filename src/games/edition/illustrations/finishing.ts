import type { Idea } from "../river";
import { cutout } from "./cutout";
import { details } from "./details";
import { art } from "./motifs";
import { vignette } from "./vignette";

const full = new Set([
  "ball",
  "wheel",
  "tire",
  "rock",
  "barrel",
  "toy",
  "bulb",
  "ring",
  "crate",
  "box",
  "cargo",
  "metal",
  "container",
  "load",
  "ice",
  "sandstone",
  "cobblestone",
  "scuba tank",
  "shot",
  "stained glass",
  "stained glass window",
]);
export function fullProp(c: CanvasRenderingContext2D, o: Idea, time: number) {
  if (!full.has(o.word) || o.sampleColor || o.flame || o.rewards || o.locked) return false;
  const [base, detail] = details[o.word];
  c.save();
  c.scale(o.w / 32, o.h / 32);
  const pulse = Math.sin(time / 300);
  if (o.word.startsWith("stained glass")) {
    c.fillStyle = "#162d3a";
    c.fillRect(-16, -16, 32, 32);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = ["#d84e66", "#57c4d2", "#ffce53", "#9972bb"][(i + j * 3) % 4];
        c.fillRect(i * 8 - 15, j * 8 - 15, 6, 6);
      }
    cutout(c, art[detail], 0, 0, 24 + 1.6 * pulse);
  } else {
    cutout(c, art[base], 0, 0, 33);
    cutout(c, art[detail], 8, 7, 12 + pulse * 1.8, pulse * 0.12);
  }
  c.restore();
  return true;
}
// Place detail on an existing moving part or a clear panel on the body.
// Leave the live actuator, flight, sound, heat and race overlays in the painter.
export function finishProp(c: CanvasRenderingContext2D, o: Idea, time: number) {
  if (o.passage || !Object.hasOwn(details, o.word) || full.has(o.word)) return;
  if (o.word === "block" && o.modifiers.some((m) => m !== "fixed")) return;
  const { w, h, word, art: kind } = o;
  const pair = details[word];
  const pulse = Math.sin(time / 330);
  c.save();
  if (word === "wall") {
    c.strokeStyle = "#78472c";
    c.lineWidth = 2;
    for (let j = 1; j < 8; j++) {
      c.beginPath();
      c.moveTo(-w / 2 + 3, (j * h) / 8 - h / 2);
      c.lineTo(w / 2 - 3, (j * h) / 8 - h / 2);
      c.stroke();
      c.fillStyle = "#78472c";
      c.fillRect(j % 2 ? -w / 5 : w / 5, ((j - 1) * h) / 8 - h / 2 + 2, 2, h / 8 - 2);
    }
  }
  if (kind === "gust" || word === "ship mast" || word === "rein") {
    const horizontal = w > h;
    for (let i = 0; i < 2; i++) {
      const position = (i ? 1 : -1) * 0.34;
      cutout(
        c,
        art[pair[i]],
        horizontal ? position * w : 0,
        horizontal ? 0 : position * h,
        Math.min(26, w, h) * (0.91 + 0.09 * pulse),
        pulse * 0.17,
      );
    }
  } else if (kind === "fan") {
    cutout(c, art[pair[0]], -w * 0.32, -h * 0.31, 19, pulse * 0.13);
    cutout(c, art[pair[1]], w * 0.32, h * 0.31, 17);
  } else if (word === "tallboy") {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = "#162d3a";
      c.fillRect(-w * 0.43, -h * 0.45 + i * h * 0.22, w * 0.86, h * 0.22);
      c.fillStyle = i % 2 ? "#ad683f" : "#c47d48";
      c.fillRect(-w * 0.4, -h * 0.43 + i * h * 0.22, w * 0.8, h * 0.19);
      c.fillStyle = "#ffcb53";
      c.fillRect(-8, -h * 0.38 + i * h * 0.22, 16, 5);
    }
    cutout(c, art.shirt, w * 0.25, h * 0.25, 24, pulse * 0.1);
  } else if (kind === "table" && word !== "table") {
    const pew = word.includes("pew");
    c.fillStyle = "#162d3a";
    c.fillRect(-w * 0.36, -h * 0.28, w * 0.72, h * 0.32);
    c.fillStyle = pew ? "#845437" : "#e1a46e";
    c.fillRect(-w * 0.34, -h * 0.25, w * 0.68, h * 0.26);
    const x = pew ? 0 : -w * 0.22;
    c.translate(x, -h * 0.29);
    c.scale(0.77, 0.77);
    vignette(c, pair, time);
  } else if (kind === "table") {
    // Draw a place setting on the front apron.
    c.translate(-w * 0.23, -h * 0.5 + 10);
    c.scale(0.58, 0.58);
    vignette(c, pair, time);
  } else if (kind === "sofa" || kind === "bed") {
    if (word === "chaise longue") {
      c.fillStyle = "#162d3a";
      c.beginPath();
      c.roundRect(-w * 0.41, -h * 0.09, w * 0.89, h * 0.31, 9);
      c.fill();
      c.fillStyle = "#ffdc85";
      c.beginPath();
      c.roundRect(-w * 0.39, -h * 0.06, w * 0.85, h * 0.24, 7);
      c.fill();
      for (let i = 0; i < 4; i++) {
        c.fillStyle = "#c68148";
        c.fillRect(i * w * 0.17 - w * 0.15, -h * 0.05, 4, h * 0.23);
      }
    }
    c.translate(-w * 0.3, -h * 0.1);
    c.scale(0.82, 0.82);
    vignette(c, pair, time);
  } else if (kind === "canvas") {
    c.translate(-w * 0.31, h * 0.3);
    c.scale(0.65, 0.65);
    vignette(c, pair, time);
  } else if (kind === "tree") {
    for (let i = 0; i < 4; i++)
      cutout(
        c,
        art[pair[i % 2]],
        (i - 1.5) * w * 0.17,
        (-0.19 + 0.05 * (i % 2)) * h,
        21,
        pulse * 0.2,
      );
  } else if (
    kind === "net" ||
    kind === "ladder" ||
    kind === "scaffold" ||
    kind === "holds" ||
    kind === "highrise"
  ) {
    c.translate(-w * 0.16, -h * 0.29);
    vignette(c, pair, time);
  } else if (kind === "ramp") {
    c.strokeStyle = "#1784b2";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-w * 0.45, h * 0.45);
    c.lineTo(w * 0.46, -h * 0.4);
    c.stroke();
    for (let i = 0; i < 5; i++) {
      const a = (time / 1450 + i / 5) % 1;
      cutout(c, art.drop, w * (0.44 - 0.89 * a), h * (-0.43 + 0.84 * a), 15);
    }
    c.translate(w * 0.29, h * 0.23);
    vignette(c, pair, time);
  } else if (kind === "bike" || kind === "cart" || kind === "tractor") {
    c.translate(0, h * 0.03);
    c.scale(0.66, 0.66);
    vignette(c, pair, time);
  } else if (word === "door" || word === "gate") {
    c.fillStyle = "#162d3a";
    for (const j of [-1, 1]) c.fillRect(-w * 0.44, j * h * 0.35, w * 0.34, 6);
    cutout(c, art[pair[0]], 0, -h * 0.23, 29);
    cutout(c, art[pair[1]], 6, h * 0.1, 16, pulse * 0.23);
  } else if (
    kind === "plane" ||
    kind === "helicopter" ||
    o.noun === "rocket" ||
    word === "missile"
  ) {
    c.translate(-w * 0.16, h * 0.09);
    c.scale(0.52, 0.52);
    vignette(c, pair, time);
  } else if (word === "button") {
    cutout(
      c,
      art[o.switchedOff ? "play" : "hand"],
      -w * 0.3,
      o.switchedOff ? -h * 0.18 : h * 0.13,
      14 + pulse,
    );
  } else {
    const size = Math.min(1, w / 54, h / 46);
    c.scale(size, size);
    vignette(c, pair, time);
  }
  c.restore();
}
