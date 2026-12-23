import type { State } from "./types.ts";

// Preserve module initialization order.

import { colors, drawCourier } from "../../chibinauts/art/crew.ts";

// Preserve module initialization order.

import { brush, ink, ivory as mint } from "../../chibinauts/art/brush.ts";

function label(
  ctx: CanvasRenderingContext2D,
  value: string,
  color: string,
  size: number,
  x: number,
  y: number,
) {
  ctx.font = `bold ${size}px system-ui`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function drawCast(
  ctx: CanvasRenderingContext2D,
  s: State,
  seat: number,
  time: number,
  reduced: boolean,
): void {
  if (s.phase !== "ready" && s.phase !== "race") return;
  const clusters = new Map<number, number[]>();
  s.runners.forEach(({ cell }, index) => {
    if (cell < 0 || cell >= 91) return;
    const cluster = clusters.get(cell) ?? [];
    cluster.push(index);
    clusters.set(cell, cluster);
  });
  for (const [cell, cluster] of clusters) {
    const x = (cell % 13) * 80;
    const y = Math.floor(cell / 13) * 80;
    if (cluster.includes(seat)) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, 74, 74, 9);
      ctx.lineWidth = 7;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#74ffcf";
      ctx.stroke();
      ctx.restore();
    }
    const columns = Math.min(cluster.length, 3);
    const crowded = cluster.length > 1;
    const order = [
      ...cluster.filter((index) => index !== seat),
      ...cluster.filter((index) => index === seat),
    ];
    order.forEach((index) => {
      const slot = cluster.indexOf(index);
      const motion = time / 115 + index * 1.3;
      const bob = reduced ? 0 : Math.sin(motion) * (crowded ? 1 : 2);
      const scale = crowded ? (index === seat ? 1 : 0.67) : index === seat ? 1.55 : 1.35;
      ctx.save();
      ctx.translate(
        x + 39 + ((slot % columns) - (columns - 1) / 2) * 21,
        y + (crowded ? 43 : 49) + Math.floor(slot / columns) * 19 + bob,
      );
      ctx.scale(scale, scale);
      drawCourier(
        ctx,
        0,
        11,
        35,
        index,
        reduced ? 0 : time / 1000,
        s.runners[index].done ? "win" : "idle",
      );
      brush(ctx).dot(9, 7, 6, colors[index], index === seat ? mint : ink, 1);
      label(ctx, String(index + 1), mint, 10, 9, 7);
      ctx.restore();
    });
    if (crowded) {
      ctx.save();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(x + 68, y + 27, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      label(ctx, `×${cluster.length}`, mint, 13, x + 68, y + 27);
      ctx.restore();
    }
  }
}
