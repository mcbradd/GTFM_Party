// The same named equipment travels from its spawn into the racer's tool slot.
// Keep silhouettes legible when the entire pickup is only 18 world units wide.
export function equipment(
  c: CanvasRenderingContext2D,
  word: string,
  time: number,
  color: string,
  active = false,
) {
  const ink = "#162d3a",
    paper = "#fff6da",
    metal = "#9bb8ca",
    gold = "#ffbc38",
    water = "#5bdbef";
  const beat = Math.sin(time / 136);
  c.save();
  c.lineJoin = c.lineCap = "round";
  function paint(p: Path2D, fill: string, width = 2.4) {
    c.fillStyle = fill;
    c.fill(p);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = ink;
      c.stroke(p);
    }
  }
  function shape(d: string, fill: string, width?: number) {
    paint(new Path2D(d), fill, width);
  }
  function oval(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    width?: number,
  ) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    paint(p, fill, width);
  }
  switch (word) {
    case "anchor":
      c.rotate(beat * (active ? 0.31 : 0.12));
      shape(
        "M-3 -10H3V12Q10 11 13 5L9 4L19 -2L18 10L15 8Q11 16 0 20Q-11 16 -15 8L-18 10L-19 -2L-9 4L-13 5Q-10 11 -3 12Z",
        metal,
      );
      oval(0, -14, 6, 6, gold);
      oval(0, -14, 2, 2, ink, 0);
      shape("M-10 -7H10V-2H-10Z", color);
      break;
    case "brake":
      oval(0, 0, 17, 17, metal);
      oval(0, 0, 7, 7, ink);
      oval(0, 0, 3, 3, paper, 0);
      c.save();
      c.rotate(active ? beat * 0.13 : time / 450);
      for (let j = 0; j < 8; j++) {
        oval(0, -12, 1.8, 1.8, ink, 0);
        c.rotate(Math.PI / 4);
      }
      c.restore();
      c.translate(active ? -2 : 1 + beat, 0);
      shape("M6 -15L14 -17Q25 0 14 16L6 13Q13 0 6 -15Z", color);
      shape("M13 -6H16V5H13Z", gold, 0);
      break;
    case "balloon":
    case "balloons":
      for (const x of word === "balloon" ? [0] : [-10, 10, 0]) {
        const y = (x ? -4 : -10) + beat * 2,
          r = word === "balloon" ? 12 : 8;
        c.beginPath();
        c.moveTo(0, 20);
        c.quadraticCurveTo(beat * 5, 13, x, y);
        c.strokeStyle = ink;
        c.lineWidth = 1.7;
        c.stroke();
        oval(x, y, r, r * 1.17, x < 0 ? water : x ? gold : color);
        oval(x - r * 0.36, y - r * 0.42, 2, 3, paper, 0);
      }
      break;
    case "bike":
      for (const x of [-14, 14]) {
        oval(x, 7, 9, 9, paper, 3);
        c.save();
        c.translate(x, 7);
        c.rotate(time / (active ? 84 : 270));
        shape("M-7 0H7M0 -7V7", ink, 1.5);
        c.restore();
      }
      shape("M-14 7L-6 -6H9L0 7ZM14 7L7 -13H15M-6 -6L-8 -11H-13", color, 3);
      oval(0, 7, 4, 4, gold);
      oval(
        3 * Math.cos(time / 132),
        7 + 3 * Math.sin(time / 132),
        2,
        2,
        ink,
        0,
      );
      break;
    case "mask":
    case "goggles":
      shape("M-21 -4H21V3H-21Z", color);
      if (word === "mask") {
        shape("M-18 -8Q0 -13 18 -8L15 7H6L0 2L-6 7H-15Z", water, 3);
        shape("M0 0L5 10H-5Z", gold);
      } else for (const x of [-10, 10]) oval(x, 0, 8, 7, water, 3);
      for (const x of [-10, 10]) oval(x + beat * 3, -2, 2, 3, paper, 0);
      break;
    case "suit":
      shape(
        "M-8 -18Q0 -9 8 -18L14 -14L20 0L14 3L9 -5L13 17L3 18L0 6L-3 18L-13 17L-9 -5L-14 3L-20 0L-14 -14Z",
        color,
      );
      shape("M-8 -11L0 -6L8 -11L7 -4L0 0L-7 -4Z", water, 0);
      oval(0, beat * 3, 2, 3, gold, 1);
      break;
    case "oar":
    case "paddle":
    case "spoon":
      c.rotate(active ? beat * 0.68 : 0.45 + beat * 0.12);
      shape("M-2 -19H2V9H-2Z", word === "spoon" ? metal : "#bc783f");
      if (word === "spoon") {
        oval(0, 12, 8, 10, metal);
        oval(beat * 3, 10, 3, 5, paper, 0);
      } else if (word === "paddle") {
        shape("M-6 -21H6V-16H-6ZM-2 1L-8 6V19Q0 23 8 19V6L2 1Z", color);
        shape("M-6 12H6V16H-6Z", paper, 0);
      } else shape("M-2 0L-5 8V22H5V8L2 0Z", gold);
      break;
    case "pump":
      c.save();
      c.translate(0, beat * 4);
      shape("M-3 1V-12H-10V-16H10V-12H3V1Z", metal);
      c.restore();
      shape("M-12 19V15H-7V-3H7V15H12V19Z", color);
      shape("M7 8Q19 15 14 1L13 -6L17 -7", ink, 3);
      oval(0, 4, 4, 4, water, 1);
      if (active) oval(17, -14 + beat * 4, 2.5, 4, water, 1);
      break;
    case "wings":
      for (const sign of [-1, 1]) {
        c.save();
        c.scale(sign, 1);
        c.rotate(beat * 0.24);
        shape("M0 6Q1 -5 25 -14L22 -4L15 0L19 1Q14 11 0 10Z", paper);
        shape("M2 5L17 -4L9 4Z", gold, 0);
        c.restore();
      }
      oval(0, 4, 5, 6, color);
      break;
    default:
      c.restore();
      return false;
  }
  c.restore();
  return true;
}
