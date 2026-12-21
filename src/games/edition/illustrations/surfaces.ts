import { cutout } from "./cutout";
import { art, type Motif } from "./motifs";

// Repeat a short, hand-drawn cross section between the support rails.
const bands = {
  timber: "M1 3Q8 1 16 3T31 3M6 7q6-4 10 0-4 4-10 0",
  planks: "M1 0v10M4 3h2M27 7h2M9 5h10",
  tile: "M1 0v10M16 0v10M0 5h32",
  brick: "M2 0v5M18 5v5M0 5h32",
  dash: "M4 5h18",
  curb: "M0 1h32M2 1v4M12 1v4M22 1v4M4 8h18",
  rail: "M0 2h32M0 8h32M4 1v8M19 1v8",
  stones: "M1 6l2-3h8l2 3-6 2ZM18 5l5-3 6 4-6 2Z",
  paw: "M3 6l5 2M12 6l3 1M18 2l5 2M27 2l3 1",
  ripple: "M0 6q8-7 16 0t16 0",
  reeds: "M1 0l4 8 3-6M18 1l1 6 6-5M9 9h6",
  mud: "M0 3h9l3 5 3-5h7l2 2 3-2h5",
  grid: "M1 0v10M8 0v10M16 0v10M24 0v10M0 5h32",
  spring: "M0 7l8-5 8 5 8-5 8 5",
  slant: "M0 10l10-10M16 10 26 0",
  arrow: "M1 1l8 4-8 4M13 1l8 4-8 4",
  knot: "M2 5q6-8 14 0t14 0q-6-8-14 0T2 5Z",
  scale: "M0 1q8 14 16 0 8 14 16 0",
};
const surfaces: Record<string, [keyof typeof bands, string, string, Motif, Motif]> = {
  board: ["timber", "#cf8641", "#814426", "pinTool", "hammer"],
  wood: ["planks", "#ebb66a", "#84402b", "tree", "leaf"],
  hardwood: ["timber", "#97512e", "#ffbf68", "tree", "axe"],
  "tree branch": ["timber", "#976138", "#643a27", "leaf", "sprout"],
  "wall shelf": ["planks", "#ffca74", "#a56338", "book", "jar"],
  chain: ["knot", "#637584", "#cfe1e9", "lock", "chain"],
  "skateboard deck": ["arrow", "#633562", "#fa7160", "wheel", "bolt"],
  "solar array": ["grid", "#254386", "#74d4fc", "sun", "grid"],
  "solar battery": ["grid", "#285386", "#80cceb", "sun", "battery"],
  "solar charger": ["grid", "#2a488d", "#6ccfe5", "sun", "plug"],
  "solar phone charger": ["grid", "#4254a2", "#77aaff", "mobile", "sun"],
  "solar battery charger": ["grid", "#216891", "#7edfe8", "battery", "plug"],
  "solar charging station": ["grid", "#263773", "#8dbfe7", "house", "plug"],
  "covered bridge": ["spring", "#b33932", "#ffd69c", "bridge", "roof"],
  deck: ["planks", "#c38142", "#693720", "pinTool", "rope"],
  "patio deck": ["tile", "#e18b61", "#994b40", "chair", "palm"],
  step: ["slant", "#637581", "#c6d4cf", "shoe", "up"],
  pavement: ["brick", "#a4adae", "#5c6c77", "shoe", "rock"],
  road: ["dash", "#364854", "#ffca42", "car", "sign"],
  street: ["curb", "#5f6671", "#fff8e7", "lamp", "house"],
  highway: ["rail", "#405569", "#ffcc3b", "car", "forward"],
  track: ["rail", "#896c45", "#bdd3d9", "train", "wheel"],
  path: ["stones", "#e3bf80", "#91683d", "pin", "shoe"],
  trail: ["paw", "#ab7345", "#563621", "paw", "flag"],
  "hiking trail": ["paw", "#8a6044", "#ffe0a1", "boot", "mountain"],
  "nature trail": ["stones", "#789e4c", "#c3d763", "leaf", "bird"],
  "dirt track": ["rail", "#8d4f30", "#eab776", "wheel", "mud"],
  "forest path": ["paw", "#396648", "#ba9e5e", "tree", "tree"],
  "garden path": ["stones", "#99c457", "#e2e2a7", "flower", "butterfly"],
  "dust trail": ["dash", "#d9a767", "#ffe299", "cloud", "shoe"],
  "mud trail": ["paw", "#633c28", "#b67e4e", "boot", "mud"],
  swamp: ["reeds", "#52603c", "#98ae54", "leaf", "mud"],
  wetland: ["ripple", "#3b8875", "#9dcb7b", "bird", "leaf"],
  wetlands: ["reeds", "#328593", "#94d596", "wave", "bird"],
  "salt marsh": ["ripple", "#77a7a0", "#d6f6e1", "sprout", "wave"],
  "mud patch": ["mud", "#ad6634", "#683a23", "mud", "drop"],
  "mud pit": ["stones", "#573d30", "#97603b", "down", "mud"],
  "mud pool": ["ripple", "#73482e", "#daa264", "pool", "mud"],
  "mud wallow": ["mud", "#73431e", "#e3ae67", "pig", "mud"],
  "oil trap": ["ripple", "#132430", "#8158a4", "oil", "alert"],
  "ice rink": ["slant", "#7bdaf6", "#e0fbff", "snow", "shoe"],
  "spring deck": ["spring", "#1c4250", "#ffc942", "up", "planks"],
  "rebound mat": ["arrow", "#c24a67", "#ffe38b", "ball", "up"],
  "vaulting board": ["slant", "#27457c", "#71cfef", "up", "flag"],
  "vault board": ["spring", "#a05b23", "#ffc564", "shoe", "up"],
  "vaulting springboard": ["spring", "#93433f", "#fff3be", "up", "up"],
  "wind turbine blade": ["slant", "#ecf0e4", "#85afbd", "fan", "bolt"],
  sup: ["planks", "#cd8d3c", "#edd095", "paddle", "wave"],
  "boogie board": ["ripple", "#f47643", "#ffed74", "sun", "wave"],
  boogieboard: ["scale", "#344882", "#64dfe1", "wave", "star"],
  "lobster trap": ["grid", "#896342", "#e8b86d", "fish", "lock"],
  "batting club": ["planks", "#e9b96a", "#b46b44", "ball", "hand"],
  "oil pastel": ["slant", "#da4a74", "#ffb5ad", "palette", "drop"],
  "sidewalk chalk": ["dash", "#efe7c0", "#d3b5ff", "brush", "sun"],
  stage: ["planks", "#a65435", "#ffd981", "mask", "mic"],
  floor: ["tile", "#dcaf7f", "#a57246", "shoe", "house"],
  roof: ["scale", "#a54232", "#f2874c", "house", "rain"],
  pipeline: ["tile", "#698699", "#afdded", "gear", "drop"],
  pond: ["ripple", "#3996b7", "#89e0dd", "fish", "leaf"],
};
const paths = new Map<string, Path2D>();
export function surfaceArt(
  c: CanvasRenderingContext2D,
  word: string,
  w: number,
  h: number,
  time: number,
) {
  if (word === "platform") {
    // A continuous timber landing lip over a row of recessed triangular braces.
    // The braces stop inside the beam so they never imply a solid wall below.
    c.save();
    c.scale(w / 396, h / 16);
    c.fillStyle = "#162d3a";
    c.fillRect(-198, -8, 396, 16);
    c.fillStyle = "#ffcb64";
    c.fillRect(-196, -7, 392, 4);
    c.fillStyle = "#fff5d4";
    c.fillRect(-194, -7, 388, 1.5);
    c.fillStyle = "#b6713d";
    c.fillRect(-190, 5, 380, 2);
    c.beginPath();
    for (let i = -180; i < 180; i += 30) {
      c.moveTo(i, -3);
      c.lineTo(i + 15, 5);
      c.lineTo(i + 30, -3);
    }
    c.strokeStyle = "#ed9f4c";
    c.lineWidth = 3;
    c.stroke();
    for (const x of [-195, 181]) {
      c.fillStyle = "#88a9bb";
      c.fillRect(x, -6, 14, 12);
      c.fillStyle = "#162d3a";
      c.fillRect(x + 5, -2, 4, 4);
    }
    c.restore();
    return;
  }
  if (!Object.hasOwn(surfaces, word)) return;
  const [key, base, accent, left, right] = surfaces[word];
  c.save();
  const height = Math.min(14, h * 0.72);
  c.beginPath();
  c.roundRect(-w / 2 + 2, -height / 2, w - 4, height, 3);
  c.clip();
  c.fillStyle = base;
  c.fill();
  let pattern = paths.get(key);
  if (!pattern) {
    pattern = new Path2D(bands[key]);
    paths.set(key, pattern);
  }
  c.save();
  c.scale(1, height / 10);
  c.translate(-w / 2, -5);
  c.strokeStyle = accent;
  c.lineWidth = 2;
  for (let x = 0; x < w; x += 32) {
    c.stroke(pattern);
    c.translate(32, 0);
  }
  c.restore();
  c.fillStyle = "#fff5d4aa";
  c.fillRect(Math.sin(time / 740) * w * 0.29 - 4, -height / 2, 8, 2.5);
  c.restore();
  const r = Math.min(21, h * 1.15);
  cutout(c, art[left], -w * 0.33, 0, r);
  cutout(c, art[right], w * 0.33, 0, r, 0.13 * Math.sin(time / 400));
}
