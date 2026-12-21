import type { Idea } from "../river";
import { cutout } from "./cutout";
import { art, type Motif } from "./motifs";

const hullPaths = new Map<string, Path2D>();
const fleet: Record<string, [string, string, Motif, number]> = {
  boat: ["M2 12H154L129 32H20Z", "#d99243", "paddle", 1],
  ship: ["M2 14H159L140 31H17ZM35 14V6H99V14M48 6V1H64V6", "#316080", "flag", 1],
  tanker: ["M1 14H157L137 31H12ZM10 14V3H34V14", "#c35743", "tank", 4],
  "oil tanker": ["M2 13H158L145 31H15ZM20 13V2H46V13", "#465462", "barrel", 5],
  "viking ship": ["M2 3Q29 28 153 4L137 29H29Z", "#9f5538", "shield", 6],
  catamaran: [
    "M2 10H154L140 19H7ZM8 24H156L145 32H15ZM37 19H44V24H37ZM96 19H104V24H96Z",
    "#f8e4a1",
    "boat",
    2,
  ],
  "river raft": ["M4 5H153V29H4Z", "#b07c49", "wave", 5],
  "inflatable raft": ["M15 4H146Q169 17 146 30H15Q-9 17 15 4Z", "#ff7c3d", "ring", 4],
  "paddle raft": ["M3 8H154L144 28H11Z", "#ddb151", "paddle", 4],
  "floating dock": ["M2 3H158V15H2ZM4 15H37V30H4ZM122 15H156V30H122Z", "#b8854b", "rope", 1],
  "floating platform": ["M2 3H158V19H2ZM12 19H148V30H12Z", "#6a9fa5", "gear", 3],
  "floating island": ["M1 9Q21-1 43 5Q77 0 158 8L117 30H32Z", "#629a46", "palm", 3],
  "motor launch": ["M7 17L151 9 128 30H15ZM38 16L47 2H82L105 12Z", "#ee6043", "gear", 1],
  hydrofoil: [
    "M4 10H156L125 21H20ZM31 21H39L46 31H31ZM104 21H110L126 31H111Z",
    "#48b0c8",
    "wing",
    2,
  ],
  lifeboat: ["M4 12H154L141 29H24ZM54 12V3H103V12Z", "#ffa139", "life", 3],
  "fishing trawler": ["M2 15L157 12 138 31H21ZM75 15V4H120L126 14Z", "#4a9691", "fish", 3],
};
export function marineArt(c: CanvasRenderingContext2D, o: Idea, time: number, facing?: number) {
  if (!Object.hasOwn(fleet, o.word) || o.sampleColor) return false;
  const [hull, tint, mark, count] = fleet[o.word];
  const raft = o.art === "raft";
  c.save();
  c.scale((facing ?? o.speed) < 0 ? -1 : 1, 1);
  c.save();
  c.scale(o.w / 160, o.h / 34);
  c.translate(-80, -17);
  const path = hullPaths.get(hull) ?? new Path2D(hull);
  hullPaths.set(hull, path);
  c.lineWidth = 3;
  c.strokeStyle = "#162d3a";
  c.fillStyle = tint;
  c.lineJoin = "round";
  c.fill(path);
  c.stroke(path);
  c.clip(path);
  c.fillStyle = raft ? "#fff0ae" : "#fff5d4";
  c.fillRect(0, raft ? 8 : 15, 160, 3);
  c.fillStyle = "#153955";
  c.fillRect(0, 26, 160, 3);
  if (raft) {
    c.fillStyle = "#754732";
    for (let x = 14; x <= 147; x += 31) c.fillRect(x, 1, 4, 32);
  }
  c.restore();
  const sway = Math.sin(time / 350);
  const y = raft ? 0 : o.word === "hydrofoil" ? -2 : o.h * 0.08;
  const size = Math.min(28, o.h * 0.79);
  for (let i = 0; i < count; i++) {
    const x = count === 1 ? 0 : (i / (count - 1) - 0.5) * o.w * 0.56;
    cutout(c, art[mark], x, y, size, 0.11 * Math.sin(time / 320 + i));
  }
  c.fillStyle = "#fff5d4";
  c.fillRect(o.w * 0.29 + 7 * sway, o.h * 0.32, 12, 2);
  c.restore();
  return true;
}
