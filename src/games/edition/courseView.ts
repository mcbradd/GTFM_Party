import { courseBounds, type Point, type river } from "./river";

const center = { x: 500, y: 240 };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const minimum = 1000 / (courseBounds.right - courseBounds.left);
const strip = { top: 6, height: 24 };

export function courseView(canvas: HTMLCanvasElement, arena: HTMLElement, cancel: () => void) {
  let x = 500,
    y = 240,
    zoom = 1;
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
    const half = Math.min(240, 240 / zoom);
    y = clamp(y, half, 480 - half);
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
    zoom = 1000 / (right - left);
    x = (left + right) / 2;
  }
  let raceScale = 1;
  function startRace() {
    reset();
    raceScale = 1;
  }
  // Follow only this seat. A small dead zone absorbs steps and landing jitter.
  function follow(player: Point) {
    const scale = clamp((1.5 * canvas.clientHeight) / canvas.clientWidth, 1.35, 2.6);
    zoom = clamp(zoom * (scale / raceScale), minimum, 3);
    raceScale = scale;
    x = clamp(x, player.x + 80 / zoom, player.x + 165 / zoom);
    y = clamp(y, player.y - 42 / zoom, player.y + 42 / zoom);
  }
  function navigate(e: PointerEvent, hudBottom: number) {
    const scale = Math.min(1.25, canvas.clientWidth / 800);
    const fraction =
      0.5 +
      (e.clientX - canvas.getBoundingClientRect().left - canvas.clientWidth / 2) / (300 * scale);
    const py = (e.clientY - hudBottom) / scale;
    if (
      zoom === minimum ||
      fraction < 0 ||
      fraction > 1 ||
      py < strip.top ||
      py > strip.top + strip.height
    )
      return false;
    x = courseBounds.left + fraction * (courseBounds.right - courseBounds.left);
    constrain();
    cancel();
    return true;
  }
  // Show the visible stretch of the course and the direction of distant objectives.
  function overview(ctx: CanvasRenderingContext2D, scene: ReturnType<typeof river>) {
    if (zoom === minimum) return;
    const map = (v: number) =>
      350 + (300 * (v - courseBounds.left)) / (courseBounds.right - courseBounds.left);
    const halfWidth = ((canvas.clientWidth / arena.getBoundingClientRect().width) * 500) / zoom;
    const a = map(Math.max(courseBounds.left, x - halfWidth)),
      b = map(Math.min(courseBounds.right, x + halfWidth));
    ctx.save();
    ctx.fillStyle = "#102636cc";
    ctx.beginPath();
    ctx.roundRect(340, strip.top, 320, strip.height, 12);
    ctx.fill();
    ctx.fillStyle = "#fff8df50";
    ctx.fillRect(350, 16, 300, 4);
    ctx.fillStyle = "#fff8df";
    ctx.fillRect(a, 15, b - a, 6);
    const { near, far, path } = scene.terrain;
    ctx.fillStyle = "#4bcceb";
    ctx.fillRect(map(near), 17, map(far) - map(near), 7);
    if (path) {
      ctx.fillRect(map(path.creek.left), 17, map(path.creek.right) - map(path.creek.left), 7);
      for (const block of path.solids) {
        ctx.fillStyle =
          block.kind === "log" ? "#dc8543" : block.kind === "stone" ? "#fff3ce" : "#8aab75";
        const top =
          block.kind === "log" ? 12 : block.kind === "stone" ? 15 : block.bottom < 320 ? 9 : 13;
        ctx.fillRect(map(block.x), top, map(block.x + block.width) - map(block.x), 20 - top);
      }
    }
    ctx.fillStyle = "#8affcc";
    ctx.fillRect(map(scene.startPoint.x) - 3, 11, 6, 14);
    if (scene.parcel && !scene.collected) {
      ctx.fillStyle = "#ffbd39";
      ctx.fillRect(map(scene.parcel.x) - 5, 13, 10, 10);
    }
    const flag = map(scene.flag.x);
    ctx.fillStyle = "#ff5261";
    ctx.beginPath();
    ctx.moveTo(flag, 10);
    ctx.lineTo(flag + 11, 15);
    ctx.lineTo(flag, 20);
    ctx.fill();
    ctx.fillRect(flag - 1, 10, 2, 16);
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
    apply,
    get overviewBottom() {
      return zoom === minimum ? 0 : strip.top + strip.height;
    },
    overview,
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
