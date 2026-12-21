import { drawSky } from "../chibinauts/art/world";

export function paint(c: CanvasRenderingContext2D, w: number, h: number) {
  const span = Math.max(w, h * 2);
  c.save();
  c.translate((w - span) / 2, 0);
  drawSky(c, span, h, 0, 0);
  c.restore();
}
