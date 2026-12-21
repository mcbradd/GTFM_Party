export type Canvas = CanvasRenderingContext2D;
type Color = string | CanvasGradient;
export const ink = "#162D38",
  paper = "#fff1cd",
  ivory = "#fffbed",
  brass = "#f5ba4e",
  red = "#ee4731";
const shapes = new Map<string, Path2D>();
export function brush(c: Canvas) {
  c.lineJoin = c.lineCap = "round";
  function finish(fill: Color, stroke: string, l: number, p?: Path2D) {
    if (fill) {
      c.fillStyle = fill;
      if (p) c.fill(p);
      else c.fill();
    }
    if (stroke && l) {
      c.lineWidth = l;
      c.strokeStyle = stroke;
      if (p) c.stroke(p);
      else c.stroke();
    }
  }
  function path(d: string, fill: Color, stroke = "", l = 2) {
    let p = shapes.get(d);
    if (!p) {
      p = new Path2D(d);
      if (shapes.size < 500) shapes.set(d, p);
    }
    finish(fill, stroke, l, p);
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: Color,
    r = 0,
    stroke = "",
    l = 2,
  ) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    finish(fill, stroke, l);
  }
  function dot(x: number, y: number, r: number, fill: Color, stroke = "", l = 2, h = r) {
    c.beginPath();
    c.ellipse(x, y, r, h, 0, 0, Math.PI * 2);
    finish(fill, stroke, l);
  }
  function line(color: string, w: number, ...coords: number[]) {
    c.beginPath();
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    finish("", color, w);
  }
  function grad(y: number, end: number, ...palette: string[]) {
    const g = c.createLinearGradient(0, y, 0, end);
    palette.forEach((color, i) => {
      g.addColorStop(i / (palette.length - 1), color);
    });
    return g;
  }
  function star(x: number, y: number, r: number, color = ivory) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    path("M0 -1 Q.1 -.12 .78 0 Q.1 .12 0 1 Q-.1 .12 -.78 0 Q-.1 -.12 0 -1", color);
    c.restore();
  }
  return { rect, dot, line, path, grad, star };
}
const motion =
  typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
export function reduced() {
  return motion?.matches ?? false;
}
