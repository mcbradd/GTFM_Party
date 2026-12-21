// Original GTFM_Party cut-paper illustrations. Paths use a 32-unit square.
// Paint back to front, with the same dark keyline as the prop silhouettes.
const inks: Record<string, string> = {
  k: "#162d3a",
  c: "#fff5d4",
  r: "#e54539",
  y: "#ffc843",
  b: "#3eabd6",
  g: "#6db649",
  t: "#7bdbdd",
  o: "#ef8834",
  p: "#ff99aa",
  w: "#a56234",
  v: "#9074c8",
  s: "#b3c9d1",
};
const layers = new Map<string, { path: Path2D; fill: string; line: boolean }[]>();
export function cutout(
  c: CanvasRenderingContext2D,
  art: string,
  x: number,
  y: number,
  size: number,
  angle = 0,
  tint?: string,
) {
  let parts = layers.get(art);
  if (!parts) {
    parts = art.split("|").map((piece) => ({
      path: new Path2D(piece.slice(1)),
      fill: inks[piece[0].toLowerCase()],
      line: piece[0] === piece[0].toLowerCase(),
    }));
    layers.set(art, parts);
  }
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size / 32, size / 32);
  c.translate(-16, -16);
  c.strokeStyle = inks.k;
  c.lineWidth = 2.3;
  c.lineCap = c.lineJoin = "round";
  let first = true;
  for (const { path, fill, line } of parts) {
    c.fillStyle = first && tint ? tint : fill;
    first = false;
    c.fill(path);
    if (line) c.stroke(path);
  }
  c.restore();
}
