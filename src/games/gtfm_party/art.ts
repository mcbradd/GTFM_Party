import { painter } from "../edition/draw";
import { describe as parseNoun } from "../edition/words";

// Keep the original painter and vocabulary ready before world artwork.

import { drawPlatform, drawSky } from "../../chibinauts/art/world.ts";
import { maps } from "./maps.ts";
import type { Effect, State } from "./types.ts";
import { effect } from "./words.ts";

type Context = CanvasRenderingContext2D;
const ink = "#162d38",
  cream = "#fff5ce",
  mint = "#68ffd3",
  gold = "#ffd34b";
const paths = new Map<string, Path2D>();
// Coordinates within one 80px die-cut tile. Reuse the vector outlines on redraw.
function paper(c: Context) {
  function shape(d: string, fill: string, width = 0, line = ink) {
    let path = paths.get(d);
    if (!path) {
      path = new Path2D(d);
      paths.set(d, path);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (width) {
      c.strokeStyle = line;
      c.lineWidth = width;
      c.stroke(path);
    }
  }
  function box(x: number, y: number, w: number, h: number, r: number, fill: string, width = 0) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    if (width) {
      c.strokeStyle = ink;
      c.lineWidth = width;
      c.stroke();
    }
  }
  return { shape, box, c };
}
type Paper = ReturnType<typeof paper>;
function gate({ box, shape }: Paper, entry: boolean) {
  const color = entry ? mint : gold;
  box(1, 1, 78, 78, 13, color, 2);
  box(8, 19, 64, 54, 6, entry ? "#105950" : "#8c4227", 4);
  shape("M10 22L24 32V62L10 70ZM70 22L56 32V62L70 70Z", color, 3);
  if (entry) {
    shape("M20 6H44V2L59 10L44 18V14H20Z", ink);
    shape("M21 38H40V25L61 46L40 66V54H21Z", mint, 4);
  } else {
    for (let i = 0; i < 8; i++) box(8 + i * 8, 3 + (i % 2) * 7, 8, 7, 0, ink);
    shape("M27 29Q40 22 57 30L55 49Q40 41 27 48Z", cream, 4);
    shape("M29 30H41V37H29ZM41 37H54V46L41 44Z", ink);
    shape("M27 29V63", "", 5, cream);
  }
}
const tones: Record<Effect, string> = {
  solid: "#b1a0dd",
  slow: "#fa9b49",
  reset: "#ff4e58",
  jump: "#b2f657",
  slide: "#72dcff",
  clear: "#c3f6ff",
};
const marks: Record<Effect, string> = {
  solid: "M24 62H56V69H24Z",
  slow: "M18 61Q24 54 32 61T48 61T62 61V68Q56 61 48 68T32 68T18 68Z",
  reset: "M16 56H64L56 71L48 58L40 71L32 58L24 71Z",
  jump: "M18 64L40 53L62 64V72L40 62L18 72Z",
  slide: "M19 58H30L38 65L30 72H19L27 65ZM39 58H50L58 65L50 72H39L47 65Z",
  clear: "M24 62L34 69L56 54L34 61Z",
};
const icons = new Map<string, HTMLCanvasElement>();
function stamp({ box, shape, c }: Paper, word: string, kind: Effect) {
  const noun = word.split(" ").at(-1)!;
  const color = tones[kind];
  box(3, 4, 74, 73, 16, color, 4);
  box(9, 10, 62, 58, 12, ink);
  if (word.includes(" ")) shape("M9 23L23 10H57L71 23V52H9Z", `${color}80`);
  if (kind === "clear") {
    shape("M23 47C34 39 13 34 25 23M39 46C54 34 28 30 42 13M55 45C65 37 48 32 58 24", "", 6, cream);
  } else {
    // Classic encodes modifiers in the frame and effect strip. Use the same
    // underlying noun artwork as creation menus and the river playfield.
    let icon = icons.get(noun);
    if (!icon) {
      icon = document.createElement("canvas");
      icon.width = icon.height = 96;
      painter(icon.getContext("2d")!).icon(parseNoun(noun));
      icons.set(noun, icon);
    }
    c.drawImage(icon, 16, 8, 48, 48);
  }
  box(12, 54, 56, 20, 8, ink);
  shape(marks[kind], color);
}
let board: HTMLCanvasElement | undefined;
let lastLayout = "";
export function drawCourse(c: Context, s: State): void {
  const key = JSON.stringify([s.turn, s.phase, s.start, s.end, s.stamps]);
  if (!board || key !== lastLayout) {
    board = document.createElement("canvas");
    board.width = 1040;
    board.height = 560;
    paintBoard(board.getContext("2d")!, s);
    lastLayout = key;
  }
  c.drawImage(board, 0, 0);
}

export function paintBoard(c: Context, s: State): void {
  const p = paper(c);
  const map = maps[s.turn % maps.length];
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  drawSky(c, 1040, 560, s.turn % maps.length, 0);
  for (let i = 0; i < 91; i++) {
    const x = i % 13,
      y = Math.floor(i / 13);
    c.save();
    c.translate(x * 80, y * 80);
    p.box(1, 1, 78, 78, 8, i % 2 ? "#162d3899" : "#24586a88");
    p.shape("M6 11Q6 6 11 6H69", "", 2, "#ffffff20");
    p.shape("M5 71Q5 75 11 75H70Q75 75 75 69", "", 3, "#170f303f");
    if ((i * 7 + 3) % 11 < 3)
      p.shape(
        "M16 15L19 22L26 25L19 28L16 35L13 28L6 25L13 22ZM30 11L34 15L30 19L26 15Z",
        "#ffffff12",
      );
    if (i % 5 === 1) p.shape("M48 65L65 48M60 65L65 60", "", 3, "#ffffff12");
    if (map.walls.includes(i)) {
      drawPlatform(c, 2, 2, 76, 76, s.turn % maps.length);
      p.box(8, 11, 64, 7, 3, map.color, 2);
    } else if (i === s.start || i === s.end) gate(p, i === s.start);
    else {
      const word = s.stamps.find((a) => a.cell === i)?.word;
      if (word) stamp(p, word, effect(s.stamps, i));
      else if (s.phase === "build" && s.end < 0) {
        if (s.start < 0) p.shape("M31 40H49M40 31V49", "", 5, "#93ffdc99");
        else if (Math.abs(x - (s.start % 13)) + Math.abs(y - Math.floor(s.start / 13)) >= 6)
          p.shape("M40 28L52 40L40 52L28 40Z", "", 5, gold);
      }
    }
    c.restore();
  }
  c.restore();
}
