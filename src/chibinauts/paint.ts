import type { Idea } from "../games/edition/river.ts";
import {
  colors,
  drawAtlas,
  drawCourier,
  drawGoal,
  drawItem,
  drawMachine,
  drawPlatform,
  drawResident,
  drawSky,
  drawStation,
} from "./art/index.ts";
import { crew, lands } from "./edition.ts";
import { fares, maps, options, type Snapshot } from "./journey.ts";
import { footprint, reach } from "./printing.ts";
import { wheel, wheelAt } from "./wheel.ts";
import { clamp, hz, type ObjectView, type Story } from "./world.ts";

type Canvas = CanvasRenderingContext2D;
const ink = "#162D38",
  paper = "#fff1cd",
  gold = "#F5BA4E";

function tab(c: Canvas, x: number, y: number, label: string, size = 20, bg = ink, fg = paper) {
  c.save();
  c.font = "800 " + size + "px 'Nunito Sans',sans-serif";
  const w = c.measureText(label).width + 18;
  c.beginPath();
  c.roundRect(x - w / 2, y - size * 0.75, w, size * 1.5, 8);
  c.fillStyle = bg;
  c.fill();
  c.strokeStyle = paper;
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = fg;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(label, x, y + 1);
  c.restore();
}
function line(c: Canvas, x: number, y: number, x2: number, y2: number, color: string, width = 3) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
export function opening(c: Canvas, time: number, log: boolean) {
  const word = log ? "log" : "cork";
  const p = wheelAt(word, time);
  drawSky(c, 1000, 500, 0, time);
  drawPlatform(c, -8, 369, 350, 175, 0);
  drawPlatform(c, 724, 271, 291, 253, 0);
  const size = wheel.radius * 2.12;
  drawMachine(c, wheel.x, wheel.y + size / 2, size, 0, (p.angle - Math.PI / 2) / 0.78);
  drawGoal(c, 951, 272, 112);
  drawCourier(c, 85, 368, 90, 2, time, "idle");
  drawCourier(c, 151, 368, 74, 4, time, "grab");
  drawItem(c, p.stampX, p.stampY, p.width, p.height, word);
  drawCourier(
    c,
    p.x,
    p.y,
    p.splash ? 117 : 135,
    0,
    time,
    !p.contact ? "print" : p.landed ? "win" : p.jammed ? "hit" : "jump",
  );
  if (p.splash) tab(c, p.x + 91, 388, "Splash!", 24, paper, ink);
  if (!p.contact || p.splash || p.landed) {
    const label = p.jammed ? " · jammed" : p.landed ? " · delivered" : "";
    tab(c, 808, 58, word.toUpperCase() + label, 23, gold, ink);
  }
}
export function atlas(c: Canvas, state: Snapshot, seat: number, t: number) {
  const { route, round, maker } = state;
  drawAtlas(c, 1000, 500, route, t);
  const map = maps[route];
  const marks = state.atlas;
  const choices = seat >= 0 ? options(state, seat) : [];
  for (const [a, b, cost] of fares(route, round)) {
    const [x, y] = map[a],
      [u, v] = map[b];
    const highlight = seat >= 0 && (marks[seat].at === a || marks[seat].at === b);
    line(c, x, y - 15, u, v - 15, ink, 14);
    line(c, x, y - 15, u, v - 15, highlight ? gold : paper, 8);
    tab(c, (x + u) / 2, (y + v) / 2 - 15, String(cost), 17, highlight ? gold : paper, ink);
  }
  for (const [i, [x, y]] of map.entries()) {
    const selected = marks[seat]?.order === i;
    const available = choices.some(([n]) => n === i);
    drawStation(c, x, y, 91, i, t);
    tab(
      c,
      x,
      y + 35,
      lands[i],
      19,
      selected ? gold : available ? paper : ink,
      selected || available ? ink : paper,
    );
    const residents = marks.flatMap((p, n) => (p.at === i ? [n] : []));
    for (const [j, n] of residents.entries()) {
      const rx = x + (j + 0.5 - residents.length / 2) * 32 - 35;
      drawCourier(c, rx, y - 6, 62, n, t, "idle");
      tab(c, rx, y - 80, (n === maker ? "★" : "") + (n + 1), 15, colors[n], "white");
    }
    const incoming = marks.flatMap((p, n) => (p.order === i ? [n] : []));
    for (const [j, n] of incoming.entries())
      tab(c, x + 49 + j * 25, y - 27, n + 1 + (marks[n].locked ? "✓" : ""), 13, colors[n], "white");
  }
  if (state.phase === "travel")
    tab(c, 500, 37, "Bound for " + lands[marks[maker].order], 25, gold, ink);
}
export type Lens = { x: number; y: number; facing: number; idea?: Idea; target?: ObjectView };
export function field(c: Canvas, state: Snapshot, seat: number, lens?: Lens) {
  const frame = state.frame!;
  const { objects, origin, flag, land, parcel, workX, workY, active } = frame;
  const t = frame.tick / hz;
  drawSky(c, 1000, 500, land, t);
  drawMachine(c, 495, 301, 184, land, t, active);
  const resident = frame.worker;
  drawResident(c, resident.x, resident.y, 68, land, t);
  if (resident.load) drawItem(c, resident.x + 25, resident.y - 21, 27, 21, resident.load);
  if (land === 0) {
    line(c, 495, 210, workX, workY, ink, 3);
    if (active) drawItem(c, 494, 222, 44, 22, frame.wooden ? "wooden pin" : "iron pin");
  }
  if (land === 4 && active) {
    for (let i = 0; i < 9; i++) {
      const y = 306 - ((t * 105 + i * 21) % 173);
      line(c, workX + Math.sin(y) * 25, y, workX + Math.sin(y) * 25, y - 17, "#ffffffb4", 6);
    }
  }
  if (land === 5) {
    c.fillStyle = "#fff06e";
    for (let i = 0; i < 20; i++) {
      c.beginPath();
      c.arc(workX + Math.sin(i + t * 3) * 54, workY - 20 + Math.cos(i * 7 + t) * 45, 3, 0, 7);
      c.fill();
    }
  }
  drawPlatform(c, -6, 320, 345, 73, land);
  drawPlatform(c, 661, 320, 345, 73, land);
  drawGoal(c, flag.x, 320, 101);
  tab(c, flag.x, 193, "Deliver", 19, gold, ink);
  if (parcel) {
    drawItem(c, parcel.x, parcel.y + 15, 41, 31, "parcel");
    tab(c, parcel.x, parcel.y - 38, "Parcel", 17, gold, ink);
  }
  for (const p of objects) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.a);
    if (p.role === "span") {
      drawPlatform(c, -p.w / 2, -p.h / 2, p.w, p.h, land, true);
      if (p.word.startsWith("ice")) line(c, -p.w / 2, -4, p.w / 2, -4, "#80edf3", 5);
      if (
        p.word.startsWith("belt") ||
        p.word.startsWith("vent") ||
        (state.route === 2 && state.mode === "Journey")
      ) {
        const sign = flag.x > origin.x ? 1 : -1;
        c.scale(sign, 1);
        for (let x = -p.w / 2 + 7; x < p.w / 2 - 10; x += 18) {
          line(c, x, -3, x + 5, 0, gold);
          line(c, x + 5, 0, x, 3, gold);
        }
      }
    } else if (p.role === "deck" || p.role === "road")
      drawPlatform(c, -p.w / 2, -p.h / 2, p.w, p.h, land, p.role === "deck");
    else {
      c.scale(p.facing < 0 ? -1 : 1, 1);
      drawItem(
        c,
        0,
        p.h / 2,
        p.w,
        p.h,
        p.asleep ? p.word : p.word.replace(/sleepy|sleeping/gi, "awake"),
      );
    }
    c.restore();
    if (p.owner >= 0)
      tab(c, p.x, p.y + p.h / 2 + 12, "P" + (p.owner + 1), 14, colors[p.owner], "white");
    if (p.editor >= 0)
      tab(c, p.x, p.y + p.h / 2 + 34, "Edit " + (p.editor + 1), 13, colors[p.editor], "white");
    if (p.holder >= 0) {
      const holder = frame.runners[p.holder];
      line(c, holder.x + holder.facing * 16, holder.y + 6, p.x, p.y, colors[p.holder], 4);
    }
    if (p.off || p.asleep || p.role === "snack" || p.role === "switch")
      tab(
        c,
        p.x,
        p.y - p.h / 2 - 20,
        p.asleep ? "Zzz" : p.role === "snack" ? "Eat" : p.off ? "Use" : "On",
        16,
      );
    if (p.pulse) {
      c.beginPath();
      c.arc(p.x, p.y, 73, 0, 7);
      c.strokeStyle = gold;
      c.lineWidth = 4;
      c.stroke();
    }
  }
  const bodies = frame.runners
    .map((r, i) => {
      const staging = state.phase === "make" && i !== state.maker;
      const x = staging ? origin.x + Math.sign(flag.x - origin.x) * i * 41 : r.x;
      return { ...r, x, y: staging ? 295 : r.y, i };
    })
    .filter((r) => state.mode === "Journey" || r.i === 0);
  const sorted = [...bodies].sort((a, b) => a.x - b.x);
  // Anchor labels separately, keeping coincident physics bodies at their true contact points.
  const anchors: number[] = [];
  for (const r of sorted) anchors.push(Math.max(r.x, (anchors.at(-1) ?? -21) + 60));
  // Center the fan above a pileup and keep the maker star and finish tick
  // inside the canvas, including when the pileup is against a bank.
  for (let i = 0; i < anchors.length; ) {
    let j = i;
    while (j + 1 < anchors.length && anchors[j + 1] - anchors[j] <= 60) j++;
    const center = (sorted[i].x + sorted[j].x) / 2;
    const left = clamp(
      center - (j - i) * 30,
      (anchors[i - 1] ?? -21) + 60,
      961 - (anchors.length - 1 - i) * 60,
    );
    for (let k = i; k <= j; k++) anchors[k] = left + (k - i) * 60;
    i = j + 1;
  }
  for (const [j, r] of sorted.entries()) {
    const y = r.y - 63;
    line(c, anchors[j], y, r.x, r.y - 14, colors[r.i], 3);
  }
  for (const r of bodies.sort((a, b) => Number(a.i === seat) - Number(b.i === seat))) {
    if (r.done) c.globalAlpha = 0.66;
    drawCourier(c, r.x, r.y + 24, 57, r.i, t, r.pose, r.facing);
    c.globalAlpha = 1;
  }
  if (lens) {
    const { x, y, facing, idea, target } = lens;
    const actor = frame.runners[seat];
    if (state.phase === "run") {
      c.beginPath();
      c.arc(actor.x, actor.y, reach, 0, 7);
      c.strokeStyle = "#ffffff80";
      c.lineWidth = 2;
      c.stroke();
    }
    c.save();
    c.translate(x, y);
    c.scale(facing, 1);
    c.setLineDash([6, 5]);
    c.lineWidth = 3;
    if (idea) {
      c.globalAlpha = 0.62;
      drawItem(c, 0, idea.h / 2, idea.w, idea.h, idea.name);
      c.globalAlpha = 1;
      c.strokeStyle = target || footprint(idea, x, y) ? paper : "#be392d";
      c.strokeRect(-idea.w / 2, -idea.h / 2, idea.w, idea.h);
    }
    c.restore();
    tab(
      c,
      clamp(x, 34, 966),
      y - (idea?.h ?? 36) / 2 < 93 ? y + (idea?.h ?? 36) / 2 + 23 : y - (idea?.h ?? 36) / 2 - 23,
      target ? "Edit" : "P" + (seat + 1) + (facing < 0 ? " ◀" : " ▶"),
      16,
      colors[seat],
      "white",
    );
  }
  tab(c, 149, 37, lands[land], 23);
  tab(c, 500, 37, frame.machine, 19);
  if (state.phase === "ready") tab(c, 500, 146, "Ready · " + state.seconds, 44, gold, ink);
  // Identity stays readable over preview ghosts, leader lines and scenery.
  for (const [j, r] of sorted.entries()) {
    const y = Math.max(21, r.y - 78);
    if (frame.objects.some((p) => p.holder === r.i)) {
      tab(c, anchors[j], y + 29, "Held", 14, ink, paper);
    }
    tab(
      c,
      anchors[j],
      y,
      (r.i === state.maker ? "★" : "") + (r.i + 1) + (r.done ? "✓" : ""),
      19,
      r.i === seat ? gold : colors[r.i],
      r.i === seat ? ink : "white",
    );
  }
  if (state.mode === "Journey") {
    for (const [i, r] of frame.runners.entries()) {
      const name =
        (i === state.maker ? "★ " : "") +
        (i + 1) +
        " " +
        crew[i] +
        (seat === i ? " · You" : state.seats.includes(i) ? "" : " · CPU");
      tab(c, i * 165 + 88, 428, name, 16, colors[i], "white");
      const held = frame.objects.find((p) => p.holder === i);
      if (held)
        tab(
          c,
          i * 165 + 88,
          399,
          "Holding " + held.word.split(" ").at(-1)?.slice(0, 9),
          14,
          gold,
          ink,
        );
      tab(c, i * 165 + 88, 462, r.goal, 16, r.done ? gold : paper, ink);
    }
  } else tab(c, 500, 444, frame.runners[0].goal, 22, gold, ink);
}
export function illustrate(c: Canvas, story: Story, land: number) {
  const { star, other, phrase } = story;
  c.save();
  c.scale(c.canvas.width / 480, c.canvas.height / 200);
  drawSky(c, 480, 200, land, 0);
  drawMachine(c, 236, 175, 140, land, 0.3);
  drawPlatform(c, -6, 169, 492, 42, land);
  if (phrase) drawItem(c, 290, 159, 106, 76, phrase);
  drawCourier(
    c,
    112,
    170,
    143,
    Math.max(star, 0),
    0.5,
    star === -1 ? "hit" : phrase ? "print" : "win",
  );
  if (other >= 0) drawCourier(c, 369, 172, 120, other, 0.8, "jump", -1);
  c.restore();
}
