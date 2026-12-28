import {
  brass,
  brush,
  type Canvas,
  ink,
  ivory,
  paper,
  red,
} from "../../../chibinauts/art/brush.ts";
import { drawExpedition } from "../../../chibinauts/art/index.ts";
import { drawGoal, drawMachine, drawPlatform, drawSky } from "../../../chibinauts/art/world.ts";
import { courier, pressColors } from "../couriers.ts";
import type { Point } from "../matter/solver.ts";
import type { FerryPrint, ferry } from "./opening.ts";
import { toolFor } from "./tools.ts";

type Racer = Point & { vx?: number; vy?: number };
export type FerryView = {
  stage: typeof ferry & { trace: readonly Point[] };
  edits: readonly FerryPrint[];
  style: "GTFM_Party" | "Chibinauts";
  local: number;
  riders?: readonly Racer[];
  run?: boolean;
  aim?: Point;
  seconds?: number;
  fixtures?: (c: Canvas, cam: Camera) => void;
};
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

// Every point is canvas-local CSS px unless explicitly projected from metres.
// Center a short overview in spare vertical space. Only Run follows a rider.
function camera(width: number, height: number, view: FerryView, local: Racer) {
  const { stage, run } = view;
  const padding = !run && width < 640 ? 10 : 0;
  const fit = Math.min((width - 2 * padding) / stage.width, height / stage.height);
  // The fixed-size gate sign hangs below the deck. Reserve the part that
  // would extend beyond world Y=0 in a shallow editor.
  const footer = run ? 0 : Math.max(0, 28 - fit * (stage.to.y - 1.65));
  const scale = run
    ? Math.max(2 * fit, Math.min(width / 17, height / 10))
    : Math.min(fit, (height - footer) / stage.height);
  function origin(size: number, world: number, focus: number) {
    return world * scale <= size
      ? (size - world * scale) / 2
      : clamp(size / 2 - focus * scale, size - world * scale, 0);
  }
  const left = origin(width, stage.width, local.x);
  const bottom = height - footer - origin(height - footer, stage.height, local.y);
  const project = ({ x, y }: Point) => ({ x: left + x * scale, y: bottom - y * scale });
  const unproject = ({ x, y }: Point) => ({ x: (x - left) / scale, y: (bottom - y) / scale });
  return { scale, project, unproject };
}
type Camera = ReturnType<typeof camera>;
function label(c: Canvas, text: string, x: number, y: number, size: number, color = ivory) {
  c.font = `${size}px "Lilita One",system-ui,sans-serif`;
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.fillStyle = color;
  c.fillText(text, x, y);
}

// Distant wheel and mooring share the waterfront palette but never get
// the bright walkable rim of the three real decks.
function harbor(
  c: Canvas,
  cam: Camera,
  style: FerryView["style"],
  time: number,
  w: number,
  h: number,
) {
  const { project, scale } = cam;
  const { dot, line, path, rect, grad } = brush(c);
  const night = style === "Chibinauts";
  const span = Math.max(w, h * 2);
  const skyHeight = Math.max(h, span / 2.25);
  c.save();
  c.translate((w - span) / 2, (h - skyHeight) * 0.29);
  drawSky(c, span, skyHeight, night ? 5 : 0, time);
  c.restore();
  const base = project({ x: 76, y: 3 });
  c.save();
  c.translate(base.x, base.y);
  c.scale(scale / 10, scale / 10);
  c.globalAlpha = night ? 0.57 : 0.5;
  drawMachine(c, 0, 12, 193, 0, time, false);
  line(ink, 4, -165, -26, -58, -86, 0, -86);
  line(ink, 3, -167, -21, -58, -81, 0, -81);
  path("M-196 -44H-129L-123 -19H-203Z", paper, ink, 3);
  rect(-208, -46, 85, 5, "#9b4a35", 3, ink);
  for (let i = 0; i < 4; i++) dot(-188 + i * 16, -33, 4, "#3c656a", ink);
  path("M-229 -20L-204 -21H-106L-120 0H-216Z", "#8a4839", ink, 4);
  line(ink, 9, -115, -37, -115, -12);
  line(brass, 5, -115, -37, -115, -12);
  dot(-115, -40, 6, brass, ink);
  c.restore();
  rect(0, base.y, w, h, grad(base.y, h, "#408896", "#17425a"));
  for (let i = 0; i < 38; i++) {
    const x = (83 * i) % w;
    const y = base.y + ((h - base.y) * ((i * 19) % 43)) / 43;
    line("#b1f6e650", 1.5, x, y, x + 6 + (i % 29), y);
  }
}

// A rubber quay guard, bolted down at the very end of the middle deck.
// In the overview only the painted turn symbol grows beyond the steel.
function fender(c: Canvas, cam: Camera, view: FerryView) {
  const p = guardBounds(view.stage, cam.project, cam.scale);
  if (!p) return;
  const { width: w, height: h } = p;
  const { rect, line, dot, grad } = brush(c);
  const night = view.style === "Chibinauts";
  c.save();
  c.translate(p.x, p.y);
  rect(0, 0, w, h, ink);
  rect(w * 0.08, w * 0.08, w * 0.84, h - w * 0.16, night ? "#635489" : "#35777a", w * 0.11);
  rect(w * 0.2, w * 0.15, w * 0.58, h - w * 0.3, ink, w * 0.12);
  for (const y of [w * 0.14, h - w * 0.66]) {
    rect(0.05 * w, y, 0.9 * w, 0.52 * w, grad(y, y + 0.52 * w, paper, brass, "#af5c30"), 0.08 * w);
    for (const x of [0.22, 0.78]) dot(w * x, y + w * 0.26, 0.07 * w, ink);
  }
  for (const sign of [-1, 1]) {
    for (const d of [1.04, 1.37]) {
      const y = h / 2 + sign * d * w;
      line(night ? "#ab9bdf" : "#69c3b7", w * 0.095, 0.3 * w, y, 0.7 * w, y);
    }
  }
  const arm = Math.max(3, w * 0.25);
  const x = w / 2,
    y = h / 2;
  if (view.stage.from.x > view.stage.to.x) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  line(ink, arm * 0.68 + 2, x + arm, y - arm * 1.45, x - arm, y, x + arm, y + arm * 1.45);
  line(ivory, arm * 0.68, x + arm, y - arm * 1.45, x - arm, y, x + arm, y + arm * 1.45);
  c.restore();
}

function docks(c: Canvas, cam: Camera, { stage, style }: FerryView) {
  const { scale, project } = cam;
  const { line, dot } = brush(c);
  for (const deck of stage.decks) {
    if (deck.y + deck.height / 2 > stage.height || deck.x < 0 || deck.x > stage.width) continue;
    const p = project({ x: deck.x - deck.width / 2, y: deck.y + deck.height / 2 });
    if (deck.id === (stage.from.x > stage.to.x ? 8 : 7)) continue;
    c.save();
    c.translate(p.x, p.y);
    c.scale(scale / 32, scale / 32);
    const width = deck.width * 32;
    for (let x = 38; deck.height >= 1 && x < width - 24; x += 184) {
      line(ink, 12, x - 25, 26, x, 53, x + 25, 26);
      line("#985033", 6, x - 25, 26, x, 53, x + 25, 26);
      line(ink, 18, x, 25, x, 62);
      line("#955541", 11, x, 25, x, 60);
      dot(x, 48, 3, brass);
    }
    drawPlatform(c, 0, 0, width, 32 * deck.height, style === "Chibinauts" ? 6 : 0, false, {
      pitch: 57,
      phase: 5,
    });
    c.restore();
  }
  const end = project(stage.to);
  drawGoal(c, end.x, end.y + 0.615 * scale, Math.max(36, scale * 3.1));
}

// Follow the certified trace, including both curved drops. Arrow orientation
// comes from successive samples rather than a user's intended shortcut.
function road(c: Canvas, cam: Camera, view: FerryView) {
  const { project, scale } = cam;
  const points = view.stage.trace;
  const size = clamp(scale * 0.34, 2.7, 6);
  const target = view.aim && project(view.aim);
  const marks: { p: Point; angle: number }[] = [];
  let previous = project(points[0]);
  let distance = 0;
  c.save();
  c.beginPath();
  c.moveTo(previous.x, previous.y);
  for (let i = 1; i < points.length; i++) {
    const p = project(points[i]);
    c.lineTo(p.x, p.y);
    const dx = p.x - previous.x,
      dy = p.y - previous.y;
    distance += Math.hypot(dx, dy);
    if (distance > Math.max(40, scale * 7.5)) {
      marks.push({ p, angle: Math.atan2(dy, dx) });
      distance = 0;
    }
    previous = p;
  }
  c.lineWidth = size + 2;
  c.strokeStyle = ink;
  c.stroke();
  c.lineWidth = size - 1;
  c.setLineDash([size * 1.5, size * 1.3]);
  c.strokeStyle = "#ffdf72";
  c.stroke();
  c.setLineDash([]);
  const { line } = brush(c);
  for (const { p, angle } of marks) {
    if (target && Math.hypot(p.x - target.x, p.y - target.y) < Math.max(24, scale * 2.5)) continue;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(angle);
    const arm = size * 1.22;
    for (const [color, weight] of [
      [ink, size + 3],
      [ivory, size],
    ] as const) {
      line(color, weight, -arm, -arm, 0, 0, -arm, arm);
    }
    c.restore();
  }
  c.restore();
}

const toolIcons = {
  spring: ["#ff543c", "M-10 1L10 5L-10 9H10 M-8 -11L0 -19L8 -11"],
  fan: ["#59d7c9", "M-15 -9H12 M-10 -15H2 M5 -16L13 -9L5 -3"],
  glider: ["#96e5f5", "M-15 -10Q0 -27 15 -10L0 -6Z M0 -6V0"],
  drill: ["#ffc65c", "M-10 -18H10L0 -4Z M-8 -12L7 -15 M-5 -7L5 -10"],
  boots: ["#fd99ac", "M-8 -19H1L2 -11L11 -8V-5H-8Z M-15 -14H-10"],
  anchor: ["#b4b1ff", "M0 -21V-5 M-6 -16H6 M-12 -11Q0 2 12 -11"],
} as const;
function toolMarker(c: Canvas, cam: Camera, print: FerryPrint) {
  const [fill, icon] = toolIcons[toolFor(print.stamp.phrase) ?? "spring"];
  const p = cam.project(print.body),
    w = print.body.width * cam.scale;
  const { path, rect } = brush(c);
  c.save();
  c.translate(p.x, p.y);
  c.scale(Math.max(17, w) / 40, Math.max(17, w) / 40);
  for (const [color, weight] of [
    [ink, 7],
    ["#ffce58", 3],
  ] as const) {
    path(icon, "", color, weight);
  }
  rect(-20, -3, 40, 6, fill, 2, ink, 2);
  rect(-16, -2, 27, 1.5, paper);
  c.restore();
}

function aimMark(c: Canvas, p: Point, scale: number, run = false) {
  const { line, dot } = brush(c);
  const r = run ? clamp(scale * 0.45, 10, 18) : clamp(scale * 1.4, 12, 34);
  for (const [color, w] of [
    [ink, 5],
    ["#89fff0", 2.5],
  ] as const) {
    dot(p.x, p.y, r, "", color, w);
    for (const sign of [-1, 1]) {
      line(color, w, p.x + sign * (r - 3), p.y, p.x + sign * (r + 5), p.y);
      line(color, w, p.x, p.y + sign * (r - 3), p.x, p.y + sign * (r + 5));
    }
  }
  if (!run) dot(p.x, p.y, 2.4, ivory, ink, 1.5);
}

function guardBounds(
  stage: FerryView["stage"],
  project: (p: Point) => Point,
  scale: number,
  minWidth = 0,
) {
  const deck = stage.decks.find((d) => d.id === (stage.from.x > stage.to.x ? 8 : 7));
  if (!deck) return;
  const { x, y } = project(deck);
  const width = Math.max(minWidth, deck.width * scale),
    height = deck.height * scale;
  return { x: x - width / 2, y: y - height / 2, width, height };
}

function mapBounds(w: number, stage: FerryView["stage"], localX: number, cam: Camera) {
  const width = clamp(w * 0.23, w < 365 ? 90 : 100, 225);
  const height = (width * stage.height) / stage.width;
  const guard = guardBounds(stage, cam.project, cam.scale);
  const overlaps =
    guard &&
    guard.x + guard.width > w - width - 28 &&
    guard.x < w &&
    guard.y < height + 28 &&
    guard.y + guard.height > 6;
  return { x: localX > w * 0.6 || overlaps ? 15 : w - width - 15, y: 15, width, height };
}

function crew(
  c: Canvas,
  cam: Camera,
  view: FerryView,
  riders: readonly Racer[],
  w: number,
  h: number,
) {
  const { rect, dot, line } = brush(c);
  const draw = view.style === "Chibinauts" ? drawExpedition : courier;
  function avatar(seat: number, x: number, sole: number, size: number, pose = true) {
    const { vx = 0, vy = 0 } = riders[seat];
    c.save();
    c.translate(x, sole);
    c.scale(size / 54, size / 54);
    draw(
      c,
      seat,
      { x: 0, y: -24 },
      vx < 0 ? -1 : 1,
      view.seconds,
      0,
      false,
      pose && Math.abs(vx) > 0.1,
      pose && Math.abs(vy) > 0.2 ? "jump" : undefined,
    );
    c.restore();
  }
  const size = Math.max(view.run ? 32 : 22, cam.scale * 1.27);
  const people = riders.map((point, seat) => ({ ...cam.project(point), seat }));
  // The local silhouette remains at the exact contact. Fan *portraits*
  // out on a single leader for overlapping riders instead of moving feet.
  const groups: (typeof people)[] = [];
  for (const p of [people[view.local], ...people.filter((p) => p.seat !== view.local)]) {
    if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue;
    const group = groups.find(([q]) => Math.hypot(q.x - p.x, q.y - p.y) < size * 0.58);
    if (group) group.push(p);
    else groups.push([p]);
  }
  const map = mapBounds(w, view.stage, people[view.local].x, cam);
  const occupied = view.run
    ? [{ x: map.x - 9, y: map.y - 9, width: map.width + 18, height: map.height + 18 }]
    : [];
  const guard = guardBounds(view.stage, cam.project, cam.scale);
  if (guard) occupied.push(guard);
  for (const [rider] of groups) {
    occupied.push({
      x: rider.x - size * 0.5,
      y: rider.y + cam.scale * 0.61 - size,
      width: size,
      height: size,
    });
  }
  for (const { body } of view.edits) {
    const p = cam.project(body);
    const width = Math.max(17, body.width * cam.scale);
    occupied.push({
      x: p.x - width * 0.54,
      y: p.y - width * 0.58,
      width: width * 1.08,
      height: width * 0.9,
    });
  }
  for (const group of groups.reverse()) {
    const [p] = group;
    const sole = p.y + cam.scale * 0.61;
    const local = p.seat === view.local;
    if (local) dot(p.x, sole, size * 0.45, ink, ivory, 1.5, 3);
    avatar(p.seat, p.x, sole, size);
    const top = sole - size;
    const many = group.length > 1;
    const pitch = many ? clamp(Math.min(w / 13, top - 34), 23, 40) : 24;
    const width = group.length * pitch + 6;
    const height = many ? pitch + 18 : 23;
    const beside = top < height + 12;
    const offset = beside ? (width / 2 + size * 0.7) * (p.x < w / 2 ? 1 : -1) : 0;
    const center = (x: number) => clamp(x, 10 + width / 2, w - 10 - width / 2);
    let x = center(p.x + offset);
    let y = clamp(top - height - 10, 8, h - height - 5);
    let linked = true;
    if (view.run || view.riders) {
      // Never displace a rider to fit portraits. Move the banner to free
      // space above or behind the pack, reserving each group as it lands.
      const clear = (cx: number, cy: number) =>
        occupied.every(
          (b) =>
            cx + width / 2 + 4 < b.x ||
            cx - width / 2 - 4 > b.x + b.width ||
            cy + height + 4 < b.y ||
            cy - 4 > b.y + b.height,
        );
      if (!clear(x, y)) {
        linked = false;
        const behind = center(p.x - size * 0.7 - width / 2);
        const ahead = center(p.x + size * 0.7 + width / 2);
        const candidates = [x, behind, ahead, center(0), center(w)];
        for (const row of [8, y, h - height - 8]) {
          const free = candidates.find((cx) => clear(cx, row));
          if (free !== undefined) {
            x = free;
            y = row;
            break;
          }
        }
      }
      occupied.push({ x: x - width / 2, y, width, height });
    }
    if (linked)
      line(ink, 3, clamp(p.x, x - width / 2 + 12, x + width / 2 - 12), y + height, p.x, top - 1);
    rect(x - width / 2, y, width, height, ink, 10, local ? brass : ivory, 2);
    for (const [i, { seat }] of group.toSorted((a, b) => a.seat - b.seat).entries()) {
      const cx = x + (i - (group.length - 1) / 2) * pitch;
      if (many) avatar(seat, cx, y + pitch - 1, pitch - 4, false);
      const cy = y + height - 11;
      dot(
        cx,
        cy,
        9,
        pressColors[seat],
        seat === view.local ? brass : ivory,
        seat === view.local ? 3 : 1,
      );
      label(c, String(seat + 1), cx, cy, 14);
    }
  }
}

function inset(
  c: Canvas,
  cam: Camera,
  view: FerryView,
  riders: readonly Racer[],
  w: number,
  h: number,
) {
  const { rect, line, dot } = brush(c);
  const { x, y, width, height } = mapBounds(w, view.stage, cam.project(riders[view.local]).x, cam);
  const scale = width / view.stage.width;
  rect(x - 9, y - 9, width + 18, height + 18, "#112837e6", 9, ivory, 1.5);
  for (const deck of view.stage.decks) {
    if ((deck.width < 2 && deck.id < 8) || deck.y > view.stage.height) continue;
    const left = x + (deck.x - deck.width / 2) * scale;
    line(
      paper,
      2,
      left,
      y + height - deck.y * scale,
      left + deck.width * scale,
      y + height - deck.y * scale,
    );
  }
  const guard = guardBounds(
    view.stage,
    (p) => ({ x: x + p.x * scale, y: y + height - p.y * scale }),
    scale,
    2,
  );
  if (guard) rect(guard.x, guard.y, guard.width, guard.height, brass);
  const start = cam.unproject({ x: 0, y: 0 });
  rect(
    x + start.x * scale,
    y + height - start.y * scale,
    (w / cam.scale) * scale,
    (h / cam.scale) * scale,
    "#fffacf22",
    2,
    brass,
    1,
  );
  dot(x + view.stage.to.x * scale, y + height - view.stage.to.y * scale, 3, red, ivory, 1);
  const marks = riders.map((r, seat) => ({
    x: x + r.x * scale,
    y: y + height - r.y * scale,
    seat,
  }));
  const dots: typeof marks = [];
  const coversGuard = (cx: number, cy: number) =>
    guard &&
    cx > guard.x - 5 &&
    cx < guard.x + guard.width + 5 &&
    cy > guard.y - 5 &&
    cy < guard.y + guard.height + 5;
  for (const p of marks) {
    let cx = p.x,
      cy = p.y;
    for (
      let i = 0;
      coversGuard(cx, cy) || dots.some((q) => Math.hypot(cx - q.x, cy - q.y) < 8.5);
      i++
    ) {
      const radius = 9 * (1 + Math.floor(i / 6));
      const angle = (i * Math.PI) / 3;
      cx = p.x + radius * Math.cos(angle);
      cy = p.y + radius * Math.sin(angle);
    }
    dots.push({ x: cx, y: cy, seat: p.seat });
    line(ivory, 1, p.x, p.y, cx, cy);
  }
  for (const p of dots) {
    dot(
      p.x,
      p.y,
      3.6,
      pressColors[p.seat],
      p.seat === view.local ? brass : ivory,
      p.seat === view.local ? 2 : 1,
    );
  }
}

// The caller sets the CSS size, drives the clock and owns all pointer input.
// Drawing never claims a print or changes the authoritative world.
export function paintFerry(canvas: HTMLCanvasElement, view: FerryView) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  const riders = view.riders ?? Array<Racer>(6).fill(view.stage.from);
  if (!w || !h || riders.length !== 6 || !riders[view.local])
    throw new RangeError("Invalid ferry view");
  const width = Math.round(w * ratio),
    height = Math.round(h * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Canvas unavailable");
  const cam = camera(w, h, view, riders[view.local]);
  c.save();
  c.setTransform(width / w, 0, 0, height / h, 0, 0);
  harbor(c, cam, view.style, view.seconds ?? 0, w, h);
  docks(c, cam, view);
  road(c, cam, view);
  const { rect } = brush(c);
  for (const [text, p, sign] of [
    ["START", cam.project(view.stage.from), 1],
    ["EXIT", cam.project(view.stage.to), -1],
  ] as const) {
    const x = p.x + sign * (view.stage.from.x > view.stage.to.x ? -28 : 28),
      y = p.y + cam.scale * 1.65 + 14;
    rect(x - 26, y - 10, 52, 20, ink, 4, ivory, 1.4);
    label(c, text, x, y, 14);
  }
  if (view.run) fender(c, cam, view);
  if (view.run && view.aim) aimMark(c, cam.project(view.aim), cam.scale, true);
  for (const print of view.edits) toolMarker(c, cam, print);
  view.fixtures?.(c, cam);
  crew(c, cam, view, riders, w, h);
  // A minimum-size portrait can span the entire guard in the proof overview.
  if (!view.run) fender(c, cam, view);
  if (view.aim) {
    const p = cam.project(view.aim);
    if (!view.run) aimMark(c, p, cam.scale);
    else brush(c).dot(p.x, p.y, 2.4, ivory, ink, 1.5);
  }
  if (view.run) inset(c, cam, view, riders, w, h);
  c.restore();
  return cam;
}
