import { brass, brush, type Canvas, ink, ivory, red, reduced } from "./brush.ts";

export const colors = ["#b42622", "#1752bd", "#006960", "#8b3080", "#3b6c13", "#aa4610"];
const enamel = [red, "#429cff", "#4ad9bd", "#cd60be", "#91ce3d", "#ffa657"];
const complexions = ["#ffce9e", "#bf734e", "#ffdeb2", "#995445", "#e8a875", "#ffd7af"];
const hair = ["#802d21", "#292538", "#253747", "#492336", "#643219", "#db6c28"];
const fringe = [
  "M-20 -64 Q-18 -84 4 -82 Q22 -82 25 -67 L14 -75 L15 -70 Q5 -71 3 -76 Q-3 -66 -11 -66 L-7 -72Z",
  "M-19 -63 Q-19 -83 1 -83 Q24 -84 25 -65 Q20 -74 13 -71 Q9 -69 5 -73 Q1 -68 -6 -71 Q-13 -68 -15 -64Z",
  "M-19 -59 Q-22 -82 3 -82 Q28 -83 25 -60 L20 -72 L13 -72 L11 -77 L9 -72 L-10 -72 L-10 -75 L-14 -70 Z",
  "M-19 -58 Q-24 -82 3 -83 Q26 -83 26 -62 Q18 -68 17 -75 Q6 -67 -5 -69 L-1 -72 Q-11 -69 -15 -64Z",
  "M-19 -64 Q-21 -83 5 -83 Q27 -82 25 -65 L18 -72 L21 -67 L7 -75 L4 -71 L-6 -74 L-10 -68 L-11 -73Z",
  "M-19 -61 Q-21 -83 5 -83 Q27 -82 25 -64 L20 -74 Q15 -70 8 -70 L11 -76 Q7 -70 -6 -68 L-4 -72 L-13 -70Z",
];
/** All six share soles at (0,0) and a closed grip at (30,-28) at 100 units high. */
export function drawCourier(
  c: Canvas,
  x: number,
  y: number,
  height: number,
  seat: number,
  t: number,
  pose = "idle",
  facing = 1,
) {
  c.save();
  c.translate(x, y);
  c.scale(((facing < 0 ? -1 : 1) * height) / 100, height / 100);
  const { dot, rect, line, path, grad, star } = brush(c);
  const color = enamel[seat],
    dark = colors[seat],
    skin = complexions[seat];
  const jump = pose === "jump" || pose === "carry-jump",
    climb = pose === "climb" || pose === "chalk" || pose === "grip",
    hit = pose === "hit",
    win = pose === "win",
    run = pose === "run",
    printing = pose === "print",
    reach = printing || pose === "grab" || pose === "carry-jump";
  const clock = reduced() ? 0 : t;
  // Stagger the poses so the whole line never performs a flourish at once.
  const land = pose === "land";
  const habit =
    pose === "idle" && !reduced() ? Math.max(0, Math.cos(clock * 1.6 + seat * 2.3)) ** 3 : 0;
  const lean = [0.15, -0.08, -0.055, 0.09, 0.035, -0.08][seat] * habit;
  const folded = hit || land;
  const handling = pose === "grab";
  const pull = climb ? (reduced() ? 0.8 : Math.sin(clock * 13 + seat)) : 0;
  const phase = clock * 3 + seat,
    stride = run ? (reduced() ? 0.65 : Math.sin(clock * 16)) : 0;
  const bounce = land
    ? 7
    : hit
      ? 5
      : jump
        ? 0
        : run
          ? -4 * Math.abs(stride)
          : Math.sin(phase) * 1.4;
  const anticipation = printing ? Math.sin(clock * 16) : 0;
  const suit = grad(-43, -14, ivory, "#fffae7", "#acc6c7");
  if (!jump && !climb) dot(0, 0, 24, "#0e233952", "", 0, 4);
  if (seat === 4) {
    c.save();
    c.translate(-12, -40);
    c.rotate(0.12 * Math.sin(phase) + (run ? 0.42 : 0) + habit * 0.2);
    if (folded) c.scale(1, -0.88);
    path("M0 0 Q-22 -1 -36 -19 Q-36 -3 -27 0 L-47 -2 Q-37 23 2 20Z", color, ink, 3);
    path("M0 14 Q-24 21 -40 4 L-14 5 L-25 -4Z", dark);
    c.restore();
  }
  for (const side of [-1, 1]) {
    const step = side * stride;
    c.save();
    const knee = climb ? -7 + side * pull * 7 : 0;
    c.translate(10 * side + step * 12, jump ? (side === 1 ? -1 : -11) : step < 0 ? step * 9 : knee);
    c.rotate(jump ? side * -0.3 : step * 0.2);
    rect(-7, -24, 15, 20, suit, 5, ink, 2.6);
    path("M-8 -14 H7 L8 -10 Q15 -9 14 -2 Q12 0 -8 -1Z", "#314655", ink, 3);
    line(color, 4, -6, -13, 6, -13);
    line("#90afa8", 2, -6, -4, 10, -4);
    c.restore();
  }
  c.translate(0, bounce);
  c.rotate(
    handling
      ? 0
      : (run ? 0.11 : hit ? -0.17 : win ? -0.04 : land ? 0.095 : lean + 0.015 * Math.sin(phase)) +
          anticipation * 0.06,
  );
  // Satchel hinge, flap and buckled expedition suit
  rect(-32, -43, 25, 28, dark, 5, ink, 3);
  if (printing) {
    // The clasp folds back to reveal paper and an empty die socket.
    rect(-37, -49, 21, 13, ivory, 1, ink, 2);
    rect(-42, -45, 22, 12, ivory, 1, ink, 2);
    line(dark, 1.5, -39, -40, -26, -40);
    path("M-30 -40L-51 -32L-50 -20L-29 -30Z", color, ink, 2);
    dot(-46, -28, 3, brass, ink, 1.4);
    line(ink, 4, -27, -37, -27, -21);
  } else {
    path("M-33 -42H-13V-31L-23 -26L-33 -30Z", color, ink, 2);
    rect(-28, -30, 7, 9, brass, 1, ink, 1.5);
  }
  path("M-13 -44 Q-21 -28 -19 -18 Q-3 -12 19 -18 L15 -43Z", suit, ink, 3);
  path("M-14 -42 L16 -21 L16 -16 L-18 -38Z", "#80462f");
  line(ink, 4, -16, -20, -2, -18, 17, -20);
  rect(-2, -21, 10, 6, brass, 2, ink, 1.5);
  dot(9, -30, 6, color, ink);
  dot(8, -32, 2, ivory);
  function arm(side: number) {
    const swing = side * stride;
    let gx = side * (24 + (folded || jump || climb ? 9 : 0)) - 11 * swing;
    let gy = climb
      ? -43 - side * pull * 14
      : win
        ? -61
        : jump
          ? -43 + side * 7
          : hit
            ? -45
            : -24 - 8 * Math.abs(swing);
    if (side < 0) {
      // Pip leans into the launch. Tack tests the air, Pearl wipes her visor,
      // Quill points, Snip checks the cape, Mallow tips the survey brim.
      const xAim = [-34, -42, 7 + Math.sin(clock * 8) * 12, 34, -45, -23][seat];
      const yAim = [-15, -72, -54, -35, -40, -77][seat];
      gx += (xAim - gx) * habit;
      gy += (yAim - gy) * habit;
      if (printing) {
        gx = -15;
        gy = -23;
      }
      if (land && seat === 1) {
        gx = -20;
        gy = -54;
      }
      if (land && seat === 5) {
        gx = -20;
        gy = -62;
      }
    }
    c.save();
    c.translate(side * 14, -35);
    const dx = reach && side > 0 ? 16 : gx - side * 14,
      dy = reach && side > 0 ? 7 - bounce - anticipation * 3 : gy + 35;
    line(ink, 18, 0, 0, dx, dy);
    line(ivory, 12, 0, 0, dx, dy);
    dot(dx * 0.61, dy * 0.61, 8, color, ink);
    c.translate(dx, dy);
    if (printing && side > 0) {
      rect(-2, -21, 14, 22, red, 4, ink, 3);
      dot(5, -20, 8, brass, ink, 3);
      rect(-10, 3, 32, 9, brass, 2, ink, 3);
      star(24, -10, 10);
    }
    if (habit > 0.45 && side < 0 && seat === 2) {
      path("M-8 -16L12 -16L14 4L-6 7Z", ivory, ink, 1.5);
      star(12, -17, 7);
    }
    if (habit > 0.45 && side < 0 && seat === 3) {
      line(ink, 6, 3, 2, 18, 5);
      line(brass, 3, 3, 2, 16, 5);
      path("M15 0L26 6L15 10Z", brass, ink, 1.7);
    }
    dot(0, 0, 9, pose === "grip" ? brass : "#34495c", ink, 3);
    dot(-side * 7, -3, 4, "#526e78", ink, 1.5);
    line("#8599a3", 2, 0, -5, 4, -4);
    if (pose === "chalk") {
      // Powder clings to the palms, with flecks just below each contact.
      dot(side * 3, -2, 6, ivory);
      dot(side * 9, 8 + side * pull * 3, 3, ivory);
      dot(side * 14, 17 + side * pull * 6, 2, ivory);
    }
    c.restore();
  }
  arm(1);
  rect(-21, -49, 42, 12, color, 5, ink, 3);
  line(ivory, 2, -15, -41, 7, -41);
  c.save();
  c.translate(0, -42);
  c.rotate(hit ? -0.16 : jump ? 0.15 : win ? -0.12 : run ? 0.08 : 0.035 * Math.sin(phase));
  c.translate(0, 42);
  // Shell and ears
  if (seat === 1) {
    c.save();
    c.translate(-22, -41);
    c.rotate(hit ? 0.55 : 0.04 * Math.sin(phase));
    path("M0 2 L-3 -68 L-34 -18 L-8 -15Z", color, ink, 3.5);
    path("M-7 -53 L-24 -25 L-7 -23Z", ivory);
    line(brass, 4, -2, -66, 3, -8);
    c.restore();
  }
  const radius = seat === 2 ? 33 : 31;
  dot(-1, -66, radius, grad(-96, -38, ivory, ivory, "#9cb7be"), ink, 3, 28);
  const eyeline = seat === 5 && folded ? 16 : seat === 5 ? -habit * 6 : 0;
  if (seat === 0) {
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s * 17, -87);
      c.rotate(
        s * (folded ? 1.1 + s * 0.4 : 0.32 + s * 0.09 * Math.sin(phase) + habit * 0.21) -
          Math.abs(stride) * 0.25,
      );
      rect(-6, -26, 12, 28, color, 6, ink, 3);
      if (s < 0) {
        line(ivory, 4, -4, -14, 4, -14);
        line(ivory, 3, -4, -8, 4, -8);
      }
      line("#ffb887", 2, -2, -21, 0, -22);
      c.restore();
    }
  }
  if (seat === 3) {
    c.save();
    c.translate(-5, -89);
    c.rotate(folded ? -1.3 : 0.11 * Math.sin(phase) + habit * 1.55);
    if (folded) c.scale(1.5, 0.75);
    path(
      "M2 1 Q-6 -15 -23 -7 Q-44 -3 -37 -23 C-32 -35 -13 -30 -18 -19 Q-20 -13 -26 -15 Q-21 -20 -27 -21 Q-32 -18 -28 -15 C-22 -11 -4 -28 7 -1Z",
      color,
      ink,
      3,
    );
    line(brass, 3, -4, 0, 4, -5);
    c.restore();
  }
  if (seat === 4) path("M-18 -90 Q-17 -108 8 -104 L3 -99 L16 -100 Q8 -88 -18 -85Z", color, ink, 3);
  dot(3, -65, 27, dark, ink, 2, 22.5);
  dot(4, -64, 24, ink, "", 0, 20.5);
  dot(4, -63, 21.5, skin, "", 0, 17.8);
  path(fringe[seat], hair[seat]);
  const blink = !reduced() && (t + seat * 0.31) % 4.3 < 0.1;
  for (const side of [-1, 1]) {
    c.save();
    c.translate(5 + side * 10, -61);
    dot(side * 4, 5, 4, "#f55c5088", "", 0, 2.7);
    if (blink || win) path("M-4 0 Q0 -6 4 0", "", ink, 2.7);
    else if (hit || (land && seat !== 5)) line(ink, 2.7, side * 4, -4, -side * 3, 0, side * 4, 2);
    else {
      dot(1, 0, 3.7, ink, "", 0, 5.5);
      dot(2, -2, 1.4, ivory);
    }
    c.rotate((jump ? 0.45 : run || printing ? -0.35 : -0.1) * side);
    line(hair[seat], 2.1, -3, -8, 3, -9);
    c.restore();
  }
  if (jump || hit) dot(5, -52, 2.9, ink, "", 0, 3.5);
  else if (run || win || seat === 0 || seat === 5) {
    path("M0 -54 Q6 -52 11 -55 Q6 -44 0 -54Z", ivory, ink, 1.7);
  } else path("M2 -53 Q5 -50 9 -54", "", ink, 2);
  path("M-20 -69 Q-17 -84 2 -84 L-10 -55 Q-15 -55 -20 -69Z", "#fff9ec32");
  path("M-18 -71 Q-15 -78 -8 -79", "", ivory, 2.8);
  dot(-26, -63, seat === 2 ? 12 : 8, color, ink, 3);
  dot(-27, -63, seat === 2 ? 7 : 4, seat === 2 ? brass : ivory, dark);
  if (seat === 2) {
    line(ink, 3, -30, -63, -24, -63);
    line(ink, 3, -27, -67, -27, -59);
    dot(19 - 13 * Math.cos(phase), -49, 3, "#aae9ed", ivory, 1);
  }
  if (seat === 1 && folded) {
    path("M-34 -85L-29 -51L9 -61Z", color, ink, 3);
    path("M-29 -77L-24 -55L-4 -62Z", ivory);
  }
  if (seat === 5) {
    c.save();
    c.translate(0, eyeline);
    c.rotate(habit * 0.15);
    path("M-24 -85 L-19 -99 L-7 -97 L0 -101 Q25 -100 24 -82Z", color, ink, 3);
    path("M-32 -84 L34 -86 L40 -80 L30 -79 L30 -76 Q-9 -72 -32 -80Z", color, ink, 3);
    line(ivory, 2, -24, -82, 17, -83);
    c.restore();
  }
  c.restore();
  arm(-1);
  if (land) {
    for (const s of [-1, 1]) line(ink, 2, s * 25, -8, s * 35, -11);
  }
  if (win) {
    star(-34, -85, 11, brass);
    star(42, -65, 9, brass);
  }
  c.restore();
}
export function portrait(seat: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 120;
  const ctx = c.getContext("2d");
  if (ctx) drawCourier(ctx, 60, 145, 122, seat, 2.5);
  return c.toDataURL();
}
