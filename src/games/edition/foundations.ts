import { pitch, type Shelf } from "./collapse";

export function archRadius(p: Shelf) {
  return p.width < 180 ? 57 : p.kind === "arch" ? 108 : 147;
}

// Share the exact openings, overhangs and solid faces with aircraft and grappling lines.
export function foundation(
  p: Shelf,
  seed: number,
  box: (x: number, y: number, w: number, h: number) => void,
) {
  if (p.kind === "balcony") {
    const pier = p.bearings[0];
    box(p.x, p.y, p.width, 12);
    box(pier.x - pier.half, p.y + 12, 2 * pier.half, pier.floor - p.y - 12);
    return;
  }
  const arched = p.kind === "mill" || p.kind === "viaduct" || p.kind === "arch";
  const top = p.kind === "left" ? 30 : p.kind === "pine" ? 38 : p.kind === "stones" ? 28 : 48;
  box(p.x, p.y, p.width, top);
  if (p.kind === "crag" && p.x > 330 && p.y < -120) {
    const left = (seed + Math.abs(p.y)) % 2 === 0;
    box(left ? p.x : p.x + p.width - 107, p.y - 118, 107, 118);
  }
  for (const b of p.bearings) {
    const h = b.floor - p.y;
    if (arched) {
      const half = archRadius(p);
      const leg = half > 108 ? 54 : 30;
      const clock = p.kind === "viaduct" && Math.round(-p.y / pitch) === 3;
      const depth = clock ? 222 : half === 57 ? 64 : 96;
      box(b.x - half, p.y, 2 * half, depth);
      for (const sign of [-1, 1]) {
        const x = b.x + sign * (half - leg / 2);
        box(x - leg / 2, p.y, leg, h);
        if (!clock) box(x - leg * 0.85, p.y, leg * 1.7, depth + half * 0.6);
      }
    } else {
      const timber = p.kind === "left" || p.kind === "pine";
      const r = timber ? 54 : p.kind === "stones" ? 28 : 100;
      box(b.x - r, p.y, r * 2, h);
      if (timber)
        for (let i = 0; i < 4; i++) {
          const width = (p.kind === "left" ? 150 : 99) - i * (p.kind === "left" ? 24 : 11);
          box(b.x - width, p.y + 22 + i * 18, width * 2, 18);
        }
    }
  }
}
