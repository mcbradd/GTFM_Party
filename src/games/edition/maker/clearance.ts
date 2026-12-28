import type { Point } from "../matter/solver.ts";

// All extents are world-space, including swept rotation, attachments and
// future growth. Computed by the authority, never accepted from an editor.
export type Envelope = Point & { width: number; height: number };
type Opening = { from: Point; to: Point; trace: readonly Point[]; width: number; height: number };
function overlaps(a: Envelope, b: Envelope) {
  return (
    Math.abs(a.x - b.x) * 2 < a.width + b.width && Math.abs(a.y - b.y) * 2 < a.height + b.height
  );
}
function contains(stage: Pick<Opening, "width" | "height">, b: Envelope) {
  return (
    b.x >= b.width / 2 &&
    b.x <= stage.width - b.width / 2 &&
    b.y >= b.height / 2 &&
    b.y <= stage.height - b.height / 2
  );
}

export function gates({ from, to }: Pick<Opening, "from" | "to">) {
  // Markers sit on the courier centre line, 0.6 m plus skin above ground.
  const approach = (p: Point, side: number) => ({
    x: p.x + side * 1.2,
    y: p.y - 0.615 + 1.2,
    width: 2.4,
    height: 2.4,
  });
  const direction = to.x < from.x ? -1 : 1;
  return [approach(from, direction), approach(to, -direction)] as const;
}

export function checkOpening(stage: Opening) {
  const { from, to, trace, width, height } = stage;
  const [entrance, exit] = gates(stage);
  const road: Envelope[] = [];
  const invalid = () => {
    throw Error("Invalid Post Road trace");
  };
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    !contains(stage, entrance) ||
    !contains(stage, exit) ||
    trace.length < 22 * 60 + 1 ||
    trace.length > 30 * 60 + 1 ||
    trace[0]?.x !== from.x ||
    trace[0]?.y !== from.y
  )
    invalid();
  for (let i = 1; i < trace.length; i++) {
    const p = trace[i - 1],
      q = trace[i];
    const dx = Math.abs(q.x - p.x),
      dy = Math.abs(q.y - p.y);
    // Ordinary unassisted run. Reject dropped samples, impossible horizontal
    // speed and discontinuous falls. Keep every tick, including the landing.
    const segment = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, width: dx + 0.84, height: dy + 1.4 };
    if (dx > 0.091 || dy > 0.71 || !contains(stage, segment)) invalid();
    road.push(segment);
  }
  const last = trace[trace.length - 1];
  if (Math.abs(to.x - last.x) > 0.091 || Math.abs(to.y - last.y) > 0.05) invalid();
  const bounds = { width, height };
  return (volumes: readonly Envelope[], occupied: readonly Envelope[]) => {
    if (!volumes.length) return "shape";
    for (const b of volumes) {
      if (![b.x, b.y, b.width, b.height].every(Number.isFinite) || b.width <= 0 || b.height <= 0)
        return "shape";
      if (!contains(bounds, b)) return "bounds";
      if (overlaps(b, entrance)) return "entrance";
      if (overlaps(b, exit)) return "exit";
      if (road.some((part) => overlaps(b, part))) return "road";
      if (occupied.some((other) => overlaps(b, other))) return "occupied";
    }
  };
}
