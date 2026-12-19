import { painter } from "../../games/edition/draw.ts";
import { proof } from "../printing.ts";

// The rest of the print vocabulary shares the base game's live object illustrator.
// Keep the drawing bounded on long matches and never feed user text into HTML.
const blocks = new Map<string, { canvas: HTMLCanvasElement; w: number; h: number } | null>();
function printBlock(c: Canvas, phrase: string) {
  if (!blocks.has(phrase)) {
    if (blocks.size >= 64) blocks.delete(blocks.keys().next().value as string);
    try {
      const idea = proof(phrase);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 192;
      const context = canvas.getContext("2d");
      if (!context) return false;
      painter(context).icon(idea);
      const scale = (192 * 0.84) / Math.max(idea.w, idea.h);
      blocks.set(phrase, { canvas, w: scale * idea.w, h: scale * idea.h });
    } catch {
      blocks.set(phrase, null);
    }
  }
  const block = blocks.get(phrase);
  if (!block) return false;
  const w = 19200 / block.w,
    h = 19200 / block.h;
  c.drawImage(block.canvas, 50 - w / 2, 50 - h / 2, w, h);
  return true;
}

import { brass, brush, type Canvas, ink, ivory, paper, red } from "./brush";
/** Object bounds follow the live body, bottom center at x, y. */
export function drawItem(c: Canvas, x: number, y: number, w: number, h: number, phrase: string) {
  const q = phrase.toLowerCase();
  c.save();
  c.translate(x - w / 2, y - h);
  const { path, line, dot, rect, grad, star } = brush(c);
  const l = Math.min(3, Math.max(1.6, Math.min(w, h) * 0.066));
  const metal = /iron|metal|steel|silver|tray|pan|switch/.test(q);
  const wood = /wood|log|plank|board|bridge|crate|box|barrel|raft/.test(q);
  const paint = q.includes("blue")
    ? "#449af2"
    : q.includes("green")
      ? "#9aca4a"
      : q.includes("purple")
        ? "#d173e0"
        : q.includes("yellow")
          ? brass
          : q.includes("pink")
            ? "#f179a7"
            : metal
              ? "#91a8be"
              : wood
                ? "#bf7341"
                : red;
  const surface = grad(
    0,
    h,
    metal ? "#fbfbff" : wood ? "#ffce8e" : paper,
    paint,
    metal ? "#627388" : wood ? "#804338" : "#ab3027",
  );
  if (/ladder/.test(q)) {
    for (let i = 0; i < h; i += 14) rect(0, i, w, 5, paint, 2, ink, 1.5);
    for (const s of [0, w - 6]) rect(s, 0, 6, h, paint, 2, ink, 1.5);
  } else if (/log|bridge|plank|board|raft|wall/.test(q)) {
    const r = Math.min(w * 0.2, h * 0.43);
    rect(0, 0, w, h, surface, r, ink, l);
    line("#82472a", 1.5, r, h * 0.33, w * 0.68, h * 0.33);
    line("#82472a", 1.5, w * 0.25, h * 0.67, w - r, h * 0.67);
    if (q.includes("log")) {
      dot(w - r, h / 2, r, "#ffce8e", ink, l, h * 0.49);
      dot(w - r, h / 2, r * 0.55, "", "#8f522d", 1.5, h * 0.32);
    }
  } else if (/\b(pin|nail|bolt)\b/.test(q)) {
    if (h >= w) {
      rect(w * 0.28, 0, w * 0.44, h, surface, 3, ink, l);
      rect(0, 0, w, h * 0.32, surface, 3, ink, l);
    } else {
      rect(0, h * 0.26, w, h * 0.5, surface, 3, ink, l);
      rect(0, 0, w * 0.32, h, surface, 3, ink, l);
    }
  } else if (/pan|tray/.test(q)) {
    if (/pan/.test(q)) rect(w * 0.45, 0, w * 0.55, h * 0.23, surface, 5, ink, l);
    rect(0, h * 0.13, w * (q.includes("tray") ? 1 : 0.58), h * 0.87, surface, h * 0.4, ink, l);
  } else if (/switch|button/.test(q)) {
    rect(w * 0.19, 0, w * 0.62, h * 0.73, q.includes("on ") ? "#88d668" : red, 5, ink, l);
    rect(0, h * 0.58, w, h * 0.42, surface, 4, ink, l);
  } else if (/drum|barrel/.test(q)) {
    rect(0, 0, w, h, surface, 6, ink, l);
    for (let i = 0; i < 4; i++)
      line(
        brass,
        l,
        (i * w) / 4,
        h * 0.18,
        ((i + 0.5) * w) / 4,
        h * 0.83,
        ((i + 1) * w) / 4,
        h * 0.18,
      );
    rect(0, 0, w, h * 0.2, ivory, 5, ink, l);
    rect(0, h * 0.81, w, h * 0.19, brass, 5, ink, l);
  } else if (/crate|block|box|parcel|package/.test(q)) {
    rect(0, 0, w, h, surface, 3, ink, l);
    if (/parcel|package/.test(q)) {
      rect(w * 0.41, 0, w * 0.18, h, brass, 0, ink, 1);
      rect(0, h * 0.38, w, h * 0.19, brass, 0, ink, 1);
      dot(w / 2, h / 2, Math.min(w, h) * 0.17, red, ink, l);
    } else for (const a of [0, h]) line(paper, l, 4, a ? h - 4 : 4, w - 4, a ? 4 : h - 4);
  } else if (/basket/.test(q)) {
    rect(0, 0, w, h, "#b9642d", 7, ink, l);
    for (let i = 0; i < 6; i++)
      line(brass, l, ((i + 0.5) * w) / 6, h * 0.24, ((i + 0.5) * w) / 6, h * 0.84);
    rect(0, 0, w, h * 0.28, brass, 5, ink, l);
  } else if (/sled/.test(q)) {
    line(ink, l * 1.8, w * 0.2, 0, w * 0.2, h * 0.9, w * 0.68, h * 0.9, w * 0.68, 0);
    rect(0, 0, w * 0.83, h * 0.35, red, 3, ink, l);
    line(ink, l * 2, 0, h * 0.9, w * 0.85, h * 0.9, w, h * 0.57);
    line(brass, l, 0, h * 0.9, w * 0.85, h * 0.9, w, h * 0.57);
  } else {
    c.scale(w / 100, h / 100);
    if (/heron|bird|duck|crane/.test(q)) {
      const asleep = /sleep|asleep/.test(q) && !q.includes("awake");
      line(ink, 7, 30, 61, 31, 97, 44, 97);
      line(ink, 7, 43, 61, 48, 97, 60, 97);
      path(
        "M2 38 Q37 59 54 39 L53 26 Q38 8 65 6 Q88 9 76 34 Q86 73 47 81 Q7 84 2 38Z",
        ivory,
        ink,
        5,
      );
      path("M7 49L1 67Q30 79 49 53Q34 58 7 49Z", "#42749d", ink, 4);
      path("M75 21L99 29L72 32Z", brass, ink, 4);
      if (asleep) path("M55 21Q61 28 69 20", "", ink, 4);
      else dot(63, 20, 5, ink);
      if (/magnet/.test(q))
        path("M12 17V32A13 13 0 0 0 38 32V17H28V32A3 3 0 0 1 22 32V17Z", red, ink, 4);
    } else if (/cork/.test(q)) {
      path("M4 13H96L82 93Q52 104 18 93Z", "#e9a05d", ink, 5);
      dot(50, 13, 46, "#ffd094", ink, 5, 11);
      for (let i = 0; i < 14; i++)
        dot(27 + ((i * 13) % 50), 29 + ((i * 29) % 56), (i % 3) + 1, "#ab572e");
    } else if (/bell/.test(q)) {
      dot(50, 13, 10, brass, ink, 4);
      dot(50, 86, 12, brass, ink, 4);
      path("M5 83C34 64 4 22 50 17C96 21 67 62 95 83Z", brass, ink, 5);
      path("M30 57Q30 32 44 31", "", ivory, 6);
      line(ink, 4, 14, 73, 86, 73);
    } else if (/light|lamp|lantern/.test(q)) {
      dot(50, 18, 14, "", ink, 5);
      rect(10, 22, 80, 70, q.includes("unlit") ? "#758e99" : "#fff485", 12, ink, 6);
      rect(3, 13, 94, 19, brass, 6, ink, 6);
      rect(4, 78, 92, 18, brass, 5, ink, 6);
      if (!q.includes("unlit")) star(48, 54, 24, ivory);
    } else if (/fruit|apple|orange|snack|food/.test(q)) {
      dot(50, 59, 43, "#ff9128", ink, 6, 38);
      path("M54 25 Q19 31 21 2Q48 0 54 25Z", "#a7cf3e", ink, 5);
      line(ink, 5, 53, 27, 67, 5);
      dot(26, 44, 7, ivory);
    } else if (/magnet$/.test(q)) {
      path("M4 4V57A46 40 0 0 0 96 57V4H66V57A16 14 0 0 1 34 57V4Z", red, ink, 5);
      for (const side of [4, 66]) rect(side, 4, 30, 22, ivory, 2, ink, 4);
    } else if (/swarm|bee/.test(q)) {
      for (const [u, v] of [
        [25, 20],
        [67, 57],
        [24, 84],
      ]) {
        dot(u, v - 9, 11, ivory, ink, 3);
        dot(u, v, 17, brass, ink, 4, 10);
        line(ink, 5, u - 4, v - 10, u - 4, v + 10);
      }
    } else if (/\b(ball|bubble|wheel|stone|rock|boulder)\b/.test(q)) {
      dot(50, 50, 48, /stone|rock|boulder/.test(q) ? "#97a8ae" : paint, ink, 5);
      dot(31, 28, 10, ivory);
    } else if (/paper|letter|news/.test(q)) {
      rect(1, 1, 98, 98, paper, 4, ink, 5);
      for (let i = 0; i < 4; i++) line(ink, i ? 5 : 11, 15, 18 + i * 20, 85, 18 + i * 20);
    } else if (!printBlock(c, q)) {
      // Unillustrated words retain their bounding box and initial on a printer's type block.
      rect(0, 0, 100, 100, paint, 8, ink, 5);
      rect(8, 8, 84, 84, paper, 4, ink, 3);
      c.font = "bold 70px sans-serif";
      c.textAlign = "center";
      c.fillStyle = ink;
      c.textBaseline = "middle";
      c.fillText(q.split(" ").at(-1)?.charAt(0).toUpperCase() ?? "?", 50, 54);
    }
  }
  c.restore();
}
