import { maps } from "./maps.ts";
import type { Effect, State } from "./types.ts";
import { effect } from "./words.ts";

type Context = CanvasRenderingContext2D;
const ink = "#20152f",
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
  return { shape, box };
}
type Paper = ReturnType<typeof paper>;
const star = "M40 12L48 28L66 31L53 44L56 61L40 53L24 61L27 44L14 31L32 28Z";
const motifs = [
  "M21 26H59V35Q49 40 59 45V52H21V45Q31 40 21 35ZM44 29V34M44 38V42M44 46V50",
  "M34 26H46M34 50H46M40 50V56M30 30Q20 38 30 46H50Q60 38 50 30ZM37 31Q33 38 37 45M43 31Q47 38 43 45",
  "M40 20L55 38L40 56L25 38ZM40 30L47 38L40 46L33 38Z",
  "M21 24L61 31L37 54L35 41ZM35 41L61 31L42 46L37 54",
  "M46 21Q47 31 58 33Q47 35 46 45Q44 35 34 33Q44 31 46 21ZM34 40L23 51M42 46L33 55",
  "M48 23A16 16 0 1 0 56 44Q36 46 48 23ZM55 24V34M50 29H60",
];
function wall({ box, shape }: Paper, color: string, turn: number) {
  box(1, 3, 78, 77, 13, ink);
  box(4, 4, 72, 71, 10, color);
  box(4, 11, 72, 64, 10, "#28163477");
  box(4, 3, 72, 63, 10, color, 3);
  shape("M9 19V14Q9 8 15 8H56L51 12H16Z", cream);
  shape("M12 62L67 12V57L61 62Z", "#ffffff22");
  box(14, 17, 52, 42, 8, "#30183f22");
  shape(motifs[turn], "", 3.5, "#402142");
  shape("M11 25V50M69 25V50", "", 3, cream);
}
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
function stamp({ box, shape }: Paper, word: string, kind: Effect) {
  const noun = word.split(" ").at(-1);
  const color = tones[kind];
  box(3, 4, 74, 73, 16, color, 4);
  box(9, 10, 62, 58, 12, ink);
  if (word.includes(" ")) shape("M9 23L23 10H57L71 23V52H9Z", `${color}80`);
  if (kind === "clear") {
    shape("M23 47C34 39 13 34 25 23M39 46C54 34 28 30 42 13M55 45C65 37 48 32 58 24", "", 6, cream);
  } else
    switch (noun) {
      case "rock":
        shape("M13 46L22 23L43 14L60 23L67 46L52 55H26Z", "#827bb4", 3);
        shape("M13 46L22 23L43 14L60 23L35 28Z", "#d1cafa");
        shape("M35 28L60 23L51 47L26 53Z", "#aba7df");
        break;
      case "tree":
        box(34, 33, 12, 24, 2, "#dc8a51", 3);
        shape("M40 10L62 34H54L67 48H13L26 34H18Z", "#45d593", 3);
        shape("M40 13L23 32H30L20 45H40Z", "#c6ef68");
        break;
      case "crate":
        box(17, 13, 46, 41, 5, "#f69c49", 3);
        box(24, 20, 32, 27, 1, "#a45132", 2);
        shape("M23 19L57 48M23 48L57 19", "", 6, "#ffcb78");
        break;
      case "fire":
        shape("M39 55Q9 52 24 22L32 32Q42 21 35 8Q51 11 53 29L60 20Q72 55 39 55Z", "#ff4a35", 3);
        shape("M40 30Q60 54 40 54Q24 54 40 30Z", gold);
        break;
      case "spike":
        shape("M12 51L22 22L30 42L40 11L50 42L58 22L68 51Z", cream, 3);
        shape("M22 30L29 49H22ZM40 21L50 49H40ZM58 30L65 49H58Z", "#a0a6e9");
        break;
      case "water":
        shape("M40 11Q79 55 40 55Q1 55 40 11Z", "#39befc", 3);
        shape("M30 37Q28 44 36 47", "", 5, cream);
        break;
      case "mud":
        shape(
          "M13 40Q11 31 27 31Q31 19 45 25Q55 20 57 33Q78 44 55 51H25Q12 51 13 40Z",
          "#bb6539",
          3,
        );
        shape("M23 40L30 38M37 32H43M47 43H54", "", 5, "#ffc07d");
        box(22, 17, 9, 9, 5, "#d88e50");
        break;
      case "ice":
        shape("M18 23L32 13H62V42L48 52H18Z", "#409ce1", 3);
        shape("M18 23H48V52H18Z", "#8ce9fc");
        shape("M18 23L32 13H62L48 23ZM18 38L33 23H40L18 45Z", cream);
        break;
      case "spring":
        shape("M24 49L56 42L24 34L56 25", "", 7, cream);
        box(15, 13, 50, 13, 5, "#f65d87", 3);
        break;
      case "star":
        shape(star, gold, 3);
        shape("M40 17V38L19 32L34 30Z", cream);
    }
  box(12, 54, 56, 20, 8, ink);
  shape(marks[kind], color);
}
export function drawCourse(c: Context, s: State): void {
  const p = paper(c);
  const map = maps[s.turn % maps.length];
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  c.fillStyle = ink;
  c.fillRect(0, 0, 1040, 560);
  for (let i = 0; i < 91; i++) {
    const x = i % 13,
      y = Math.floor(i / 13);
    c.save();
    c.translate(x * 80, y * 80);
    p.box(1, 1, 78, 78, 8, i % 2 ? "#493865" : "#40335d");
    p.shape("M6 11Q6 6 11 6H69", "", 2, "#ffffff20");
    p.shape("M5 71Q5 75 11 75H70Q75 75 75 69", "", 3, "#170f303f");
    if ((i * 7 + 3) % 11 < 3)
      p.shape(
        "M16 15L19 22L26 25L19 28L16 35L13 28L6 25L13 22ZM30 11L34 15L30 19L26 15Z",
        "#ffffff12",
      );
    if (i % 5 === 1) p.shape("M48 65L65 48M60 65L65 60", "", 3, "#ffffff12");
    if (map.walls.includes(i)) wall(p, map.color, s.turn % maps.length);
    else if (i === s.start || i === s.end) gate(p, i === s.start);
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
