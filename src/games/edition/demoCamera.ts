import type { Point } from "./river";

const axis = (value: number) => ({ value, goal: value, speed: 0 });
type Axis = ReturnType<typeof axis>;
type Viewport = { width: number; height: number; centerY: number; maxScale: number };
const margin = 38; // Keep the whole sprite in view even during a sudden change of leaders.

// Exact critically damped spring. Come to a complete stop at subpixel distances.
function ease(a: Axis, dt: number, rate: number, epsilon: number, reach = Infinity) {
  if (a.value === a.goal && !a.speed) return;
  const error = Math.max(-reach, Math.min(reach, a.value - a.goal));
  const change = a.speed + rate * error;
  const decay = Math.exp(-rate * dt);
  a.value += (error + change * dt) * decay - error;
  a.speed = (a.speed - rate * change * dt) * decay;
  if (Math.abs(a.value - a.goal) < epsilon && Math.abs(a.speed) < rate * epsilon) {
    a.value = a.goal;
    a.speed = 0;
  }
}

function pan(a: Axis, middle: number, span: number, size: number, scale: number, dt: number) {
  // Start at the outer sixth. Follow through to a smaller window so a runner
  // moving steadily in one direction doesn't start and stop the camera.
  const visible = size / scale;
  const edge = Math.abs(a.value - middle) + span / 2;
  if (edge > visible / 3 || (a.speed !== 0 && edge > visible * 0.28)) {
    const slack = Math.max(0, visible * 0.21 - span / 2);
    a.goal = Math.max(middle - slack, Math.min(middle + slack, a.goal));
  }
  ease(a, dt, 14, 0.5 / scale);
  const limit = Math.max(0, (visible - span) / 2 - margin);
  if (Math.abs(a.value - middle) > limit) {
    a.value = middle + Math.sign(a.value - middle) * limit;
    if (a.speed * (middle - a.value) < 0) a.speed = 0;
  }
}

export function demoCamera() {
  let shot: { x: Axis; y: Axis; lens: Axis; viewport: Viewport } | undefined;
  let together = 0;
  let lastCount = 0;

  return (leaders: Point[], viewport: Viewport, dt: number, finish?: Point) => {
    const { width, height, centerY, maxScale } = viewport;
    const xs = leaders.map((p) => p.x);
    const ys = leaders.map((p) => p.y);
    if (finish) {
      xs.push(finish.x - 67, finish.x);
      ys.push(finish.y - 38);
    }
    const left = Math.min(...xs),
      right = Math.max(...xs);
    const top = Math.min(...ys),
      bottom = Math.max(...ys);
    const cx = (left + right) / 2,
      cy = (top + bottom) / 2;
    const dx = right - left,
      dy = bottom - top;
    const spread = Math.max(dx / width, dy / height);
    // Keep enough scenery in a close shot to absorb an ordinary jump.
    const close = Math.min(maxScale, width / 390, height / 360);
    const fit = Math.min(close, 0.57 / spread);
    if (!shot || width !== shot.viewport.width || maxScale !== shot.viewport.maxScale) {
      shot = { x: axis(cx), y: axis(cy), lens: axis(Math.log(fit)), viewport };
      together = 0;
    }
    const { x, y, lens } = shot;
    // A changing score line must not push the world up and down.
    const shift = (centerY - shot.viewport.centerY) / Math.exp(lens.value);
    y.value += shift;
    y.goal += shift;
    shot.viewport = viewport;

    // Pan first. Widen only if the group itself spans the central two thirds.
    // Hold the shot across short jumps and changes of third place. A sustained
    // regroup lets us tighten on the next pan. Frame the final pair or
    // lone racer without waiting for them to reach an edge.
    const target = Math.exp(lens.goal);
    const atEdge =
      (Math.abs(cx - x.value) + dx / 2) * target > width / 3 ||
      (Math.abs(cy - y.value) + dy / 2) * target > height / 3;
    together = fit > target * 1.55 ? together + dt : 0;
    if (
      spread * target > 2 / 3 ||
      (together >= 0.9 && atEdge) ||
      (leaders.length < lastCount && fit > target)
    ) {
      lens.goal = Math.log(fit);
      together = 0;
    }
    lastCount = leaders.length;

    // Ease in log space for comparable motion at all distances. Enforce
    // visibility immediately if a new leader is outside the previous shot.
    ease(lens, dt, lens.goal < lens.value ? 10 : 4, 0.002, 0.45);
    const limit = Math.min(maxScale, width / (dx + 2 * margin), height / (dy + 2 * margin));
    if (Math.exp(lens.value) > limit) {
      lens.value = Math.log(limit);
      lens.speed = Math.min(0, lens.speed);
    }
    const scale = Math.exp(lens.value);
    pan(x, cx, dx, width, scale, dt);
    pan(y, cy, dy, height, scale, dt);
    return { x: x.value, y: y.value, scale };
  };
}
