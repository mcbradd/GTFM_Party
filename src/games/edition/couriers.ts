import { palette, tile } from "./pixelArt";
import type { Point } from "./river";

export const names = ["Pip", "Tack", "Pearl", "Quill", "Snip", "Mallow"];
export const pressColors = ["#ad3326", "#214fa7", "#006661", "#802d77", "#37611c", "#9f4112"];
// Hood highlight, hood, cheek, face. Each costume has its own silhouette
// even when all the jerseys are in shadow.
const dyes = [
  ["#ffab6d", "#ff5939", "#de8258", "#ffce94"],
  ["#a6efff", "#579cff", "#8d4a34", "#ca8050"],
  ["#bcffdf", "#45dab8", "#e6986f", "#ffdfae"],
  ["#ffbcee", "#d76ac6", "#713644", "#af6550"],
  ["#ecff99", "#9fd942", "#cb7646", "#f9b575"],
  ["#ffe58c", "#ff9a46", "#975143", "#db9672"],
];
const crests = [
  [
    "..###.......###",
    "..#hc#.....#hc#",
    "..#hLd#...#cLd#",
    "...#cLd#.#cLd#",
    "...#ccd###ccd#",
    "....#cccccdd#",
  ],
  [
    ".......####",
    ".....##hLLc##",
    "....#hccccccd#",
    "...#hccdddddd#",
    "..#dd##########",
    "..##hLLh#hLLhc#",
  ],
  [".......###", "......#hLc#", ".....#hcccd#", "....#hcc#cd#", "...#hccd#ccd#", "...#hcdd#cccd#"],
  ["..###", "..#LL###", "...#YLLL##", "....#YYLLL#", "...##cYY#L#", "..#hhcc#ccc#"],
  [
    "....##....##",
    "...#hc#..#hc#",
    "...#cc#.#ccd#",
    "....#cd#ccd#",
    "..###ccccc###",
    ".#hhccccccchh#",
  ],
  [
    "....#######",
    "..##hhLLccc##",
    ".#hhccccccccd#",
    ".#cccLLLccccd#",
    "..#ddLYLdddd#",
    "...##ccc####",
  ],
];

function costume(i: number) {
  const [h, c, k, F] = dyes[i];
  const colors = { ...palette, h, c, k, F, d: pressColors[i] };
  const stamp = (rows: string[]) => tile(rows, colors);
  return {
    crest: stamp(crests[i]),
    hood: stamp([
      ".....########.....",
      "...##hhhhhccc##...",
      "..#hhLhcccccccd#..",
      ".#hLhccccccccccd#.",
      ".#hhcc###########.",
      "#hccc#kkkkkkkkkk#.",
      "#hcc#kFFFFFFFFFFk#",
      "#cc#kFFF#FFFFF#FF#",
      "#cd#kFFF#FFFFF#FF#",
      "#dd#kFFF#FFFFF#FF#",
      ".#d#kkFFkFFFFFkFk#",
      ".#dd#kkFFFFFFFFk#.",
      "..#dd###########..",
      "...##yyyyLYYYy#...",
      ".....#########....",
    ]),
    coat: stamp([
      "..#######dd###..",
      ".#yW#hccccYYcd#.",
      "#YWw#cccccYYcd#.",
      "#Www#cccccddcd#.",
      "#wbb#cddddddcd#.",
      ".####bbbbbbYYb#.",
      "....#dddcccddd#.",
      ".....#########..",
    ]),
    boot: stamp([".####.", "#dccc#", "#wwWWW", "######"]),
    hand: stamp([".###.", "#hcc#", "#ccd#", "#dYY#", ".###."]),
    scarf: stamp([".#####", "##YYyy", "#yyww#", ".##y#.", "...#.."]),
    splash: stamp([
      "..f...............f..",
      "f.Af..f......ff..Af.f",
      ".fAffffffffffffffAAf.",
      "..AAaaAAAAAaaaAAAa...",
    ]),
  };
}
const cast: ReturnType<typeof costume>[] = [];
export function courier(
  c: CanvasRenderingContext2D,
  i: number,
  p: Point,
  dir: number,
  stride = 0,
  wet = 0,
  holding = false,
) {
  const a = (cast[i] ??= costume(i));
  const step = Math.round(stride / 2);
  const bob = Math.abs(step) === 2 ? 1 : 0;
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(p.x, p.y);
  c.scale(dir * 2, 2);
  for (const side of [-1, 1]) {
    const lift = side * step > 0 ? 1 : 0;
    c.drawImage(a.boot, side * (3 + step) - 3, 8 - lift);
  }
  c.drawImage(a.hand, holding ? 6 : 4 + step, holding ? -1 : 3 + bob);
  c.drawImage(a.coat, -9, 1 + bob);
  c.drawImage(a.scarf, -12, 1 + bob);
  c.drawImage(a.crest, -9, -16 + bob + (wet ? 2 : 0));
  c.drawImage(a.hood, -9, -12 + bob);
  c.drawImage(a.hand, holding ? 3 : -6 - step, holding ? 1 : 3 + bob);
  if (wet) c.drawImage(a.splash, -10, 8);
  c.restore();
}
export function portrait(i: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const c = canvas.getContext("2d")!;
  c.scale(0.5, 0.5);
  courier(c, i, { x: 32, y: 36 }, 1);
  return canvas.toDataURL();
}
