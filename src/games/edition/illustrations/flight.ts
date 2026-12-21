import type { Idea } from "../river";

export function airframe(
  c: CanvasRenderingContext2D,
  o: Idea,
  time: number,
  direction?: number,
) {
  const word = o.word;
  if (
    o.sampleColor ||
    ![
      "rocket",
      "missile",
      "ion engine",
      "multirotor",
      "remote control helicopter",
      "autogyro",
    ].includes(word)
  )
    return false;
  const ink = "#162d3a",
    cream = "#fff3d2",
    glass = "#7cdef1",
    red = "#ed5037";
  const t = o.switchedOff ? 0 : time;
  c.save();
  c.scale((((direction ?? o.speed) < 0 ? -1 : 1) * o.w) / 106, o.h / 38);
  c.lineJoin = "round";
  c.lineWidth = 2.6;
  c.strokeStyle = ink;
  function panel(d: string, color: string) {
    const path = new Path2D(d);
    c.fillStyle = color;
    c.fill(path);
    c.stroke(path);
  }
  function rotor(x: number, y: number, r: number) {
    const l = r * (0.18 + 0.82 * Math.abs(Math.cos(t / 67)));
    c.fillStyle = ink;
    c.fillRect(x - 2, y, 4, 13);
    c.fillRect(x - l, y - 1, 2 * l, 3);
    c.fillStyle = cream;
    c.fillRect(x - l, y, 4, 1);
    c.fillRect(x + l - 4, y, 4, 1);
  }
  if (word === "multirotor") {
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      rotor(33, -15, 19);
      panel("M3 2L26 -7H40V-2L32 0L7 10Z", cream);
      c.restore();
    }
    panel("M-18 0Q0 -13 18 0L12 12H-12Z", "#e3b33f");
    panel("M-7 8H7V17H-7Z", glass);
    c.fillStyle = ink;
    c.fillRect(3 * Math.sin(t / 201) - 2, 10, 4, 5);
  } else if (word === "remote control helicopter" || word === "autogyro") {
    const gyro = word === "autogyro";
    rotor(8, -17, 40);
    panel("M-9 4L-46 1L-51 -10H-42L-36 -4L-6 -2Z", gyro ? "#faac34" : red);
    if (gyro) {
      panel("M-15 0H16V-10Q42 -9 47 9L-9 11Z", glass);
      panel("M-20 1L46 5L40 12H-15Z", "#faac34");
      for (const x of [-9, 32]) {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(x, 14, 5, 0, Math.PI * 2);
        c.fill();
      }
      rotor(-20, -5, 10);
    } else {
      panel("M1 9V16H36L42 12M29 16V10", ink);
      panel("M-16 -6Q34 -16 51 6L39 11H-7Z", red);
      panel("M13 -7Q35 -6 45 3H18Z", glass);
      c.save();
      c.translate(-44, -4);
      c.rotate(t / 59);
      c.fillStyle = ink;
      c.fillRect(-8, -1, 16, 3);
      c.fillRect(-1, -8, 3, 16);
      c.restore();
    }
  } else if (word === "ion engine") {
    panel("M-51 -16L-29 -10H33L51 -5V5L33 10H-29L-51 16Z", "#7591a6");
    panel("M-31 -15H27V15H-31Z", ink);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i === Math.floor(t / 80) % 5 ? cream : glass;
      c.fillRect(-28 + i * 11, -12, 7, 24);
    }
  } else {
    const missile = word === "missile";
    panel(
      missile
        ? "M-49 -17L-11 -9V9L-49 17L-41 0Z"
        : "M-51 -17Q-27 -19 -11 -7V7Q-27 19 -51 17L-40 0Z",
      red,
    );
    panel(
      missile
        ? "M-46 -8H24L52 0L24 8H-46Z"
        : "M-45 -10Q12 -18 51 0Q12 18 -45 10Z",
      cream,
    );
    panel(missile ? "M23 -8L52 0L23 8Z" : "M27 -8L51 0L27 8Z", red);
    if (missile) panel("M-17 -8H-9V8H-17ZM-4 -8H4V8H-4Z", ink);
    else panel("M-6 0A8 8 0 1 1 10 0A8 8 0 1 1 -6 0Z", glass);
    c.fillStyle = Math.sin(t / 96) > 0 ? "#ffbe29" : red;
    c.fillRect(-39, -7, 6, 14);
  }
  c.restore();
  return true;
}
