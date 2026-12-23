import { groundY } from "./landform";

// Preserve module initialization order.

import { cablePoint } from "./actions";
import { reactiveCharge } from "./placement";
import { bank, type Prop, type river } from "./river";

type Race = ReturnType<typeof river>;
type Pen = CanvasRenderingContext2D;
const ink = "#24283e",
  ivory = "#fff4cc",
  gold = "#ffbc43",
  frost = "#8aefff";

function stroke(c: Pen, color: string, w: number, ...xy: number[]) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.stroke();
}
function dot(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

export function brace(c: Pen, scene: Race, p: Prop) {
  if (!p.fixed || p.pickupOnly || p.art === "gust") return;
  const at = p.body.translation(),
    t = scene.terrain;
  const cable = p.climbPath === "cable";
  c.save();
  c.globalAlpha *= 0.63;
  for (const side of cable ? [0, 1] : [0]) {
    const offset = cable ? cablePoint(p, side) : { x: 0, y: p.h / 2 };
    const x = at.x + offset.x,
      y = at.y + offset.y;
    const creek = t.path?.creek;
    let floor = t.landscape
      ? groundY(t.landscape, x)
      : x > t.near && x < t.far
        ? t.riverbed
        : creek && x > creek.left && x < creek.right
          ? creek.floor
          : bank;
    for (const surface of [...t.shelves, ...t.ledges, ...(t.path?.solids ?? []), ...t.shoals]) {
      if (x >= surface.x && x <= surface.x + surface.width && surface.y >= y - 1)
        floor = Math.min(floor, surface.y);
    }
    if (floor <= y + 1 && !cable) continue;
    stroke(c, ink, 8, x, y, x, floor);
    stroke(c, "#77859b", 3, x - 1, y, x - 1, floor);
    stroke(c, ink, 5, x - 8, floor - 2, x + 8, floor - 2);
    if (cable) {
      dot(c, x, y, 7, ink);
      dot(c, x, y, 4, gold);
    } else {
      const w = Math.min(14, p.w / 2);
      stroke(c, ink, 5, x - w, y, x, y + Math.min(12, floor - y), x + w, y);
      dot(c, x, y + 2, 3, ivory);
    }
  }
  c.restore();
}

export function response(c: Pen, p: Prop, time: number, reduced: boolean, water: number) {
  const at = p.body.translation(),
    v = p.body.linvel(),
    h = p.h / 2,
    w = p.w / 2;
  const phase = reduced ? 0.45 : (time % 540) / 540;
  c.save();
  c.translate(at.x, at.y);
  if (p.pickupOnly) {
    const x = w * 0.72,
      y = -h * 0.8,
      r = 4 + 2 * Math.sin(phase * Math.PI * 2);
    for (const [color, width] of [
      [ink, 4],
      [ivory, 2],
    ] as const) {
      stroke(c, color, width, x - r, y, x + r, y);
      stroke(c, color, width, x, y - r - 2, x, y + r + 2);
    }
  } else if (!p.fixed && p.flying && Math.abs(v.x) > 18) {
    const side = -Math.sign(v.x);
    for (const i of [-1, 0, 1])
      stroke(
        c,
        ivory,
        2,
        side * (w + 2),
        i * 6,
        side * (w + 14 + phase * 9 - Math.abs(i) * 5),
        i * 6,
      );
  } else if (!p.fixed && at.y + h >= water) {
    if (p.floating && at.y - h < water) {
      for (const s of [-1, 1])
        stroke(
          c,
          frost,
          3,
          s * (w - 4),
          water - at.y,
          s * (w + 8),
          water - at.y - 2,
          s * (w + 14),
          water - at.y,
        );
    } else {
      for (let i = 0; i < 4; i++) {
        const t = (phase + i / 4) % 1,
          x = (i % 2 ? 1 : -1) * (w + 4 + t * 6),
          y = h - (at.y + h - water) * t;
        dot(c, x, y, 3, frost);
        dot(c, x, y, 1.6, "#3377aa");
      }
    }
  }
  if (p.burstTicks !== undefined) {
    stroke(c, ink, 5, -8, -h + 4, 1, -3, -3, 3, 8, h - 3);
    stroke(c, gold, 2, -8, -h + 4, 1, -3, -3, 3, 8, h - 3);
    if (p.burstTicks) {
      const t = reduced ? 0.65 : 1 - p.burstTicks / 36;
      for (let i = 0; i < 12; i++) {
        const angle = ((i + 0.5) * Math.PI) / 6,
          x = Math.cos(angle),
          y = Math.sin(angle);
        const a = 9 + 17 * t,
          b = a + (i % 2 ? 7 : 14);
        stroke(c, "#db4231", 5, x * a, y * a, x * b, y * b);
        stroke(c, ivory, 2, x * a, y * a, x * b, y * b);
      }
    }
  } else if (p.warmth) {
    const level = p.warmth / 48;
    c.globalAlpha *= 0.55 + 0.45 * level;
    if (reactiveCharge(p)) {
      stroke(c, ink, 4, 0, -h, 5, -h - 8, 16, -h - 8);
      const x = 16 - 11 * level;
      dot(c, x, -h - 8, 6, "#fa4726");
      dot(c, x, -h - 8, 3, ivory);
    } else if (p.material === "ice") {
      for (const i of [-1, 0, 1]) {
        const x = i * w * 0.6,
          t = (phase + 0.3 * i + 1) % 1;
        stroke(c, frost, 4, x, h - 3, x, h + 8 * t);
        dot(c, x, h + 11 * t, 3, frost);
        stroke(c, "#f5ffff", 3, x, -h - 3, x + 4, -h - 9 - 6 * t, x, -h - 16 - 7 * t);
      }
    } else {
      for (let i = -2; i <= 2; i++) {
        const x = i * w * 0.36;
        stroke(c, "#52292a", 5, x - 3, h - 3, x + 3, h - 4 - Math.min(h, 14) * level);
        dot(c, x, h - 8 - ((phase + i + 2 + i * 0.17) % 1) * 24, 2.8, i % 2 ? gold : "#fa5327");
      }
    }
  }
  c.restore();
}

export function rails(c: Pen, r: Race["racers"][number], color: string, reduced: boolean) {
  const m = r.rising;
  if (m?.tool !== "step" || r.finished) return;
  const bottom = m.start + 24,
    top = m.hook.y + 24;
  c.save();
  c.lineJoin = "round";
  for (const d of [-11, 11]) {
    const x = m.x + d,
      u = m.hook.x + d;
    for (const [paint, width] of [
      [ink, 7],
      [gold, 3],
    ] as const)
      stroke(c, paint, width, x, bottom, u, top - 6, u + 5, top - 6, u + 5, top);
    stroke(c, ink, 8, x - 6, bottom - 3, x + 6, bottom - 3);
    stroke(c, color, 4, x - 5, bottom - 3, x + 5, bottom - 3);
  }
  const feet = r.body.translation().y + 24;
  for (let y = bottom - 12; y > top; y -= 15) {
    const x = m.x + ((m.hook.x - m.x) * (bottom - y)) / m.rise;
    stroke(c, ink, 6, x - 11, y, x + 11, y);
    stroke(c, !reduced && Math.abs(y - feet) < 8 ? ivory : color, 3, x - 11, y, x + 11, y);
  }
  c.restore();
}
