import { landscapeOverview } from "./landscapeArt";

// Preserve module initialization order.

import { ceiling } from "./collapse";
import { demoCamera } from "./demoCamera";
import { courseBounds, type Point, type river } from "./river";

const center = { x: 500, y: 240 };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const minimum = 480 / (580 - ceiling);
const strip = { left: 766, top: 8, width: 112, height: 94, gutter: 7 };

export function courseView(canvas: HTMLCanvasElement, arena: HTMLElement, cancel: () => void) {
  let x = 500,
    y = 240,
    zoom = 1;
  const overviewScale = () => Math.min(1.25, canvas.clientWidth / 800);
  function screen(e: MouseEvent) {
    const b = arena.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) * 1000) / b.width,
      y: ((e.clientY - b.top) * 480) / b.height,
    };
  }
  const world = (p: Point) => ({ x: x + (p.x - 500) / zoom, y: y + (p.y - 240) / zoom });
  const project = (p: Point) => ({ x: 500 + (p.x - x) * zoom, y: 240 + (p.y - y) * zoom });
  function constrain() {
    x = clamp(x, courseBounds.left + 500 / zoom, courseBounds.right - 500 / zoom);
    if (1000 / zoom > courseBounds.right - courseBounds.left)
      x = (courseBounds.left + courseBounds.right) / 2;
    y = clamp(y, ceiling + 240 / zoom, 580 - 240 / zoom);
  }
  function move(from: Point, to: Point, factor = 1) {
    const anchor = world(from);
    zoom = clamp(zoom * factor, minimum, 3);
    x = anchor.x - (to.x - 500) / zoom;
    y = anchor.y - (to.y - 240) / zoom;
    constrain();
  }
  let buildCenter = center;
  function reset(scene?: ReturnType<typeof river>) {
    if (scene)
      buildCenter = scene.terrain.landscape
        ? { x: courseBounds.left + 500, y: scene.terrain.landscape.start.y - 116 }
        : center;
    x = buildCenter.x;
    y = buildCenter.y;
    zoom = 1;
  }
  function fit(scene: ReturnType<typeof river>) {
    reset(scene);
    const points = [scene.startPoint.x, scene.flag.x, scene.parcel?.x ?? 500];
    for (const piece of scene.props) {
      const at = piece.body.translation().x;
      points.push(at - piece.w / 2, at + piece.w / 2);
    }
    const left = Math.max(courseBounds.left, Math.min(0, Math.min(...points) - 36));
    const right = Math.min(courseBounds.right, Math.max(1000, Math.max(...points) + 36));
    zoom = Math.min(minimum, 1000 / (right - left));
    y = (ceiling + 580) / 2;
    x = (left + right) / 2;
  }
  let raceScale = 1;
  let spectator = demoCamera();
  function startRace(scene: ReturnType<typeof river>) {
    reset(scene);
    raceScale = 1;
    spectator = demoCamera();
  }
  // Follow only this seat. A small dead zone absorbs steps and landing jitter.
  function follow(player: Point, space?: DOMRect) {
    const scale = clamp((1.5 * canvas.clientHeight) / canvas.clientWidth, 1.35, 2.6);
    zoom = clamp(zoom * (scale / raceScale), minimum, 3);
    raceScale = scale;
    x = clamp(x, player.x + 80 / zoom, player.x + 165 / zoom);
    y = clamp(y, player.y - 42 / zoom, player.y + 42 / zoom);
    if (space?.height) {
      // An expanded score strip or wrapped instruction can intrude into
      // the dead zone on short screens. Keep the local body in clear view.
      const box = arena.getBoundingClientRect();
      const unit = (box.width * zoom) / 1000;
      if (!unit) return;
      const center = box.top + box.height / 2;
      const margin = Math.min(space.height / 2, 44 * unit + 6);
      y = clamp(
        y,
        player.y + (center - space.bottom + margin) / unit,
        player.y + (center - space.top - margin) / unit,
      );
    }
  }
  function followDemo(scene: ReturnType<typeof river>, space: DOMRect, dt: number) {
    const flag = scene.flag;
    const distance = (p: Point) => Math.hypot(p.x - flag.x, p.y - flag.y);
    const subjects = scene.racers
      .flatMap((r, seat) => (r.finished ? [] : [{ seat, point: r.body.translation() }]))
      .sort((a, b) => distance(a.point) - distance(b.point))
      .slice(0, 3);
    const leaders = subjects.map(({ point }) => point);
    if (!leaders.length || !space.width || !space.height) return;

    // Give the map a fixed strip on the right, independent of the pack's shape.
    const width = space.width - (strip.width + 2 * strip.gutter) * overviewScale();
    const box = arena.getBoundingClientRect();
    const unit = box.width / 1000;
    if (!unit || width <= 0) return;
    const centerY = space.top + space.height / 2;
    // As the last leaders reach the roof the finish belongs in the
    // clear area too. Never replace a racer or frame a distant flag.
    const nearFinish = leaders.some((p) => distance(p) < 300);
    const frame = spectator(
      leaders,
      { width, height: space.height, centerY, maxScale: 3 * unit },
      dt,
      nearFinish ? flag : undefined,
    );
    zoom = frame.scale / unit;
    x = frame.x + (box.left + box.width / 2 - space.left - width / 2) / frame.scale;
    y = frame.y + (box.top + box.height / 2 - centerY) / frame.scale;
    return subjects.map(({ seat }) => seat);
  }
  function mapLeft(space: DOMRect) {
    return space.right - (strip.left + strip.width + strip.gutter) * overviewScale();
  }
  function navigate(e: PointerEvent, hudBottom: number) {
    const scale = overviewScale();
    const u =
      (500 +
        (e.clientX - canvas.getBoundingClientRect().left - canvas.clientWidth / 2) / scale -
        strip.left) /
      strip.width;
    const v = ((e.clientY - hudBottom) / scale - strip.top) / strip.height;
    if (u < 0 || u > 1 || v < 0 || v > 1) return false;
    x = courseBounds.left + u * (courseBounds.right - courseBounds.left);
    y = ceiling + v * (580 - ceiling);
    zoom = Math.max(1, zoom);
    constrain();
    cancel();
    return true;
  }
  function overview(
    ctx: CanvasRenderingContext2D,
    scene: ReturnType<typeof river>,
    bankX?: number,
    colors?: readonly string[],
    focus = 0,
  ) {
    const { left, top, width, height } = strip;
    const sx = width / (courseBounds.right - courseBounds.left),
      sy = height / (580 - ceiling);
    const mx = (v: number) => left + (v - courseBounds.left) * sx;
    const my = (v: number) => top + (v - ceiling) * sy;
    ctx.save();
    ctx.fillStyle = "#112636da";
    ctx.fillRect(left - 3, top - 3, width + 6, height + 6);
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    const { path, near, far, shelves, ledges } = scene.terrain;
    if (scene.terrain.landscape) {
      landscapeOverview(
        ctx,
        scene.terrain.landscape,
        mx,
        my,
        scene.ecology.nodes,
        scene.racers[focus]?.solved,
      );
    } else {
      ctx.fillStyle = "#89ad69";
      ctx.fillRect(left, my(320), width, 5);
      ctx.fillStyle = "#4bcceb";
      ctx.fillRect(mx(near), my(320), sx * (far - near), 5);
      if (path)
        ctx.fillRect(mx(path.creek.left), my(320), sx * (path.creek.right - path.creek.left), 5);
      if (path && scene.terrain.generation >= 10) {
        for (const p of path.solids) {
          ctx.fillStyle = p.kind === "log" ? "#ecb368" : "#89ad69";
          ctx.fillRect(mx(p.x), my(p.y), sx * p.width, sy * (p.bottom - p.y));
        }
      }
      ctx.fillStyle = "#557078";
      for (const p of shelves)
        for (const b of p.bearings)
          ctx.fillRect(mx(b.x) - 1, my(p.y), 2, my(b.floor) - my(p.y) + 1);
      for (const p of shelves) {
        ctx.fillStyle = p.kind === "left" ? "#ecb368" : "#9abcb4";
        ctx.fillRect(mx(p.x), my(p.y), p.width * sx, 2);
      }
      ctx.fillStyle = "#bdd6ff";
      for (const p of ledges) ctx.fillRect(mx(p.x), my(p.y), p.width * sx, 1);
    }
    const mark = (p: Point, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(mx(p.x) - 2, my(p.y) - 2, 4, 4);
    };
    const parcel = scene.collected ? undefined : scene.parcel;
    ctx.strokeStyle = "#fff1cd";
    ctx.lineWidth = 1;
    const w = ((canvas.clientWidth / arena.getBoundingClientRect().width) * 1000) / zoom;
    const h = ((canvas.clientHeight / arena.getBoundingClientRect().height) * 480) / zoom;
    ctx.strokeRect(mx(x - w / 2), my(y - h / 2), w * sx, h * sy);
    if (bankX !== undefined) {
      ctx.beginPath();
      ctx.arc(mx(bankX), my(320), 6, 0, 2 * Math.PI);
      ctx.strokeStyle = "#102636";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = "#ffdb64";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (colors && !scene.sandbox) {
      const project = (p: Point) => ({ x: mx(p.x), y: my(p.y) });
      const anchors = scene.racers.map((r) => ({
        ...project(r.body.translation()),
        finished: r.finished,
      }));
      const goals = [project(scene.startPoint), project(scene.flag)];
      if (parcel) goals.push(project(parcel));
      mapSeats(ctx, anchors, goals, colors, overviewScale());
    }
    mark(scene.startPoint, "#71ffb8");
    if (parcel) mark(parcel, "#ffcc46");
    if (!scene.sandbox) mark(scene.flag, "#ff5261");
    ctx.restore();
  }
  function apply(ctx: CanvasRenderingContext2D) {
    ctx.translate(500, 240);
    ctx.scale(zoom, zoom);
    ctx.translate(-x, -y);
  }
  const fingers = new Map<number, Point>();
  let origin = center,
    downAt = 0,
    navigating = false,
    canPan = false;
  function gesture() {
    const [a, b] = fingers.values();
    return b
      ? {
          at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
          span: Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)),
        }
      : { at: a, span: 1 };
  }
  function down(e: PointerEvent, empty: boolean) {
    if (e.button !== 0 && e.button !== 1) return true;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, screen(e));
    if (fingers.size === 1) {
      origin = screen(e);
      downAt = e.timeStamp;
      canPan = empty;
      navigating = e.button === 1;
    } else navigating = true;
    if (navigating) cancel();
    return navigating;
  }
  function drag(e: PointerEvent) {
    if (!fingers.has(e.pointerId)) return navigating;
    const before = gesture(),
      p = screen(e);
    fingers.set(e.pointerId, p);
    if (!navigating && canPan) {
      // A deliberate hold keeps the touch placement lens active.
      if (e.pointerType === "touch" && e.timeStamp - downAt > 300) canPan = false;
      else if (Math.hypot(origin.x - p.x, origin.y - p.y) > 8) {
        navigating = true;
        cancel();
      }
    }
    if (navigating) {
      const after = gesture();
      move(before.at, after.at, after.span / before.span);
    }
    return navigating;
  }
  function up(e: PointerEvent) {
    const used = navigating;
    fingers.delete(e.pointerId);
    if (!fingers.size) navigating = false;
    return used;
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (fingers.size) return;
      const at = screen(e);
      move(at, at, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -200, 200) * 0.002));
      cancel();
    },
    { passive: false },
  );
  function key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || fingers.size || e.target instanceof HTMLInputElement)
      return;
    switch (e.key.toLowerCase()) {
      case "+":
      case "=":
        move(center, center, 1.2);
        break;
      case "-":
        move(center, center, 1 / 1.2);
        break;
      case "0":
        reset();
        break;
      case "i":
      case "k":
      case "j":
      case "l": {
        const k = e.key.toLowerCase();
        move(center, {
          x: 500 + (k === "j" ? 60 : k === "l" ? -60 : 0),
          y: 240 + (k === "i" ? 60 : k === "k" ? -60 : 0),
        });
        break;
      }
      default:
        return;
    }
    cancel();
    e.preventDefault();
    return true;
  }
  function pad(p: Gamepad | undefined, dt: number, racing: boolean) {
    if (!p || !document.hasFocus() || fingers.size) return;
    const axis = (n: number) => (Math.abs(n) > 0.2 ? n : 0);
    const dx = axis(p.axes[2]),
      dy = axis(p.axes[3]);
    const dz =
      Number(!!p.buttons[racing ? 3 : 12]?.pressed) - Number(!!p.buttons[racing ? 1 : 13]?.pressed);
    if (!dx && !dy && !dz) return;
    move(center, { x: 500 - dx * dt * 600, y: 240 - dy * dt * 600 }, Math.exp(dz * dt * 1.5));
    return true;
  }
  return {
    world,
    project,
    screen,
    fit,
    reset,
    startRace,
    follow,
    followDemo,
    apply,
    get overviewBottom() {
      return 0;
    },
    overview,
    overviewScale,
    mapLeft,
    navigate,
    down,
    drag,
    up,
    key,
    pad,
    clear() {
      fingers.clear();
      navigating = false;
      cancel();
    },
  };
}

// A badge may move aside when racers coincide. Its line still ends at the
// exact projected position. Keep the whole number inside the map at corners.
function mapSeats(
  ctx: CanvasRenderingContext2D,
  anchors: (Point & { finished: boolean })[],
  goals: Point[],
  colors: readonly string[],
  scale: number,
) {
  const { left, top, width, height } = strip;
  const radius = clamp(6 / scale, 5, 9);
  const columns = Math.floor(width / (2 * radius + 1));
  const rows = Math.floor(height / (2 * radius + 1));
  const slots = Array.from({ length: rows * columns }, (_, index) => ({
    x: left + (((index % columns) + 0.5) * width) / columns,
    y: top + ((Math.floor(index / columns) + 0.5) * height) / rows,
  }));
  const labels = anchors.map((p) => {
    let best = Infinity;
    let slot = 0;
    for (const [index, candidate] of slots.entries()) {
      const distance = (q: Point) => (candidate.x - q.x) ** 2 + (candidate.y - q.y) ** 2;
      const cost = distance(p);
      if (cost >= best || goals.some((q) => distance(q) < (radius + 4) ** 2)) continue;
      const penalty = anchors.some((q) => distance(q) < (radius + 2) ** 2) ? 10000 : 0;
      if (cost + penalty < best) {
        best = cost + penalty;
        slot = index;
      }
    }
    return slots.splice(slot, 1)[0];
  });
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "#fff1cda0";
  ctx.beginPath();
  labels.forEach(({ x, y }, i) => {
    ctx.moveTo(x, y);
    ctx.lineTo(anchors[i].x, anchors[i].y);
  });
  ctx.stroke();
  for (const p of anchors) {
    ctx.fillStyle = "#fff1cd";
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold " + radius * 1.65 + "px system-ui";
  labels.forEach(({ x, y }, i) => {
    const { finished } = anchors[i];
    ctx.strokeStyle = finished ? colors[i] : "#fff1cd";
    ctx.fillStyle = finished ? "#fff1cd" : colors[i];
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = finished ? colors[i] : "#fff";
    ctx.fillText(String(i + 1), x, y);
  });
}
