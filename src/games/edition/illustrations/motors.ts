import type { Idea } from "../river";

// Original vehicle profiles. Physics supplies rider direction and draws the
// spinning wheels separately. The lower 12 units stay clear for those wheels.
const profiles: Record<string, [string, string, string, string]> = {
  car: [
    "M2 42L5 23 28 20 51 3H108L136 21 154 26 158 44Z",
    "M36 20L54 7H74V20ZM79 20V7H105L126 20Z",
    "M48 34H112L103 40H42Z",
    "#ed5740",
  ],
  auto: [
    "M2 43V18L23 2H89L123 24H149L158 33V43Z",
    "M9 20L26 7H63V20ZM69 20V7H89L112 20Z",
    "M3 27H127V31H3Z",
    "#68b6ac",
  ],
  vehicle: [
    "M2 44V6H114L143 23H158V44Z",
    "M8 11H39V27H8ZM44 11H80V27H44ZM85 11H111L135 27H85Z",
    "M54 32H114V40H54Z",
    "#eeb533",
  ],
  crossover: [
    "M2 42L7 10H18V4H94V10H109L132 21 158 25V43Z",
    "M14 15H41V24H14ZM46 15H77V24H46ZM82 15H108L122 24H82Z",
    "M30 36L117 32 110 40H30Z",
    "#83a2b2",
  ],
  shuttle: [
    "M2 44V4H120Q148 4 158 34V44Z",
    "M9 10H30V24H9ZM37 10H59V24H37ZM66 10H91V24H66ZM110 10H130L149 30H110Z",
    "M4 29H102V36H4Z",
    "#f9853b",
  ],
  truck: [
    "M2 43V3H93V33H100V9H137L157 27V44Z",
    "M107 14H133L148 28H107Z",
    "M7 8H86V26H7Z",
    "#da533c",
  ],
  bus: [
    "M2 42V8Q2 2 11 2H151L158 10V43Z",
    "M7 8H25V23H7ZM30 8H48V23H30ZM53 8H71V23H53ZM76 8H94V23H76ZM100 8H118V40H100ZM124 8H152V26H124Z",
    "M5 28H96V32H5ZM124 31H155V35H124Z",
    "#ffb52c",
  ],
  coach: [
    "M2 44V4H121Q151 4 158 35V44Z",
    "M8 9H42V24H8ZM46 9H80V24H46ZM84 9H117V24H84ZM121 9L138 12 150 29H121Z",
    "M14 33L105 27 68 37 134 32 115 40H28Z",
    "#5d82c4",
  ],
  train: [
    "M2 44V3H55V24H64V14H106V6H100V2H134V6H128V14H144V31L158 44Z",
    "M8 9H25V24H8ZM31 9H48V24H31Z",
    "M62 19H140V24H62ZM66 28H140V33H66Z",
    "#d7493b",
  ],
  "cement mixer": [
    "M2 43V34H100V11H140L158 30V44Z",
    "M107 16H137L148 28H107Z",
    "M10 36H95V40H10Z",
    "#ef923b",
  ],
  maglev: [
    "M2 46V6H90Q117 5 157 40L158 46Z",
    "M8 11H36V22H8ZM40 11H68V22H40ZM72 11H99L127 24H72Z",
    "M4 29L142 32 150 39H4Z",
    "#54b3cb",
  ],
  "maglev train": [
    "M2 43V2H101L158 38V46H8Z",
    "M8 7H29V20H8ZM34 7H56V20H34ZM61 7H82V20H61ZM88 7H99L125 24H88Z",
    "M5 36L106 26 132 31 48 41Z",
    "#7c73bc",
  ],
};
const paths = new Map<string, Path2D>();
export function motorArt(c: CanvasRenderingContext2D, o: Idea, time: number, facing?: number) {
  if (!Object.hasOwn(profiles, o.word) || o.respondsToFire) return false;
  const [body, glass, trim, paint] = profiles[o.word];
  c.save();
  c.scale((((facing ?? o.speed) < 0 ? -1 : 1) * o.w) / 160, o.h / 56);
  c.translate(-80, -28);
  const ink = "#162d3a";
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.lineJoin = "round";
  function draw(d: string, color: string, stroke = true) {
    let path = paths.get(d);
    if (!path) {
      path = new Path2D(d);
      paths.set(d, path);
    }
    c.fillStyle = color;
    c.fill(path);
    if (stroke) c.stroke(path);
  }
  draw(body, o.sampleColor ? (o.color ?? paint) : paint);
  draw(glass, "#ace8f2");
  draw(trim, "#fff5d4", false);
  if (o.word === "cement mixer") {
    c.save();
    c.translate(53, 20);
    c.rotate(-0.16);
    draw("M-45-9L-15-17H20L43-5V10L18 17H-20L-45 6Z", "#f5d661");
    c.translate(Math.sin(time / 300) * 5, 0);
    draw("M-33-8L-22-12-8 15H-20ZM-7-15H6L23 12 11 15Z", "#eb5639", false);
    c.restore();
  }
  c.fillStyle = "#ff5832";
  c.fillRect(4, 34, 7, 6);
  c.fillStyle = Math.sin(time / 240) > 0 ? "#ffce53" : "#fff9ca";
  c.fillRect(146, 35, 9, 5);
  c.restore();
  return true;
}
