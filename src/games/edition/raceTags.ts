import type { Point, river } from "./river";

type Scene = ReturnType<typeof river>;
export type RaceMarker = Point & { left: number; right: number; height: number };

// Try a short fan above the runner first, then stagger the second row.
// Near the ceiling reflect the same choices beneath the runner.
const offsets = [0, -34, 34, -68, 68, -102, 102];
const staggered = [-17, 17, -51, 51, -85, 85];
const rows = [-47, -81, 47, 81, -115, 115, -149, 149, -183, 183, -217, 217];

export function raceTags(scene: Scene, markers: RaceMarker[], tagTop = 0) {
  const active = scene.racers.flatMap((r, i) =>
    r.finished ? [] : [{ i, r, p: r.body.translation() }],
  );
  const flag = scene.flag;
  const parcel = scene.parcel;
  markers.push({
    x: flag.x,
    y: flag.y - 38,
    left: flag.x > 925 ? 68 : 8,
    right: flag.x > 925 ? 8 : 68,
    height: 34,
  });
  if (parcel && !scene.collected) markers.push({ ...parcel, left: 20, right: 20, height: 20 });
  if (scene.staging) {
    const start = scene.startPoint;
    markers.push({
      x: Math.max(scene.bounds.left + 56, Math.min(scene.bounds.right - 56, start.x)),
      y: start.y < 100 ? start.y + 56 : start.y - 91,
      left: 50,
      right: 50,
      height: 15,
    });
  }
  const used: RaceMarker[] = [];
  const top = tagTop;
  return active.map(({ i, r, p }) => {
    const left = r.fuel.length || r.exhaust ? 30 : 16;
    const right = r.typing ? 47 : r.glide?.open ? 36 : r.liftTicks ? 31 : 16;
    let best = Infinity;
    let chosen: RaceMarker | undefined;
    const baseY = Math.max(top, Math.min(480, p.y));
    for (const dy of rows) {
      const y = baseY + dy;
      if (y < top + 18 || y > 462) continue;
      for (const dx of Math.abs(dy) === 81 ? staggered : offsets) {
        const x = Math.max(
          scene.bounds.left + left + 2,
          Math.min(scene.bounds.right - 2 - right, p.x + dx),
        );
        const side = Math.abs(x - p.x);
        const distance = side + Math.abs(dy) + (dy > 0 ? 100 : 0) + (side > 55 ? 40 : 0);
        if (distance >= best) continue;
        const overlaps = (b: RaceMarker) =>
          Math.abs(b.y - y) < b.height + 16 && x - left < b.x + b.right && x + right > b.x - b.left;
        if (used.some(overlaps)) continue;
        const crowd = active.some(
          (a) => Math.abs(a.p.y - y) < 45 && a.p.x > x - left - 20 && a.p.x < x + right + 20,
        );
        const cost = distance + (crowd ? 250 : 0) + (markers.some(overlaps) ? 110 : 0);
        if (cost >= best) continue;
        chosen = { x, y, left, right, height: 16 };
        best = cost;
      }
      if (best === 47) break;
    }
    // A runner outside the view can still be identified at the edge.
    const tag = chosen ?? {
      x: Math.max(scene.bounds.left + left, Math.min(scene.bounds.right - right, p.x)),
      y: p.y < top ? top + 18 : 462,
      left,
      right,
      height: 16,
    };
    used.push(tag);
    return { i, r, p, x: tag.x, y: tag.y };
  });
}
