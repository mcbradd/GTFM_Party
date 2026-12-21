import { ceiling } from "./collapse";
import { courseBounds, type Point, type river } from "./river";

const center = { x: 500, y: 240 };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const minimum = 480 / (480 - ceiling);
const strip = { left: 766, top: 8, width: 112, height: 94 };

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
    y = clamp(y, ceiling + 240 / zoom, 480 - 240 / zoom);
  }
  function move(from: Point, to: Point, factor = 1) {
    const anchor = world(from);
    zoom = clamp(zoom * factor, minimum, 3);
    x = anchor.x - (to.x - 500) / zoom;
    y = anchor.y - (to.y - 240) / zoom;
    constrain();
  }
  function reset() {
    x = 500;
    y = 240;
    zoom = 1;
  }
  function fit(scene: ReturnType<typeof river>) {
    reset();
    const points = [scene.startPoint.x, scene.flag.x, scene.parcel?.x ?? 500];
    for (const piece of scene.props) {
      const at = piece.body.translation().x;
      points.push(at - piece.w / 2, at + piece.w / 2);
    }
    const left = Math.max(courseBounds.left, Math.min(0, Math.min(...points) - 36));
    const right = Math.min(courseBounds.right, Math.max(1000, Math.max(...points) + 36));
    zoom = Math.min(minimum, 1000 / (right - left));
    y = (ceiling + 480) / 2;
    x = (left + right) / 2;
  }
  let raceScale = 1;
  let demoBounds: { left: number; right: number; top: number; bottom: number } | undefined;
  function startRace() {
    reset();
    raceScale = 1;
    demoBounds = undefined;
  }
  // Follow only this seat. A small dead zone absorbs steps and landing jitter.
  function follow(player: Point) {
    const scale = clamp((1.5 * canvas.clientHeight) / canvas.clientWidth, 1.35, 2.6);
    zoom = clamp(zoom * (scale / raceScale), minimum, 3);
    raceScale = scale;
    x = clamp(x, player.x + 80 / zoom, player.x + 165 / zoom);
    y = clamp(y, player.y - 42 / zoom, player.y + 42 / zoom);
  }
  function followDemo(scene: ReturnType<typeof river>, space: DOMRect, dt: number) {
    const flag = scene.flag;
    const distance = (p: Point) => Math.hypot(p.x - flag.x, p.y - flag.y);
    const leaders = scene.racers
      .filter((r) => !r.finished)
      .map((r) => r.body.translation())
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, 3);
    if (!leaders.length || !space.width || !space.height) return;

    // Widen immediately on an overtake, but ease inward so close races don't flicker.
    const xs = leaders.map((p) => p.x);
    const ys = leaders.map((p) => p.y);
    const bounds = {
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
    };
    if (demoBounds) {
      const decay = Math.exp(-10 * dt);
      bounds.left += Math.min(0, demoBounds.left - bounds.left) * decay;
      bounds.right += Math.max(0, demoBounds.right - bounds.right) * decay;
      bounds.top += Math.min(0, demoBounds.top - bounds.top) * decay;
      bounds.bottom += Math.max(0, demoBounds.bottom - bounds.bottom) * decay;
    }
    demoBounds = bounds;

    // Pad the racers and their badges, then fit in the unobstructed HUD space.
    const width = bounds.right - bounds.left + 200;
    const height = bounds.bottom - bounds.top + 200;
    const box = arena.getBoundingClientRect();
    const unit = box.width / 1000;
    if (!unit) return;

    // A narrow group fits beside the overview. Wider groups use the space below it.
    const mapScale = overviewScale();
    const mapLeft = canvas.clientWidth / 2 + (strip.left - center.x - 3) * mapScale;
    const mapBottom = (strip.top + strip.height + 3) * mapScale;
    const besideWidth = 2 * (mapLeft - (space.left + space.width / 2));
    const beside = Math.min(besideWidth / width, space.height / height);
    const below = (space.height - mapBottom) / height;
    const scale = Math.min(3 * unit, space.width / width, Math.max(beside, below));
    const inset = Math.min(mapBottom, space.height - height * scale);
    const centerY = space.top + (space.height + inset) / 2;
    zoom = scale / unit;
    x = (bounds.left + bounds.right) / 2;
    y = (bounds.top + bounds.bottom) / 2 - (centerY - box.top - box.height / 2) / scale;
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
    y = ceiling + v * (480 - ceiling);
    zoom = Math.max(1, zoom);
    constrain();
    cancel();
    return true;
  }
  function overview(ctx: CanvasRenderingContext2D, scene: ReturnType<typeof river>) {
    const { left, top, width, height } = strip;
    const sx = width / (courseBounds.right - courseBounds.left),
      sy = height / (480 - ceiling);
    const mx = (v: number) => left + (v - courseBounds.left) * sx;
    const my = (v: number) => top + (v - ceiling) * sy;
    ctx.save();
    ctx.fillStyle = "#112636da";
    ctx.fillRect(left - 3, top - 3, width + 6, height + 6);
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    const { path, near, far, shelves, ledges } = scene.terrain;
    ctx.fillStyle = "#89ad69";
    ctx.fillRect(left, my(320), width, 5);
    ctx.fillStyle = "#4bcceb";
    ctx.fillRect(mx(near), my(320), sx * (far - near), 5);
    if (path)
      ctx.fillRect(mx(path.creek.left), my(320), sx * (path.creek.right - path.creek.left), 5);
    ctx.fillStyle = "#557078";
    for (const p of shelves)
      for (const b of p.bearings) ctx.fillRect(mx(b.x) - 1, my(p.y), 2, my(b.floor) - my(p.y) + 1);
    for (const p of shelves) {
      ctx.fillStyle = p.kind === "left" ? "#ecb368" : "#9abcb4";
      ctx.fillRect(mx(p.x), my(p.y), p.width * sx, 2);
    }
    ctx.fillStyle = "#bdd6ff";
    for (const p of ledges) ctx.fillRect(mx(p.x), my(p.y), p.width * sx, 1);
    const mark = (p: Point, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(mx(p.x) - 2, my(p.y) - 2, 4, 4);
    };
    mark(scene.startPoint, "#71ffb8");
    if (scene.parcel && !scene.collected) mark(scene.parcel, "#ffcc46");
    if (!scene.sandbox) mark(scene.flag, "#ff5261");
    ctx.strokeStyle = "#fff1cd";
    ctx.lineWidth = 1;
    const w = ((canvas.clientWidth / arena.getBoundingClientRect().width) * 1000) / zoom;
    const h = ((canvas.clientHeight / arena.getBoundingClientRect().height) * 480) / zoom;
    ctx.strokeRect(mx(x - w / 2), my(y - h / 2), w * sx, h * sy);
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
