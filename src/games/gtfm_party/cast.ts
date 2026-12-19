import type { State } from "./types.ts";

const colors = ["#ff9ddb", "#91e8ff", "#c7ff8f", "#ffcf79", "#c2adff", "#ffa496"];
const ink = "#2a1538";
const mint = "#e6fff0";
const gold = "#ffe693";

function silhouette(ctx: CanvasRenderingContext2D, index: number) {
  ctx.beginPath();
  ctx.moveTo(-12, 5);
  switch (index) {
    case 0:
      ctx.quadraticCurveTo(-17, -7, -12, -16);
      ctx.lineTo(-5, -10);
      ctx.quadraticCurveTo(0, -12, 5, -10);
      ctx.lineTo(12, -16);
      ctx.quadraticCurveTo(17, -7, 12, 5);
      break;
    case 1:
      ctx.quadraticCurveTo(-19, -4, -12, -9);
      ctx.quadraticCurveTo(-9, -17, 0, -15);
      ctx.quadraticCurveTo(9, -17, 12, -9);
      ctx.quadraticCurveTo(19, -4, 12, 5);
      break;
    case 2:
      ctx.quadraticCurveTo(-14, -9, -7, -11);
      ctx.quadraticCurveTo(-9, -19, -3, -18);
      ctx.lineTo(0, -11);
      ctx.quadraticCurveTo(10, -20, 10, -12);
      ctx.lineTo(7, -10);
      ctx.quadraticCurveTo(15, -8, 12, 5);
      break;
    case 3:
      ctx.lineTo(-15, -5);
      ctx.lineTo(-9, -14);
      ctx.lineTo(5, -16);
      ctx.lineTo(15, -7);
      ctx.lineTo(12, 5);
      break;
    case 4:
      ctx.quadraticCurveTo(-18, -7, -9, -11);
      ctx.lineTo(0, -17);
      ctx.lineTo(9, -11);
      ctx.quadraticCurveTo(18, -7, 12, 5);
      break;
    default:
      ctx.quadraticCurveTo(-15, -7, -8, -12);
      ctx.quadraticCurveTo(6, -8, 10, -16);
      ctx.quadraticCurveTo(19, -10, 12, 5);
  }
  ctx.quadraticCurveTo(12, 15, 0, 13);
  ctx.quadraticCurveTo(-12, 15, -12, 5);
  ctx.closePath();
}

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

function mascot(
  ctx: CanvasRenderingContext2D,
  index: number,
  local: boolean,
  done: boolean,
  motion: number,
  reduced: boolean,
) {
  ctx.lineJoin = "round";
  if (local) {
    silhouette(ctx, index);
    ctx.strokeStyle = mint;
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  silhouette(ctx, index);
  ctx.fillStyle = colors[index % colors.length];
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.ellipse(-5, -4, 1.6, 2.4, -0.12, 0, Math.PI * 2);
  ctx.moveTo(6.6, -4);
  ctx.ellipse(5, -4, 1.6, 2.4, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-6.5, 0, 13, 12, 3);
  ctx.fill();
  label(ctx, String(index + 1), mint, 13, 0, 6.5);
  if (done) {
    const reach = reduced ? 3 : 3 + (1 + Math.sin(motion)) * 1.8;
    ctx.beginPath();
    ctx.moveTo(13, -7 - reach);
    ctx.lineTo(13 + reach, -7);
    ctx.lineTo(13, -7 + reach);
    ctx.lineTo(13 - reach, -7);
    ctx.closePath();
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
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
      mascot(ctx, index, index === seat, s.runners[index].done, motion, reduced);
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
