// Chibinauts team, Guide artwork from 0dc15b99. See art/README.md.
import { brass, type Canvas, ink, paper } from "./art/brush";
import { drawCourier } from "./art/crew";
import { drawItem } from "./art/items";
import { drawGoal, drawMachine, drawPlatform, drawSky } from "./art/world";
import { wheel, wheelAt } from "./wheel";

function tab(c: Canvas, x: number, y: number, label: string, size = 20, bg = ink, fg = paper) {
  c.save();
  c.font = `800 ${size}px 'Nunito Sans',sans-serif`;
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
    tab(c, 808, 58, word.toUpperCase() + label, 23, brass, ink);
  }
}
