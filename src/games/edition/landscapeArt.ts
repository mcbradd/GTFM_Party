import { brass, brush, type Canvas, ink, ivory, paper } from "../../chibinauts/art/brush";
import { groundY, type Landscape } from "./landform.ts";
import { type Landmark, landmark } from "./landmarkArt.ts";
import { type Season, season, sky } from "./landscapeSky.ts";
import { rangeFor } from "./random.ts";

type Point = { x: number; y: number };
type View = ReturnType<typeof sky>;

function water(c: Canvas, land: Landscape, t: number) {
  const { left, right, water: y, floor } = land.lake;
  const { grad, rect, line, dot, star, path } = brush(c);
  const width = right - left;
  const depth = floor - y;
  const rand = rangeFor(land.seed, 815);
  rect(left, y, width, depth, grad(y, floor, "#38dedb", "#1688b2", "#235080", "#192d5b"));
  c.save();
  c.beginPath();
  c.rect(left, y, width, depth);
  c.clip();
  for (let x = left - 210; x < right; x += rand(52, 147)) {
    const w = rand(8, 69);
    c.fillStyle = grad(y, floor, "#c5fff532", "#9affff00");
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w, y);
    c.lineTo(x + w + depth * 0.41, floor);
    c.lineTo(x + depth * 0.36, floor);
    c.fill();
  }
  for (let i = 0; i < width * 0.21; i++) {
    const x = rand(left, right);
    const phase = t / 1000 + rand(0, 36);
    const cy = y + ((rand(0, depth) - ((t * 0.012) % depth) + depth) % depth);
    if (i % 4 === 0) dot(x + 4 * Math.cos(phase), cy, rand(2, 5), "#79e3ed37", "#befff69c", 1.2);
    else if (i % 4 === 1) star(x, cy, 3 + Math.sin(phase) * 2, "#bdffed92");
    else {
      const py = y + rand(5, Math.min(depth, 105));
      line("#b8fff880", rand(1, 3), x, py, x + rand(7, 49) + 5 * Math.sin(phase), py);
    }
  }
  for (let x = left; x < right; x += rand(25, 95)) {
    c.save();
    c.translate(x, floor);
    c.scale(rand(5, 14) / 10, rand(6, 18) / 10);
    path(
      "M-18 0Q-9 -19 -23 -36Q-4 -32 -6 -11Q-17 -50 1 -59Q-5 -44 4 -24Q8 -39 20 -41Q9 -25 12 0Z",
      "#179292",
      "#1f4162",
      2,
    );
    c.restore();
  }
  rect(left, y, width, 4, "#c5fff5");
  c.restore();
}

function earth(c: Canvas, land: Landscape, view: View, p: Season) {
  const { ground } = land;
  const { line, rect, path, dot } = brush(c);
  const outline = new Path2D();
  for (const point of ground) outline.lineTo(point.x, point.y);
  const body = new Path2D(outline);
  const bottom = Math.max(land.bottom, view.bottom) + 5;
  body.lineTo(land.right, bottom);
  body.lineTo(land.left, bottom);
  body.closePath();
  c.save();
  c.clip(body);
  c.fillStyle = p.shadow;
  c.fill(body);
  c.lineJoin = "round";
  for (const [width, tint] of [
    [260, `${p.rock}55`],
    [113, `${p.rock}88`],
    [63, p.rock],
  ] as const) {
    c.lineWidth = width;
    c.strokeStyle = tint;
    c.stroke(outline);
  }
  // Cut strata and weathered inclusions are anchored in world space.
  // Cull whole cells; sharing a stream across cells would shift the
  // texture whenever a racer pans past the edge of a cliff.
  for (
    let row = Math.floor(Math.max(view.top - 95, land.top) / 86);
    row * 86 < view.bottom + 84;
    row++
  ) {
    const y = row * 86;
    const rand = rangeFor(land.seed, 2300 + row);
    c.save();
    c.translate(0, y);
    c.beginPath();
    const shift = rand(0, 130);
    for (let x = land.left - 180 + shift; x <= land.right + 220; x += 160)
      c.lineTo(x, rand(-28, 28));
    c.strokeStyle = "#18102a36";
    c.lineWidth = rand(14, 42);
    c.stroke();
    for (
      let col = Math.floor((Math.max(view.left, land.left) - 159) / 145);
      col * 145 < Math.min(view.right, land.right);
      col++
    ) {
      const rocks = rangeFor(land.seed, 5000 + row * 100 + col);
      c.save();
      c.translate(col * 145 + rocks(0, 82), rocks(-8, 64));
      c.scale(rocks(5, 17) / 10, rocks(6, 18) / 10);
      if (rocks(0, 10) > 1) {
        path("M0 0L8 -9L32 -12L44 -5L47 2L37 9L12 11Z", "#190e2d40");
        path("M0 0L8 -9L32 -12L44 -5L22 -3L17 2Z", "#ffefba2f");
        path("M47 14L55 7L65 9L71 15L50 17Z", "#ffefba38");
      } else {
        path("M0 0L9 -9L15 -3L23 -19L34 -12L30 2L18 10Z", p.shadow);
        path("M4 0L10 -5L15 4Z M15 4L24 -15L28 -10L24 0Z", "#ffce72a8");
      }
      c.restore();
    }
    c.restore();
  }
  // Horizontal caps must cover the shoulder of a cliff on either side.
  for (const vertical of [true, false])
    for (let i = 1; i < ground.length; i++) {
      const from = ground[i - 1],
        to = ground[i];
      if (
        to.x < view.left - 55 ||
        from.x > view.right + 55 ||
        Math.min(from.y, to.y) > view.bottom + 34 ||
        Math.max(from.y, to.y) < view.top - 55
      )
        continue;
      const rand = rangeFor(land.seed, 1250 + i);
      const dx = to.x - from.x,
        dy = to.y - from.y;
      const size = Math.hypot(dx, dy);
      const cliff = !dx;
      if (cliff !== vertical) continue;
      const beach =
        from.y === land.lake.floor && from.x >= land.lake.left && to.x <= land.lake.right;
      c.save();
      c.translate(from.x, from.y);
      c.rotate(Math.atan2(dy, dx));
      if (cliff) {
        rect(0, 0, size, 28, "#3b213c81");
        for (let x = rand(13, 25); x < size - 15; x += rand(35, 63)) {
          const w = rand(10, 27);
          line(ink, 5, x, 3, x + 6, w, x + 14, w + 3);
          line("#ffd298", 3, x, 4, x + 4, w);
          line("#20183461", 2, x + 13, 11, x + 23, 19);
        }
      } else {
        const cap = beach ? "#ffd48c" : p.grass;
        rect(-1, 0, size + 2, 18, ink);
        rect(-1, 0, size + 2, 15, cap);
        rect(-1, 9, size + 2, 6, "#21365336");
        for (let x = 6; x < size - 8; x += rand(15, 39)) {
          const r = rand(4, 9);
          dot(x, 15, r, cap, ink, 1.5, r * 0.75);
          rect(x - r - 1, 4, 2 * r + 2, 10, cap);
          line("#3347374d", 2, x - 1, 17, x + 2, 16);
          if (!beach) line("#27593e85", 1.7, x + 5, 8, x + 8, 12, x + 11, 6);
          line("#fff8cfad", 2, x, 5, x + rand(4, 13), 5);
        }
      }
      c.restore();
    }
  c.lineWidth = 6;
  c.strokeStyle = ink;
  c.stroke(outline);
  for (const [i, shelf] of [land.start, land.finish].entries()) {
    const { x, y, width: w } = shelf;
    rect(x, y, w, 30, ink, 4);
    rect(x + 3, y + 3, w - 6, 11, i ? "#fff0c1" : "#ffd15a", 2);
    for (let dx = 13; dx < w - 16; dx += 24) {
      if (i) rect(x + dx, y + 3, 12, 11, ink);
      else line(ink, 3, x + dx, y + 5, x + dx + 5, y + 9, x + dx, y + 12);
      dot(x + dx + 4, y + 22, 2.4, brass);
    }
  }
  c.restore();
}

type Challenge = Landscape["challenges"][number];

function sign(c: Canvas, kind: Challenge["kind"], x: number, y: number, done: boolean) {
  const { rect, line, path } = brush(c);
  c.save();
  c.translate(x, y);
  c.rotate(Math.PI / 4);
  rect(-17, -17, 34, 34, done ? "#73ec9f" : "#ffcd45", 5, ink, 3);
  c.rotate(-Math.PI / 4);
  if (done) line(ink, 4, -9, 1, -2, 8, 10, -6);
  else if (kind === "hill") path("M-12 7L9 -6V7Z M-7 0L2 -6L-4 -8Z", ink);
  else if (kind === "lake") path("M-10 -2Q-6 -6 -2 -2T8 -2M-10 5Q-6 1 -2 5T8 5", "", ink, 3);
  else path("M-10 8L1 8V-10H10V10H-10Z M-7 4V-4H-11L-6 -10L-1 -4H-5V4Z", ink);
  c.restore();
}

// Render the unsolved boundary through *all* altitudes, then mask it with
// actual terrain. Pilots above the shore see the same signal as swimmers.
function current(c: Canvas, ch: Challenge, view: View, time: number) {
  const { line, path, dot } = brush(c);
  const { kind, right: x } = ch;
  if (x < view.left || x - 75 > view.right) return;
  const color = kind === "lake" ? "#6ef6ff" : kind === "hill" ? "#ffd469" : "#ff986e";
  const wind = c.createLinearGradient(x - 56, 0, x, 0);
  wind.addColorStop(0, `${color}00`);
  wind.addColorStop(1, `${color}ac`);
  c.fillStyle = wind;
  c.fillRect(x - 56, view.top, 56, view.bottom - view.top);
  line(`${ink}9a`, 5, x, view.top, x, view.bottom);
  line(color, 2, x, view.top, x, view.bottom);
  for (let i = Math.floor((view.top - 48) / 46); i * 46 < view.bottom + 56; i++) {
    const y = i * 46;
    const phase = (time * 0.00073 + i * 1.34) % 1;
    const shift = (phase + 1) % 1;
    c.save();
    c.translate(x - 6 - 42 * shift, y - 6 * Math.sin(shift * 6));
    c.globalAlpha *= Math.sin(shift * Math.PI);
    if (kind === "lake") {
      dot(-4, 0, 5, `${color}9a`, ivory);
      dot(7, -7, 3, ivory);
    } else if (kind === "hill") {
      path("M20 0H-9C-25 0 -13 -17 -8 -9 M5 6H-1Q-13 5 -10 12", "", `${ink}a6`, 5);
      path("M20 0H-9C-25 0 -13 -17 -8 -9 M5 6H-1Q-13 5 -10 12", "", ivory, 2);
    } else {
      dot(4, -2, 6, color, ink, 1.5);
      dot(-6, 8, 4, ivory);
    }
    c.restore();
    if (i % 5 === 0) sign(c, kind, x - 28, y, false);
  }
}

export function landscapeBack(
  c: Canvas,
  land: Landscape,
  time: number,
  racers: readonly Point[],
  nodes: readonly Landmark[] = land.features,
  solved?: ReadonlySet<string>,
) {
  c.save();
  const view = sky(c, land);
  const p = season(land.seed);
  if (
    land.lake.left < view.right &&
    land.lake.right > view.left &&
    land.lake.water < view.bottom &&
    land.lake.floor > view.top
  )
    water(c, land, time);
  for (const ch of land.challenges) if (!solved?.has(ch.kind)) current(c, ch, view, time);
  earth(c, land, view, p);
  const { line, dot } = brush(c);
  for (const ch of land.challenges) {
    // Offset inland when the next section begins on the boundary of
    // the previous one. Keep the post planted on the real hill.
    const x = ch.left + (ch.kind === "lake" ? 0 : 34);
    const y = ch.kind === "hill" ? groundY(land, x) : ch.y;
    line(ink, 9, x, y - 4, x, y - 60);
    line(paper, 4, x, y - 4, x, y - 60);
    sign(c, ch.kind, x, y - 69, !!solved?.has(ch.kind));
  }
  for (const n of nodes) {
    const margin = n.width / 2 + 130;
    if (
      !n.spray &&
      (n.x + margin < view.left ||
        n.x - margin > view.right ||
        n.y + 130 < view.top ||
        n.y - n.height - 128 > view.bottom)
    )
      continue;
    landmark(c, n, p, land.seed, time, racers);
  }
  // Draw *every* halo before drawing *any* racer. Overlapping cutaways
  // cannot cancel or put a competing player's halo over my face.
  for (const r of racers) {
    const obscured = nodes.some(
      (n) =>
        !n.ruined &&
        Math.abs(n.x - r.x) < n.width / 2 + 18 &&
        r.y + 23 > n.y - n.height &&
        r.y - 31 < n.y,
    );
    if (obscured) dot(r.x, r.y - 4, 33, "#f3ffefab", ivory, 2, 36);
  }
  c.restore();
}

export function landscapeFront(
  c: Canvas,
  land: Landscape,
  time: number,
  racers: readonly Point[],
  _nodes?: readonly Landmark[],
  _solved?: ReadonlySet<string>,
) {
  const { left, right, water: y } = land.lake;
  c.save();
  const { dot, line } = brush(c);
  // Small foam caps and wakes leave heads, tags and immersed tools clear.
  for (let x = left + 9; x < right - 10; x += 31) {
    if (racers.some((r) => Math.abs(r.x - x) < 31 && Math.abs(r.y - y) < 34)) continue;
    const lift = 1.5 * Math.sin(time * 0.004 + x * 0.15);
    line(ivory, 2, x - 5, y + 1 + lift, x + 6, y + 1 + lift);
  }
  for (const r of racers) {
    if (r.x < left || r.x > right || Math.abs(r.y - y) > 26) continue;
    for (const side of [-1, 1]) {
      dot(r.x + side * 23, y, 8, "#88fff5", ivory, 2, 2);
      dot(r.x + side * 25, y - 6 + 2 * Math.sin(time * 0.008), 2, ivory);
    }
  }
  c.restore();
}

export function landscapeOverview(
  c: Canvas,
  land: Landscape,
  mx: (x: number) => number,
  my: (y: number) => number,
  nodes: readonly Landmark[] = land.features,
  solved?: ReadonlySet<string>,
) {
  c.save();
  const { rect, line, dot } = brush(c);
  const { ground, lake, start, finish } = land;
  const surface = new Path2D();
  for (const { x, y } of ground) surface.lineTo(mx(x), my(y));
  const area = new Path2D(surface);
  area.lineTo(mx(land.right), my(land.bottom));
  area.lineTo(mx(land.left), my(land.bottom));
  area.closePath();
  c.fillStyle = "#5f504b";
  c.fill(area);
  c.strokeStyle = "#bce584";
  c.lineWidth = 1.25;
  c.stroke(surface);
  rect(
    mx(lake.left),
    my(lake.water),
    mx(lake.right) - mx(lake.left),
    my(lake.floor) - my(lake.water),
    "#44d6ec",
  );
  for (const n of nodes) {
    if (n.ruined) continue;
    const x = mx(n.x - n.width / 2);
    const top = my(n.y - n.height);
    rect(
      x,
      top,
      Math.max(1, mx(n.x + n.width / 2) - x),
      my(n.y) - top,
      n.burn ? "#ff743c" : n.kind === "tree" ? "#65c897" : "#ffc36b",
    );
  }
  for (const p of [start, finish])
    line(p === start ? "#71ffb8" : "#ff5261", 2, mx(p.x), my(p.y), mx(p.x + p.width), my(p.y));
  for (const ch of land.challenges) {
    const done = !!solved?.has(ch.kind);
    const x = mx(ch.left);
    dot(x, my(ch.y) - 2, 2.4, done ? "#73ec9f" : "#ffcd45", ink, 1);
  }
  c.restore();
}
