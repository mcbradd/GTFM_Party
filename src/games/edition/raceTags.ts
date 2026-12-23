import type { Point, river } from "./river";
import { bank } from "./terrain.ts";

type Scene = ReturnType<typeof river>;
export type RaceMarker = Point & { left: number; right: number; height: number };

// Try a short fan above the runner first, then stagger the second row.
// Near the ceiling reflect the same choices beneath the runner.
const offsets = [0, -34, 34, -68, 68, -102, 102];
const staggered = [-17, 17, -51, 51, -85, 85];
const beside = [-50, 50, -84, 84, -118, 118];
const rows = [-58, 0, -92, 47, 81, -126, 115, -160, 149, -194, 183, -228, 217];

export function raceTags(
  scene: Scene,
  markers: RaceMarker[],
  top = 0,
  view = { ...scene.bounds, bottom: 480 },
  unit = 1,
) {
  const active = scene.racers.flatMap((r, i) => {
    if (r.finished) return [];
    const p = r.body.translation();
    return p.y < top || p.y > view.bottom || p.x < view.left || p.x > view.right
      ? []
      : [{ i, r, p }];
  });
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
  // The bright top and dashed underside identify an actual landing.
  // Let a badge move beside the racer when both rows would hide a lip.
  const { shelves, ledges, path, near, far } = scene.terrain;
  const gaps = new Set<number>();
  const height = 16 * unit;
  for (const shelf of [...shelves, ...ledges, ...(path?.solids ?? [])]) {
    if (
      shelf.y + 24 < top ||
      shelf.y > view.bottom ||
      shelf.x > view.right ||
      shelf.x + shelf.width < view.left
    )
      continue;
    markers.push({ x: shelf.x, y: shelf.y + 11, height: 13, left: 0, right: shelf.width });
    // A staggered gallery may leave space for just one badge row
    // between two treads. Always try the edges of that space.
    gaps.add(shelf.y - height - 3);
    gaps.add(shelf.y + height + 25);
  }
  if (path && bank >= top && bank <= view.bottom) {
    for (const [x, end] of [
      [view.left, near],
      [far, path.creek.left],
      [path.creek.right, view.right],
    ])
      if (end > x) markers.push({ x, y: bank, left: 0, right: end - x, height: 7 });
  }
  const used: RaceMarker[] = [];
  return active.map(({ i, r, p }) => {
    const left = (r.fuel.length || r.exhaust ? 30 : 16) * unit;
    const right = (r.typing ? 47 : r.glide?.open ? 36 : r.liftTicks ? 31 : 16) * unit;
    let best = Infinity;
    let chosen: RaceMarker | undefined;
    const nearby = [...gaps].filter((y) => Math.abs(y - p.y) <= 155 * unit);
    for (const dy of rows.concat(nearby.map((y) => (y - p.y) / unit))) {
      const y = p.y + dy * unit;
      if (y < top + height + 2 || y > view.bottom - height - 2) continue;
      for (const dx of dy === 0 ? beside : dy === -92 || dy === 81 ? staggered : offsets) {
        const x = Math.max(view.left + left + 2, Math.min(view.right - 2 - right, p.x + dx * unit));
        const side = Math.abs(x - p.x) / unit;
        const distance =
          side + Math.abs(dy) + (dy > 25 ? 100 : dy > -25 ? 18 : 0) + (side > 55 ? 40 : 0);
        if (distance >= best) continue;
        const overlaps = (b: RaceMarker) =>
          Math.abs(b.y - y) < b.height + height &&
          x - left < b.x + b.right &&
          x + right > b.x - b.left;
        if (used.some(overlaps)) continue;
        const crowd = active.some(
          (a) =>
            y + height > a.p.y - 41 &&
            y - height < a.p.y + 26 &&
            a.p.x > x - left - 32 &&
            a.p.x < x + right + 32,
        );
        const cost = distance + (crowd ? 600 : 0) + (markers.some(overlaps) ? 300 : 0);
        if (cost >= best) continue;
        chosen = { x, y, left, right, height };
        best = cost;
      }
      if (best === 58) break;
    }
    const tag = chosen ?? {
      x: Math.max(view.left + left, Math.min(view.right - right, p.x)),
      y: p.y - top < 58 * unit ? top + height + 2 : view.bottom - height - 2,
      left,
      right,
      height,
    };
    used.push(tag);
    return { i, r, p, ...tag };
  });
}
